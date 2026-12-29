-- =============================================================================
-- Migration 0002: Private User Schema (6 Tables), Draft Validation,
--                 Signup Provisioning Trigger, and Idempotent Backfill
-- =============================================================================
-- Security & schema notes (per .gsd/SPEC.md Sections 3 & 4):
--   1. The private schema holds internal SECURITY DEFINER functions and MUST
--      NOT be exposed through the Supabase Data API settings.
--   2. Every SECURITY DEFINER function uses SET search_path = '', is owned by
--      postgres, fully schema-qualifies all pg_catalog/public references, and
--      has EXECUTE revoked from PUBLIC, anon, and authenticated.
--   3. Regex checks in private.validate_form_draft() are defense-in-depth
--      safeguards only; they cannot detect every instance of PII and do not
--      guarantee privacy.
--   4. The DELETE /api/me/data transactional invoker RPC is intentionally
--      deferred to Phase 2 alongside its Express route handler.
--   5. RLS policies and active-session helper belong in migration 0003.
--      Indexes and updated_at triggers belong in migration 0004.
-- =============================================================================

BEGIN;

-- Non-exposed schema for internal trigger/helper functions.
-- Confirm `private` is NOT listed under Exposed Schemas in Supabase Data API.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

-- 1. User profiles (root owner row linked to auth.users)
CREATE TABLE public.user_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text CHECK (display_name IS NULL OR char_length(display_name) <= 100),
  state_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. User preferences (11 canonical BCP-47 locales; uses od-IN)
CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.user_profiles(user_id) ON DELETE CASCADE,
  preferred_language text NOT NULL DEFAULT 'en-IN' CHECK (
    preferred_language IN (
      'en-IN', 'hi-IN', 'bn-IN', 'gu-IN', 'kn-IN', 'ml-IN',
      'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN'
    )
  ),
  simple_mode boolean NOT NULL DEFAULT false,
  plain_words boolean NOT NULL DEFAULT true,
  onboarded boolean NOT NULL DEFAULT false,
  active_service_id text NULL REFERENCES public.services(id) ON DELETE SET NULL,
  doc_consent_given boolean NOT NULL DEFAULT false,
  doc_consent_at timestamptz NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. User-tracked service/scheme applications
CREATE TABLE public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(user_id) ON DELETE CASCADE,
  service_id text NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  scheme_id text NULL REFERENCES public.government_schemes(id) ON DELETE RESTRICT,
  reference_no text NOT NULL CHECK (char_length(reference_no) <= 64),
  stage text NOT NULL DEFAULT 'submitted' CHECK (
    stage IN ('submitted', 'verification', 'approval', 'ready')
  ),
  submitted_at date NOT NULL,
  expected_date date NULL,
  last_update timestamptz NOT NULL DEFAULT now(),
  next_action_i18n jsonb,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, service_id, reference_no)
);

-- 4. User document checklist statuses (no raw files, images, or ID numbers)
CREATE TABLE public.user_doc_statuses (
  user_id uuid NOT NULL REFERENCES public.user_profiles(user_id) ON DELETE CASCADE,
  service_id text NOT NULL,
  document_id text NOT NULL,
  status text NOT NULL CHECK (status IN ('have', 'missing', 'needs_fix')),
  checked_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, service_id, document_id),
  FOREIGN KEY (service_id, document_id)
    REFERENCES public.required_documents(service_id, id) ON DELETE RESTRICT
);

-- 5. User application step progress
CREATE TABLE public.user_step_progress (
  user_id uuid NOT NULL REFERENCES public.user_profiles(user_id) ON DELETE CASCADE,
  service_id text NOT NULL,
  step_id text NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, service_id, step_id),
  FOREIGN KEY (service_id, step_id)
    REFERENCES public.application_steps(service_id, id) ON DELETE RESTRICT
);

-- 6. Strict allowlisted form drafts (4096-byte cap + trigger validation)
CREATE TABLE public.form_drafts (
  user_id uuid NOT NULL REFERENCES public.user_profiles(user_id) ON DELETE CASCADE,
  service_id text NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  draft_data jsonb NOT NULL CHECK (pg_column_size(draft_data) <= 4096),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, service_id)
);

-- -----------------------------------------------------------------------------
-- Trigger validation for public.form_drafts
-- Enforces: object shape, 6-key whitelist, required serviceId matching row
-- service_id, JSON string values only, per-key max lengths, and
-- defense-in-depth POSIX regex checks for recognizable sensitive patterns.
-- Note: Regex checks are defense-in-depth safeguards only and cannot guarantee
-- complete PII detection. Error messages are static and never echo values.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.validate_form_draft()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_allowed_keys constant text[] := ARRAY[
    'ageGroup',
    'occupation',
    'incomeBracket',
    'district',
    'villageOrArea',
    'serviceId'
  ];
  v_key text;
  v_val jsonb;
  v_text text;
  v_max_len integer;
BEGIN
  IF pg_catalog.jsonb_typeof(NEW.draft_data) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'form_drafts payload must be a JSON object'
      USING ERRCODE = '23514';
  END IF;

  IF NOT pg_catalog.jsonb_exists(NEW.draft_data, 'serviceId') THEN
    RAISE EXCEPTION 'form_drafts payload must include serviceId'
      USING ERRCODE = '23514';
  END IF;

  FOR v_key IN SELECT pg_catalog.jsonb_object_keys(NEW.draft_data) LOOP
    IF NOT (v_key = ANY (v_allowed_keys)) THEN
      RAISE EXCEPTION 'form_drafts payload contains disallowed key'
        USING ERRCODE = '23514';
    END IF;

    v_val := pg_catalog.jsonb_extract_path(NEW.draft_data, v_key);
    IF pg_catalog.jsonb_typeof(v_val) IS DISTINCT FROM 'string' THEN
      RAISE EXCEPTION 'form_drafts values must be JSON strings'
        USING ERRCODE = '23514';
    END IF;

    v_text := pg_catalog.jsonb_extract_path_text(NEW.draft_data, v_key);

    CASE v_key
      WHEN 'ageGroup' THEN v_max_len := 32;
      WHEN 'occupation' THEN v_max_len := 64;
      WHEN 'incomeBracket' THEN v_max_len := 32;
      WHEN 'district' THEN v_max_len := 100;
      WHEN 'villageOrArea' THEN v_max_len := 150;
      WHEN 'serviceId' THEN v_max_len := 100;
    END CASE;

    IF pg_catalog.char_length(v_text) > v_max_len THEN
      RAISE EXCEPTION 'form_drafts field exceeds maximum allowed length'
        USING ERRCODE = '23514';
    END IF;

    -- Defense-in-depth sensitive-pattern checks (PostgreSQL POSIX ARE syntax)
    IF v_text ~ '(^|[^0-9])[0-9]{12}([^0-9]|$)'
       OR v_text ~ '(^|[^0-9])[0-9]{4}[ -][0-9]{4}[ -][0-9]{4}([^0-9]|$)' THEN
      RAISE EXCEPTION 'form_drafts rejected recognizable sensitive identifier pattern'
        USING ERRCODE = '23514';
    END IF;

    IF v_text ~* '(^|[^A-Za-z0-9])[A-Za-z]{5}[0-9]{4}[A-Za-z]([^A-Za-z0-9]|$)' THEN
      RAISE EXCEPTION 'form_drafts rejected recognizable sensitive identifier pattern'
        USING ERRCODE = '23514';
    END IF;

    IF v_text ~ '(^|[^0-9])(\+?91[ -]?)?[6-9][0-9]{9}([^0-9]|$)' THEN
      RAISE EXCEPTION 'form_drafts rejected recognizable phone number pattern'
        USING ERRCODE = '23514';
    END IF;

    IF v_text ~ '(^|[^0-9])[0-9]{9,18}([^0-9]|$)' THEN
      RAISE EXCEPTION 'form_drafts rejected recognizable long numeric identifier pattern'
        USING ERRCODE = '23514';
    END IF;

    IF v_text ~* '(^|[^A-Za-z0-9])(bpl|apl|aay|phh)[ /-]?[0-9]{6,}([^A-Za-z0-9]|$)' THEN
      RAISE EXCEPTION 'form_drafts rejected recognizable ration card pattern'
        USING ERRCODE = '23514';
    END IF;
  END LOOP;

  IF pg_catalog.jsonb_extract_path_text(NEW.draft_data, 'serviceId')
     IS DISTINCT FROM NEW.service_id THEN
    RAISE EXCEPTION 'form_drafts serviceId must match row service_id'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION private.validate_form_draft() OWNER TO postgres;
REVOKE EXECUTE ON FUNCTION private.validate_form_draft() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_validate_form_draft ON public.form_drafts;
CREATE TRIGGER trg_validate_form_draft
  BEFORE INSERT OR UPDATE ON public.form_drafts
  FOR EACH ROW
  EXECUTE FUNCTION private.validate_form_draft();

-- -----------------------------------------------------------------------------
-- Signup provisioning trigger: auth.users -> user_profiles -> user_preferences
-- Uses NEW.id and database defaults only; never reads Auth user metadata.
-- Errors are intentionally propagated so failed provisioning aborts signup.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.user_profiles (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

ALTER FUNCTION private.handle_new_auth_user() OWNER TO postgres;
REVOKE EXECUTE ON FUNCTION private.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_new_auth_user();

-- -----------------------------------------------------------------------------
-- Admin-only, transactional, idempotent existing-user backfill
-- Uses UUIDs and database defaults only; safe to rerun; no staging table.
-- -----------------------------------------------------------------------------
INSERT INTO public.user_profiles (user_id)
SELECT u.id
FROM auth.users AS u
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.user_preferences (user_id)
SELECT p.user_id
FROM public.user_profiles AS p
ON CONFLICT (user_id) DO NOTHING;

COMMIT;
