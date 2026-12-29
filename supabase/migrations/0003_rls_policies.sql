-- =============================================================================
-- Migration 0003: Active-Session Helper, Explicit Grants/Revokes,
--                 and Default-Deny RLS Policies (All 13 Tables)
-- =============================================================================
-- Security & RLS notes (per .gsd/SPEC.md Sections 3 & 4):
--   1. The `private` schema holds internal helper and trigger functions and
--      MUST NOT be exposed through Supabase Data API settings.
--   2. Do NOT create custom function-owner roles or grant USAGE on the managed
--      `auth` schema to custom roles. All SECURITY DEFINER helpers stay owned
--      by the existing Supabase `postgres` role with SET search_path = ''.
--   3. private.is_current_auth_session_active() validates the JWT's signed
--      auth.uid() and UUID-validated auth.jwt()->>'session_id' against
--      auth.sessions and returns boolean only (leaks no session/user data).
--      If auth.sessions lookup were ever unavailable in a future environment,
--      fall back to a suitably short access-token expiry and document the
--      residual access window through JWT `exp`; do NOT claim immediate
--      access-token revocation without this active-session check.
--   4. Catalog RLS policies are strictly non-recursive child-to-parent EXISTS
--      checks. Parent policies never query child tables or themselves.
--      `review_soon` records remain visible (API/UI displays freshness warnings);
--      content backed by `stale` sources is hidden while active `stale` rows
--      in official_sources remain visible as provenance clearly marked stale.
--   5. Client write denial on catalog tables is enforced BOTH via explicit
--      REVOKE statements AND by omitting client write RLS policies.
--   6. Private user tables deny `anon` completely and restrict `authenticated`
--      CRUD to owner + active session in USING and WITH CHECK as applicable.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Private schema privileges
-- Revoke everything first, then grant USAGE only to `authenticated` so RLS
-- predicates can invoke private.is_current_auth_session_active().
-- Confirm `private` is NOT listed under Exposed Schemas in Supabase Data API.
-- -----------------------------------------------------------------------------
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Active-session validation function (boolean only, leaks no Auth data)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.is_current_auth_session_active()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_session_id_text text;
BEGIN
  v_uid := auth.uid();
  v_session_id_text := auth.jwt() ->> 'session_id';

  IF v_uid IS NULL
     OR v_session_id_text IS NULL
     OR v_session_id_text !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM auth.sessions AS s
    WHERE s.id = v_session_id_text::uuid
      AND s.user_id = v_uid
  );
END;
$$;

ALTER FUNCTION private.is_current_auth_session_active() OWNER TO postgres;
REVOKE EXECUTE ON FUNCTION private.is_current_auth_session_active() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_current_auth_session_active() TO authenticated;

-- -----------------------------------------------------------------------------
-- 3. Defense-in-depth: re-assert EXECUTE revokes on internal trigger functions
-- -----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION private.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION private.validate_form_draft() FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. Enable Row Level Security (default deny) on all 13 tables
-- -----------------------------------------------------------------------------
-- Public catalog tables (7)
ALTER TABLE public.official_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_offices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.government_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligibility_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.required_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_steps ENABLE ROW LEVEL SECURITY;

-- Private user-owned tables (6)
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_doc_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_step_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_drafts ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 5. Catalog schema & table grants (7 read-only catalog tables)
-- -----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE
  ON public.official_sources,
     public.services,
     public.service_offices,
     public.government_schemes,
     public.eligibility_rules,
     public.required_documents,
     public.application_steps
  FROM PUBLIC, anon, authenticated;

GRANT SELECT
  ON public.official_sources,
     public.services,
     public.service_offices,
     public.government_schemes,
     public.eligibility_rules,
     public.required_documents,
     public.application_steps
  TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.official_sources,
     public.services,
     public.service_offices,
     public.government_schemes,
     public.eligibility_rules,
     public.required_documents,
     public.application_steps
  TO service_role;

-- -----------------------------------------------------------------------------
-- 6. Private table grants (6 owner-only user tables; anon denied)
-- -----------------------------------------------------------------------------
REVOKE ALL
  ON public.user_profiles,
     public.user_preferences,
     public.applications,
     public.user_doc_statuses,
     public.user_step_progress,
     public.form_drafts
  FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.user_profiles,
     public.user_preferences,
     public.applications,
     public.user_doc_statuses,
     public.user_step_progress,
     public.form_drafts
  TO authenticated;

-- -----------------------------------------------------------------------------
-- 7. Catalog SELECT policies (non-recursive child-to-parent EXISTS checks)
--    Zero INSERT/UPDATE/DELETE policies are defined on catalog tables.
-- -----------------------------------------------------------------------------

-- 7.1 official_sources: active sources visible (including stale as provenance)
DROP POLICY IF EXISTS official_sources_select_active ON public.official_sources;
CREATE POLICY official_sources_select_active
  ON public.official_sources
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- 7.2 services: published + active fresh/review_soon source
DROP POLICY IF EXISTS services_select_published ON public.services;
CREATE POLICY services_select_published
  ON public.services
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1
      FROM public.official_sources AS os
      WHERE os.id = services.source_id
        AND os.is_active = true
        AND os.freshness_status IN ('fresh', 'review_soon')
    )
  );

-- 7.3 service_offices: published + office source active fresh/review_soon
--                      + parent service published with active fresh/review_soon source
DROP POLICY IF EXISTS service_offices_select_published ON public.service_offices;
CREATE POLICY service_offices_select_published
  ON public.service_offices
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1
      FROM public.official_sources AS oos
      WHERE oos.id = service_offices.source_id
        AND oos.is_active = true
        AND oos.freshness_status IN ('fresh', 'review_soon')
    )
    AND EXISTS (
      SELECT 1
      FROM public.services AS s
      JOIN public.official_sources AS sos
        ON sos.id = s.source_id
      WHERE s.id = service_offices.service_id
        AND s.is_published = true
        AND sos.is_active = true
        AND sos.freshness_status IN ('fresh', 'review_soon')
    )
  );

-- 7.4 government_schemes: published + scheme source active fresh/review_soon
--                         + optional linked service published with active fresh/review_soon source
DROP POLICY IF EXISTS government_schemes_select_published ON public.government_schemes;
CREATE POLICY government_schemes_select_published
  ON public.government_schemes
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1
      FROM public.official_sources AS os
      WHERE os.id = government_schemes.source_id
        AND os.is_active = true
        AND os.freshness_status IN ('fresh', 'review_soon')
    )
    AND (
      linked_service_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.services AS s
        JOIN public.official_sources AS sos
          ON sos.id = s.source_id
        WHERE s.id = government_schemes.linked_service_id
          AND s.is_published = true
          AND sos.is_active = true
          AND sos.freshness_status IN ('fresh', 'review_soon')
      )
    )
  );

-- 7.5 eligibility_rules: parent scheme visible under full rule + optional
--                        rule source active fresh/review_soon
DROP POLICY IF EXISTS eligibility_rules_select_visible ON public.eligibility_rules;
CREATE POLICY eligibility_rules_select_visible
  ON public.eligibility_rules
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.government_schemes AS gs
      JOIN public.official_sources AS gsos
        ON gsos.id = gs.source_id
      WHERE gs.id = eligibility_rules.scheme_id
        AND gs.is_published = true
        AND gsos.is_active = true
        AND gsos.freshness_status IN ('fresh', 'review_soon')
        AND (
          gs.linked_service_id IS NULL
          OR EXISTS (
            SELECT 1
            FROM public.services AS s
            JOIN public.official_sources AS sos
              ON sos.id = s.source_id
            WHERE s.id = gs.linked_service_id
              AND s.is_published = true
              AND sos.is_active = true
              AND sos.freshness_status IN ('fresh', 'review_soon')
          )
        )
    )
    AND (
      eligibility_rules.source_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.official_sources AS ros
        WHERE ros.id = eligibility_rules.source_id
          AND ros.is_active = true
          AND ros.freshness_status IN ('fresh', 'review_soon')
      )
    )
  );

-- 7.6 required_documents: XOR parent (service OR scheme) visible under full rule
DROP POLICY IF EXISTS required_documents_select_visible ON public.required_documents;
CREATE POLICY required_documents_select_visible
  ON public.required_documents
  FOR SELECT
  TO anon, authenticated
  USING (
    (
      service_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.services AS s
        JOIN public.official_sources AS sos
          ON sos.id = s.source_id
        WHERE s.id = required_documents.service_id
          AND s.is_published = true
          AND sos.is_active = true
          AND sos.freshness_status IN ('fresh', 'review_soon')
      )
    )
    OR (
      scheme_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.government_schemes AS gs
        JOIN public.official_sources AS gsos
          ON gsos.id = gs.source_id
        WHERE gs.id = required_documents.scheme_id
          AND gs.is_published = true
          AND gsos.is_active = true
          AND gsos.freshness_status IN ('fresh', 'review_soon')
          AND (
            gs.linked_service_id IS NULL
            OR EXISTS (
              SELECT 1
              FROM public.services AS ls
              JOIN public.official_sources AS lsos
                ON lsos.id = ls.source_id
              WHERE ls.id = gs.linked_service_id
                AND ls.is_published = true
                AND lsos.is_active = true
                AND lsos.freshness_status IN ('fresh', 'review_soon')
            )
          )
      )
    )
  );

-- 7.7 application_steps: parent service published with active fresh/review_soon source
DROP POLICY IF EXISTS application_steps_select_visible ON public.application_steps;
CREATE POLICY application_steps_select_visible
  ON public.application_steps
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.services AS s
      JOIN public.official_sources AS sos
        ON sos.id = s.source_id
      WHERE s.id = application_steps.service_id
        AND s.is_published = true
        AND sos.is_active = true
        AND sos.freshness_status IN ('fresh', 'review_soon')
    )
  );

-- -----------------------------------------------------------------------------
-- 8. Private user-owned table policies (6 tables; TO authenticated only)
--    Predicate: (SELECT auth.uid()) = user_id
--               AND (SELECT private.is_current_auth_session_active())
--    Residual-window note: If active-session lookup against auth.sessions is
--    ever unavailable, configure a suitably short access-token expiry and
--    document the residual window through JWT `exp`; do NOT claim immediate
--    access-token revocation without private.is_current_auth_session_active().
-- -----------------------------------------------------------------------------

-- 8.1 user_profiles
DROP POLICY IF EXISTS user_profiles_select_own ON public.user_profiles;
CREATE POLICY user_profiles_select_own
  ON public.user_profiles
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_profiles_insert_own ON public.user_profiles;
CREATE POLICY user_profiles_insert_own
  ON public.user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_profiles_update_own ON public.user_profiles;
CREATE POLICY user_profiles_update_own
  ON public.user_profiles
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_profiles_delete_own ON public.user_profiles;
CREATE POLICY user_profiles_delete_own
  ON public.user_profiles
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

-- 8.2 user_preferences
DROP POLICY IF EXISTS user_preferences_select_own ON public.user_preferences;
CREATE POLICY user_preferences_select_own
  ON public.user_preferences
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_preferences_insert_own ON public.user_preferences;
CREATE POLICY user_preferences_insert_own
  ON public.user_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_preferences_update_own ON public.user_preferences;
CREATE POLICY user_preferences_update_own
  ON public.user_preferences
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_preferences_delete_own ON public.user_preferences;
CREATE POLICY user_preferences_delete_own
  ON public.user_preferences
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

-- 8.3 applications
DROP POLICY IF EXISTS applications_select_own ON public.applications;
CREATE POLICY applications_select_own
  ON public.applications
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS applications_insert_own ON public.applications;
CREATE POLICY applications_insert_own
  ON public.applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS applications_update_own ON public.applications;
CREATE POLICY applications_update_own
  ON public.applications
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS applications_delete_own ON public.applications;
CREATE POLICY applications_delete_own
  ON public.applications
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

-- 8.4 user_doc_statuses
DROP POLICY IF EXISTS user_doc_statuses_select_own ON public.user_doc_statuses;
CREATE POLICY user_doc_statuses_select_own
  ON public.user_doc_statuses
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_doc_statuses_insert_own ON public.user_doc_statuses;
CREATE POLICY user_doc_statuses_insert_own
  ON public.user_doc_statuses
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_doc_statuses_update_own ON public.user_doc_statuses;
CREATE POLICY user_doc_statuses_update_own
  ON public.user_doc_statuses
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_doc_statuses_delete_own ON public.user_doc_statuses;
CREATE POLICY user_doc_statuses_delete_own
  ON public.user_doc_statuses
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

-- 8.5 user_step_progress
DROP POLICY IF EXISTS user_step_progress_select_own ON public.user_step_progress;
CREATE POLICY user_step_progress_select_own
  ON public.user_step_progress
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_step_progress_insert_own ON public.user_step_progress;
CREATE POLICY user_step_progress_insert_own
  ON public.user_step_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_step_progress_update_own ON public.user_step_progress;
CREATE POLICY user_step_progress_update_own
  ON public.user_step_progress
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS user_step_progress_delete_own ON public.user_step_progress;
CREATE POLICY user_step_progress_delete_own
  ON public.user_step_progress
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

-- 8.6 form_drafts
DROP POLICY IF EXISTS form_drafts_select_own ON public.form_drafts;
CREATE POLICY form_drafts_select_own
  ON public.form_drafts
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS form_drafts_insert_own ON public.form_drafts;
CREATE POLICY form_drafts_insert_own
  ON public.form_drafts
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS form_drafts_update_own ON public.form_drafts;
CREATE POLICY form_drafts_update_own
  ON public.form_drafts
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

DROP POLICY IF EXISTS form_drafts_delete_own ON public.form_drafts;
CREATE POLICY form_drafts_delete_own
  ON public.form_drafts
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    AND (SELECT private.is_current_auth_session_active())
  );

COMMIT;
