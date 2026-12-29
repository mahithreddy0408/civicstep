-- =============================================================================
-- Migration 0004: Query Indexes (16), Shared updated_at Trigger (10 Tables),
--                 and Admin-Only v_stale_sources View (PG 15+ Guarded)
-- =============================================================================
-- Design & security notes (per .gsd/SPEC.md Sections 3 & 4):
--   1. All 16 catalog/private query indexes from .gsd/SPEC.md Section 3C are
--      created with IF NOT EXISTS so re-application in dev is idempotent.
--   2. private.set_updated_at() lives in the non-exposed `private` schema with
--      SET search_path = '' and EXECUTE revoked from PUBLIC/anon/authenticated.
--      PostgreSQL invokes trigger functions without checking caller EXECUTE at
--      DML time, so BEFORE UPDATE triggers still fire for authorized updates.
--   3. eligibility_rules, required_documents, and application_steps have no
--      updated_at column in .gsd/SPEC.md (Section 3A / Migration 0001) and are
--      therefore intentionally omitted from the set_updated_at trigger list.
--   4. public.v_stale_sources is backend/admin-only. On PostgreSQL 15+ it is
--      created WITH (security_invoker = true). On PostgreSQL < 15 that option
--      is unsupported, so the view is created without it and kept strictly
--      inaccessible to PUBLIC, anon, and authenticated until an approved safe
--      alternative exists.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Query indexes (16 total per .gsd/SPEC.md Section 3C)
-- -----------------------------------------------------------------------------

-- official_sources (1)
CREATE INDEX IF NOT EXISTS idx_official_sources_freshness_review_due
  ON public.official_sources (freshness_status, review_due_at);

-- services (2)
CREATE INDEX IF NOT EXISTS idx_services_published_category
  ON public.services (is_published, category);

CREATE INDEX IF NOT EXISTS idx_services_life_situations_gin
  ON public.services USING GIN (life_situations);

-- service_offices (3)
CREATE INDEX IF NOT EXISTS idx_service_offices_service_published
  ON public.service_offices (service_id, is_published);

CREATE INDEX IF NOT EXISTS idx_service_offices_source_id
  ON public.service_offices (source_id);

CREATE INDEX IF NOT EXISTS idx_service_offices_freshness_review_due
  ON public.service_offices (freshness_status, review_due_at);

-- government_schemes (2)
CREATE INDEX IF NOT EXISTS idx_government_schemes_published_category
  ON public.government_schemes (is_published, category);

CREATE INDEX IF NOT EXISTS idx_government_schemes_linked_service_id
  ON public.government_schemes (linked_service_id);

-- eligibility_rules (1)
CREATE INDEX IF NOT EXISTS idx_eligibility_rules_scheme_sort
  ON public.eligibility_rules (scheme_id, sort_order);

-- required_documents (2)
CREATE INDEX IF NOT EXISTS idx_required_documents_service_sort
  ON public.required_documents (service_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_required_documents_scheme_sort
  ON public.required_documents (scheme_id, sort_order);

-- application_steps (1)
CREATE INDEX IF NOT EXISTS idx_application_steps_service_sort
  ON public.application_steps (service_id, sort_order);

-- applications (2)
CREATE INDEX IF NOT EXISTS idx_applications_user_stage_last_update
  ON public.applications (user_id, stage, last_update DESC);

CREATE INDEX IF NOT EXISTS idx_applications_user_service
  ON public.applications (user_id, service_id);

-- user_doc_statuses (1)
CREATE INDEX IF NOT EXISTS idx_user_doc_statuses_user_service
  ON public.user_doc_statuses (user_id, service_id);

-- user_step_progress (1)
CREATE INDEX IF NOT EXISTS idx_user_step_progress_user_service
  ON public.user_step_progress (user_id, service_id);

-- -----------------------------------------------------------------------------
-- 2. Shared updated_at trigger function & triggers (10 mutable tables)
--    Omitted (no updated_at column per .gsd/SPEC.md):
--      - public.eligibility_rules
--      - public.required_documents
--      - public.application_steps
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

ALTER FUNCTION private.set_updated_at() OWNER TO postgres;
REVOKE EXECUTE ON FUNCTION private.set_updated_at() FROM PUBLIC, anon, authenticated;

-- Catalog mutable tables (4)
DROP TRIGGER IF EXISTS trg_set_updated_at_official_sources ON public.official_sources;
CREATE TRIGGER trg_set_updated_at_official_sources
  BEFORE UPDATE ON public.official_sources
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at_services ON public.services;
CREATE TRIGGER trg_set_updated_at_services
  BEFORE UPDATE ON public.services
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at_service_offices ON public.service_offices;
CREATE TRIGGER trg_set_updated_at_service_offices
  BEFORE UPDATE ON public.service_offices
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at_government_schemes ON public.government_schemes;
CREATE TRIGGER trg_set_updated_at_government_schemes
  BEFORE UPDATE ON public.government_schemes
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- Private user-owned mutable tables (6)
DROP TRIGGER IF EXISTS trg_set_updated_at_user_profiles ON public.user_profiles;
CREATE TRIGGER trg_set_updated_at_user_profiles
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at_user_preferences ON public.user_preferences;
CREATE TRIGGER trg_set_updated_at_user_preferences
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at_applications ON public.applications;
CREATE TRIGGER trg_set_updated_at_applications
  BEFORE UPDATE ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at_user_doc_statuses ON public.user_doc_statuses;
CREATE TRIGGER trg_set_updated_at_user_doc_statuses
  BEFORE UPDATE ON public.user_doc_statuses
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at_user_step_progress ON public.user_step_progress;
CREATE TRIGGER trg_set_updated_at_user_step_progress
  BEFORE UPDATE ON public.user_step_progress
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_set_updated_at_form_drafts ON public.form_drafts;
CREATE TRIGGER trg_set_updated_at_form_drafts
  BEFORE UPDATE ON public.form_drafts
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Admin-only stale sources view (PG 15+ security_invoker guard)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_ver integer := pg_catalog.current_setting('server_version_num')::integer;
BEGIN
  IF v_ver >= 150000 THEN
    EXECUTE $view$
      CREATE OR REPLACE VIEW public.v_stale_sources
      WITH (security_invoker = true) AS
      SELECT
        id,
        name_i18n,
        authority_level,
        state_code,
        portal_url,
        verified_by,
        verified_at,
        review_due_at,
        freshness_status,
        is_active,
        (review_due_at < pg_catalog.now()) AS is_past_due,
        (freshness_status <> 'fresh') AS is_non_fresh
      FROM public.official_sources
      WHERE review_due_at < pg_catalog.now() OR freshness_status <> 'fresh'
    $view$;
  ELSE
    RAISE NOTICE 'PostgreSQL < 15 detected (server_version_num=%); creating v_stale_sources inaccessible to client roles without security_invoker.', v_ver;
    EXECUTE $view$
      CREATE OR REPLACE VIEW public.v_stale_sources AS
      SELECT
        id,
        name_i18n,
        authority_level,
        state_code,
        portal_url,
        verified_by,
        verified_at,
        review_due_at,
        freshness_status,
        is_active,
        (review_due_at < pg_catalog.now()) AS is_past_due,
        (freshness_status <> 'fresh') AS is_non_fresh
      FROM public.official_sources
      WHERE review_due_at < pg_catalog.now() OR freshness_status <> 'fresh'
    $view$;
  END IF;
END;
$$;

REVOKE ALL ON public.v_stale_sources FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.v_stale_sources TO service_role;

COMMIT;
