-- =============================================================================
-- CivicStep Database Test Suite: profile_signup_trigger.test.sql
-- =============================================================================
-- Purpose:
--   Verifies all 5 signup provisioning invariants mandated by .gsd/SPEC.md:
--     1. Email/Password-style auth.users insert creates exactly 1
--        public.user_profiles + 1 public.user_preferences with exact SPEC
--        defaults and ignores raw_user_meta_data.
--     2. Repeated provisioning/backfill execution is idempotent (no duplicates
--        and preserves customized profile/preference values).
--     3. Existing pre-trigger auth.users rows are backfilled safely.
--     4. Cross-user profile creation/access is blocked and the trigger function
--        cannot be executed directly by anon or authenticated.
--     5. An induced trigger failure propagates out of
--        private.handle_new_auth_user() and rolls back the auth.users insert
--        atomically instead of being swallowed.
--
-- Execution:
--   Run as `postgres` in the Supabase SQL Editor or via `psql`.
--   Note: Assertion 3 checks whether the executing role owns or holds
--   superuser/owner privileges on auth.users before running ALTER TABLE
--   auth.users DISABLE/ENABLE TRIGGER on_auth_user_created. When run on
--   hosted Supabase without those privileges, it emits a RAISE NOTICE, skips
--   only the pre-trigger legacy-user simulation, and still verifies normal
--   signup provisioning plus idempotent backfill preservation.
--   Zero pgTAP or extension dependencies. Zero psql meta-commands.
--   All mutations are wrapped inside BEGIN; ... ROLLBACK;.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_instance_id constant uuid := '00000000-0000-0000-0000-000000000000';
  v_user1       constant uuid := '11111111-1111-4111-8111-111111111111';
  v_user2       constant uuid := '22222222-2222-4222-8222-222222222222';
  v_user_fail   constant uuid := '33333333-3333-4333-8333-333333333333';
  v_sess1       constant uuid := 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

  v_count       integer;
  v_profile     public.user_profiles%ROWTYPE;
  v_prefs       public.user_preferences%ROWTYPE;
  v_denied      boolean;
  v_caught               boolean;
  v_errmsg               text;
  v_can_alter_auth_users boolean;
BEGIN
  -- ---------------------------------------------------------------------------
  -- 1. Signup creates exactly 1 profile + 1 preferences with exact SPEC defaults
  --    (raw_user_meta_data MUST be ignored)
  -- ---------------------------------------------------------------------------
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at
  ) VALUES (
    v_user1,
    v_instance_id,
    'authenticated',
    'authenticated',
    'test-signup-1@example.invalid',
    jsonb_build_object(
      'display_name', 'SHOULD_BE_IGNORED',
      'state_code', 'DL',
      'preferred_language', 'hi-IN',
      'simple_mode', true,
      'plain_words', false,
      'onboarded', true,
      'doc_consent_given', true
    ),
    now(),
    now()
  );

  SELECT count(*) INTO v_count FROM public.user_profiles WHERE user_id = v_user1;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [1 profile count]: expected 1, got %', v_count;
  END IF;

  SELECT * INTO v_profile FROM public.user_profiles WHERE user_id = v_user1;
  IF v_profile.display_name IS NOT NULL OR v_profile.state_code IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL [1 profile defaults]: expected NULL display_name and state_code, got display_name=%, state_code=%',
      v_profile.display_name, v_profile.state_code;
  END IF;

  SELECT count(*) INTO v_count FROM public.user_preferences WHERE user_id = v_user1;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [1 preferences count]: expected 1, got %', v_count;
  END IF;

  SELECT * INTO v_prefs FROM public.user_preferences WHERE user_id = v_user1;
  IF v_prefs.preferred_language IS DISTINCT FROM 'en-IN'
     OR v_prefs.simple_mode IS DISTINCT FROM false
     OR v_prefs.plain_words IS DISTINCT FROM true
     OR v_prefs.onboarded IS DISTINCT FROM false
     OR v_prefs.active_service_id IS NOT NULL
     OR v_prefs.doc_consent_given IS DISTINCT FROM false
     OR v_prefs.doc_consent_at IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL [1 preferences defaults]: lang=%, simple=%, plain=%, onboarded=%, active_svc=%, consent=%, consent_at=%',
      v_prefs.preferred_language, v_prefs.simple_mode, v_prefs.plain_words,
      v_prefs.onboarded, v_prefs.active_service_id, v_prefs.doc_consent_given,
      v_prefs.doc_consent_at;
  END IF;

  -- ---------------------------------------------------------------------------
  -- 2. Repeated provisioning / backfill is idempotent and preserves edits
  -- ---------------------------------------------------------------------------
  UPDATE public.user_profiles
  SET display_name = 'Custom Test User'
  WHERE user_id = v_user1;

  UPDATE public.user_preferences
  SET preferred_language = 'kn-IN',
      simple_mode = true,
      onboarded = true
  WHERE user_id = v_user1;

  -- Run the exact two-step idempotent backfill twice
  FOR i IN 1..2 LOOP
    INSERT INTO public.user_profiles (user_id)
    SELECT u.id
    FROM auth.users AS u
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_preferences (user_id)
    SELECT p.user_id
    FROM public.user_profiles AS p
    ON CONFLICT (user_id) DO NOTHING;
  END LOOP;

  SELECT count(*) INTO v_count FROM public.user_profiles WHERE user_id = v_user1;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [2 profile idempotency]: expected 1, got %', v_count;
  END IF;
  SELECT count(*) INTO v_count FROM public.user_preferences WHERE user_id = v_user1;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [2 preferences idempotency]: expected 1, got %', v_count;
  END IF;

  SELECT * INTO v_profile FROM public.user_profiles WHERE user_id = v_user1;
  IF v_profile.display_name IS DISTINCT FROM 'Custom Test User' THEN
    RAISE EXCEPTION 'FAIL [2 profile overwritten]: display_name=%', v_profile.display_name;
  END IF;

  SELECT * INTO v_prefs FROM public.user_preferences WHERE user_id = v_user1;
  IF v_prefs.preferred_language IS DISTINCT FROM 'kn-IN'
     OR v_prefs.simple_mode IS DISTINCT FROM true
     OR v_prefs.onboarded IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'FAIL [2 preferences overwritten]: lang=%, simple=%, onboarded=%',
      v_prefs.preferred_language, v_prefs.simple_mode, v_prefs.onboarded;
  END IF;

  -- ---------------------------------------------------------------------------
  -- 3. Existing pre-trigger Auth users are backfilled safely (no metadata read)
  --    Checks whether the executing role can alter auth.users before calling
  --    DISABLE/ENABLE TRIGGER. Outer BEGIN; ... ROLLBACK; keeps the trigger
  --    enabled on abort when the legacy-user simulation branch executes.
  -- ---------------------------------------------------------------------------
  SELECT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_class AS c
    JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
    WHERE n.nspname = 'auth'
      AND c.relname = 'users'
      AND (
        EXISTS (
          SELECT 1
          FROM pg_catalog.pg_roles AS r
          WHERE r.rolname = current_user
            AND r.rolsuper
        )
        OR pg_catalog.pg_has_role(current_user, c.relowner, 'USAGE')
      )
  )
  INTO v_can_alter_auth_users;

  IF v_can_alter_auth_users THEN
    ALTER TABLE auth.users DISABLE TRIGGER on_auth_user_created;

    INSERT INTO auth.users (
      id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at
    ) VALUES (
      v_user2,
      v_instance_id,
      'authenticated',
      'authenticated',
      'test-signup-legacy-2@example.invalid',
      jsonb_build_object(
        'display_name', 'LEGACY_IGNORED',
        'preferred_language', 'ta-IN',
        'onboarded', true
      ),
      now(),
      now()
    );

    ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;

    SELECT count(*) INTO v_count FROM public.user_profiles WHERE user_id = v_user2;
    IF v_count <> 0 THEN
      RAISE EXCEPTION 'FAIL [3 pre-backfill]: expected 0 user_profiles for legacy user, got %', v_count;
    END IF;
    SELECT count(*) INTO v_count FROM public.user_preferences WHERE user_id = v_user2;
    IF v_count <> 0 THEN
      RAISE EXCEPTION 'FAIL [3 pre-backfill]: expected 0 user_preferences for legacy user, got %', v_count;
    END IF;

    -- Run the two-step backfill SQL
    INSERT INTO public.user_profiles (user_id)
    SELECT u.id
    FROM auth.users AS u
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_preferences (user_id)
    SELECT p.user_id
    FROM public.user_profiles AS p
    ON CONFLICT (user_id) DO NOTHING;

    SELECT * INTO v_profile FROM public.user_profiles WHERE user_id = v_user2;
    IF v_profile.user_id IS DISTINCT FROM v_user2
       OR v_profile.display_name IS NOT NULL
       OR v_profile.state_code IS NOT NULL THEN
      RAISE EXCEPTION 'FAIL [3 backfill profile]: expected NULL display_name and state_code, got display_name=%, state_code=%',
        v_profile.display_name, v_profile.state_code;
    END IF;

    SELECT * INTO v_prefs FROM public.user_preferences WHERE user_id = v_user2;
    IF v_prefs.user_id IS DISTINCT FROM v_user2
       OR v_prefs.preferred_language IS DISTINCT FROM 'en-IN'
       OR v_prefs.simple_mode IS DISTINCT FROM false
       OR v_prefs.plain_words IS DISTINCT FROM true
       OR v_prefs.onboarded IS DISTINCT FROM false
       OR v_prefs.active_service_id IS NOT NULL
       OR v_prefs.doc_consent_given IS DISTINCT FROM false
       OR v_prefs.doc_consent_at IS NOT NULL THEN
      RAISE EXCEPTION 'FAIL [3 backfill preferences]: lang=%, simple=%, plain=%, onboarded=%, active_svc=%, consent=%, consent_at=%',
        v_prefs.preferred_language, v_prefs.simple_mode, v_prefs.plain_words,
        v_prefs.onboarded, v_prefs.active_service_id, v_prefs.doc_consent_given,
        v_prefs.doc_consent_at;
    END IF;

    -- Confirm v_user1 stayed untouched
    SELECT * INTO v_prefs FROM public.user_preferences WHERE user_id = v_user1;
    IF v_prefs.preferred_language IS DISTINCT FROM 'kn-IN' THEN
      RAISE EXCEPTION 'FAIL [3 backfill mutated user1]: lang=%', v_prefs.preferred_language;
    END IF;
  ELSE
    RAISE NOTICE 'SKIP [3 pre-trigger legacy-user simulation]: executing role "%" cannot alter the Supabase-managed auth.users table (no owner/superuser privilege). Creating v_user2 normally to verify signup provisioning and idempotent backfill preservation instead.', current_user;

    INSERT INTO auth.users (
      id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at
    ) VALUES (
      v_user2,
      v_instance_id,
      'authenticated',
      'authenticated',
      'test-signup-legacy-2@example.invalid',
      jsonb_build_object(
        'display_name', 'LEGACY_IGNORED',
        'preferred_language', 'ta-IN',
        'onboarded', true
      ),
      now(),
      now()
    );

    -- Verify normal signup provisioning created exactly 1 profile + 1 preferences
    SELECT count(*) INTO v_count FROM public.user_profiles WHERE user_id = v_user2;
    IF v_count <> 1 THEN
      RAISE EXCEPTION 'FAIL [3 fallback signup profile count]: expected 1, got %', v_count;
    END IF;
    SELECT count(*) INTO v_count FROM public.user_preferences WHERE user_id = v_user2;
    IF v_count <> 1 THEN
      RAISE EXCEPTION 'FAIL [3 fallback signup preferences count]: expected 1, got %', v_count;
    END IF;

    SELECT * INTO v_profile FROM public.user_profiles WHERE user_id = v_user2;
    IF v_profile.user_id IS DISTINCT FROM v_user2
       OR v_profile.display_name IS NOT NULL
       OR v_profile.state_code IS NOT NULL THEN
      RAISE EXCEPTION 'FAIL [3 fallback signup profile defaults]: expected NULL display_name and state_code, got display_name=%, state_code=%',
        v_profile.display_name, v_profile.state_code;
    END IF;

    SELECT * INTO v_prefs FROM public.user_preferences WHERE user_id = v_user2;
    IF v_prefs.user_id IS DISTINCT FROM v_user2
       OR v_prefs.preferred_language IS DISTINCT FROM 'en-IN'
       OR v_prefs.simple_mode IS DISTINCT FROM false
       OR v_prefs.plain_words IS DISTINCT FROM true
       OR v_prefs.onboarded IS DISTINCT FROM false
       OR v_prefs.active_service_id IS NOT NULL
       OR v_prefs.doc_consent_given IS DISTINCT FROM false
       OR v_prefs.doc_consent_at IS NOT NULL THEN
      RAISE EXCEPTION 'FAIL [3 fallback signup preferences defaults]: lang=%, simple=%, plain=%, onboarded=%, active_svc=%, consent=%, consent_at=%',
        v_prefs.preferred_language, v_prefs.simple_mode, v_prefs.plain_words,
        v_prefs.onboarded, v_prefs.active_service_id, v_prefs.doc_consent_given,
        v_prefs.doc_consent_at;
    END IF;

    -- Run the two-step idempotent backfill SQL
    INSERT INTO public.user_profiles (user_id)
    SELECT u.id
    FROM auth.users AS u
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_preferences (user_id)
    SELECT p.user_id
    FROM public.user_profiles AS p
    ON CONFLICT (user_id) DO NOTHING;

    -- Verify no duplicates and existing values (user1 custom + user2 defaults) are not overwritten
    SELECT count(*) INTO v_count FROM public.user_profiles WHERE user_id = v_user2;
    IF v_count <> 1 THEN
      RAISE EXCEPTION 'FAIL [3 fallback backfill profile count]: expected 1, got %', v_count;
    END IF;
    SELECT count(*) INTO v_count FROM public.user_preferences WHERE user_id = v_user2;
    IF v_count <> 1 THEN
      RAISE EXCEPTION 'FAIL [3 fallback backfill preferences count]: expected 1, got %', v_count;
    END IF;

    SELECT * INTO v_profile FROM public.user_profiles WHERE user_id = v_user1;
    IF v_profile.display_name IS DISTINCT FROM 'Custom Test User' THEN
      RAISE EXCEPTION 'FAIL [3 fallback backfill mutated user1 profile]: display_name=%',
        v_profile.display_name;
    END IF;

    SELECT * INTO v_prefs FROM public.user_preferences WHERE user_id = v_user1;
    IF v_prefs.preferred_language IS DISTINCT FROM 'kn-IN'
       OR v_prefs.simple_mode IS DISTINCT FROM true
       OR v_prefs.onboarded IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'FAIL [3 fallback backfill mutated user1 preferences]: lang=%, simple=%, onboarded=%',
        v_prefs.preferred_language, v_prefs.simple_mode, v_prefs.onboarded;
    END IF;

    SELECT * INTO v_profile FROM public.user_profiles WHERE user_id = v_user2;
    IF v_profile.display_name IS NOT NULL OR v_profile.state_code IS NOT NULL THEN
      RAISE EXCEPTION 'FAIL [3 fallback backfill mutated user2 profile]: display_name=%, state_code=%',
        v_profile.display_name, v_profile.state_code;
    END IF;

    SELECT * INTO v_prefs FROM public.user_preferences WHERE user_id = v_user2;
    IF v_prefs.preferred_language IS DISTINCT FROM 'en-IN'
       OR v_prefs.simple_mode IS DISTINCT FROM false
       OR v_prefs.plain_words IS DISTINCT FROM true
       OR v_prefs.onboarded IS DISTINCT FROM false
       OR v_prefs.active_service_id IS NOT NULL
       OR v_prefs.doc_consent_given IS DISTINCT FROM false
       OR v_prefs.doc_consent_at IS NOT NULL THEN
      RAISE EXCEPTION 'FAIL [3 fallback backfill mutated user2 preferences]: lang=%, simple=%, plain=%, onboarded=%, active_svc=%, consent=%, consent_at=%',
        v_prefs.preferred_language, v_prefs.simple_mode, v_prefs.plain_words,
        v_prefs.onboarded, v_prefs.active_service_id, v_prefs.doc_consent_given,
        v_prefs.doc_consent_at;
    END IF;
  END IF;

  -- ---------------------------------------------------------------------------
  -- 4. Cross-user profile creation/access blocked & trigger RPC uncallable
  -- ---------------------------------------------------------------------------
  IF has_function_privilege('anon', 'private.handle_new_auth_user()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL [4 privilege]: anon must NOT have EXECUTE on private.handle_new_auth_user()';
  END IF;
  IF has_function_privilege('authenticated', 'private.handle_new_auth_user()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL [4 privilege]: authenticated must NOT have EXECUTE on private.handle_new_auth_user()';
  END IF;

  INSERT INTO auth.sessions (id, user_id, created_at, updated_at)
  VALUES (v_sess1, v_user1, now(), now());

  SET LOCAL ROLE authenticated;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user1, 'role', 'authenticated', 'session_id', v_sess1)::text,
    true
  );

  v_denied := false;
  BEGIN
    INSERT INTO public.user_profiles (user_id) VALUES (v_user2);
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [4 cross-user INSERT]: user1 created user2 profile';
  END IF;

  v_denied := false;
  BEGIN
    INSERT INTO public.user_preferences (user_id) VALUES (v_user2);
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [4 cross-user INSERT]: user1 created user2 preferences';
  END IF;

  SELECT count(*) INTO v_count FROM public.user_profiles WHERE user_id = v_user2;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [4 cross-user SELECT]: user1 saw user2 profile';
  END IF;
  SELECT count(*) INTO v_count FROM public.user_preferences WHERE user_id = v_user2;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [4 cross-user SELECT]: user1 saw user2 preferences';
  END IF;

  RESET ROLE;

  -- ---------------------------------------------------------------------------
  -- 5. Induced trigger failure rolls back auth.users insert (not swallowed)
  -- ---------------------------------------------------------------------------
  v_caught := false;
  v_errmsg := NULL;
  BEGIN
    CREATE OR REPLACE FUNCTION private.test_fail_pref_insert()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = ''
    AS $fn$
    BEGIN
      IF NEW.user_id = '33333333-3333-4333-8333-333333333333'::uuid THEN
        RAISE EXCEPTION 'induced preference insert failure';
      END IF;
      RETURN NEW;
    END;
    $fn$;

    DROP TRIGGER IF EXISTS trg_test_fail_pref_insert ON public.user_preferences;
    CREATE TRIGGER trg_test_fail_pref_insert
      BEFORE INSERT ON public.user_preferences
      FOR EACH ROW
      EXECUTE FUNCTION private.test_fail_pref_insert();

    INSERT INTO auth.users (
      id, instance_id, aud, role, email, created_at, updated_at
    ) VALUES (
      v_user_fail,
      v_instance_id,
      'authenticated',
      'authenticated',
      'test-signup-fail-3@example.invalid',
      now(),
      now()
    );
  EXCEPTION WHEN OTHERS THEN
    v_caught := true;
    v_errmsg := SQLERRM;
  END;

  DROP TRIGGER IF EXISTS trg_test_fail_pref_insert ON public.user_preferences;
  DROP FUNCTION IF EXISTS private.test_fail_pref_insert();

  IF NOT v_caught OR position('induced preference insert failure' in COALESCE(v_errmsg, '')) = 0 THEN
    RAISE EXCEPTION 'FAIL [5 rollback]: expected induced exception to propagate, caught=%, errmsg=%',
      v_caught, v_errmsg;
  END IF;

  SELECT count(*) INTO v_count FROM auth.users WHERE id = v_user_fail;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [5 rollback]: auth.users row persisted after trigger failure (%)', v_count;
  END IF;
  SELECT count(*) INTO v_count FROM public.user_profiles WHERE user_id = v_user_fail;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [5 rollback]: user_profiles row persisted after trigger failure (%)', v_count;
  END IF;
  SELECT count(*) INTO v_count FROM public.user_preferences WHERE user_id = v_user_fail;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [5 rollback]: user_preferences row persisted after trigger failure (%)', v_count;
  END IF;

  RAISE NOTICE 'PASS: profile_signup_trigger.test.sql';
END;
$$;

ROLLBACK;
