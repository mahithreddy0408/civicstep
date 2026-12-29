-- =============================================================================
-- CivicStep Database Test Suite: rls_isolation.test.sql
-- =============================================================================
-- Purpose:
--   Verifies anon denial, cross-user SELECT/INSERT/UPDATE/DELETE isolation
--   across ALL 6 private user-owned tables, active/deleted/missing/malformed
--   session enforcement via private.is_current_auth_session_active(), and
--   public.form_drafts DB validation trigger safeguards.
--
-- Execution:
--   Run as `postgres` in the Supabase SQL Editor or via `psql`.
--   Zero pgTAP or extension dependencies. Zero psql meta-commands.
--   All mutations are wrapped inside BEGIN; ... ROLLBACK; so no test data
--   persists after completion.
--
-- Fixtures:
--   All UUIDs, emails, and draft values are synthetic non-PII test constants.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_instance_id  constant uuid := '00000000-0000-0000-0000-000000000000';
  v_user_a       constant uuid := '11111111-1111-4111-8111-111111111111';
  v_user_b       constant uuid := '22222222-2222-4222-8222-222222222222';
  v_sess_a       constant uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  v_sess_b       constant uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  v_app_a        constant uuid := 'a1111111-1111-4111-8111-111111111111';
  v_app_b        constant uuid := 'b2222222-2222-4222-8222-222222222222';

  v_src_id       constant text := 'test-rls-src-fresh';
  v_service_id   constant text := 'test-rls-svc-1';
  v_service_id_2 constant text := 'test-rls-svc-2';
  v_doc_id       constant text := 'test-rls-svc-1-doc-1';
  v_step_id      constant text := 'test-rls-svc-1-step-1';

  v_count        integer;
  v_rows         integer;
  v_denied       boolean;
  v_sqlstate     text;
  v_errmsg       text;
  v_session_ok   boolean;
  v_oversized    jsonb;
  v_big_blob     text;

  v_case         record;
BEGIN
  -- ---------------------------------------------------------------------------
  -- 1. Setup synthetic catalog fixtures, users, sessions, and private rows
  -- ---------------------------------------------------------------------------
  INSERT INTO public.official_sources (
    id, name_i18n, authority_level, state_code, portal_url,
    verified_by, verified_at, review_due_at, freshness_status, is_active
  ) VALUES (
    v_src_id,
    '{"en-IN":"Test RLS Source"}'::jsonb,
    'state',
    'KA',
    'https://example.gov.in/test-rls-source',
    'test-suite',
    now() - interval '1 day',
    now() + interval '90 days',
    'fresh',
    true
  );

  INSERT INTO public.services (
    id, slug, category, name_i18n, summary_i18n,
    official_fee_i18n, bribe_warning_i18n,
    source_id, source_url, last_verified_at, is_published
  ) VALUES
    (
      v_service_id,
      'test-rls-svc-1',
      'certificates',
      '{"en-IN":"Test RLS Service 1"}'::jsonb,
      '{"en-IN":"Synthetic service for RLS isolation testing"}'::jsonb,
      '{"en-IN":"0"}'::jsonb,
      '{"en-IN":"Do not pay bribes"}'::jsonb,
      v_src_id,
      'https://example.gov.in/test-rls-svc-1',
      now() - interval '1 day',
      true
    ),
    (
      v_service_id_2,
      'test-rls-svc-2',
      'certificates',
      '{"en-IN":"Test RLS Service 2"}'::jsonb,
      '{"en-IN":"Synthetic second service for form draft testing"}'::jsonb,
      '{"en-IN":"0"}'::jsonb,
      '{"en-IN":"Do not pay bribes"}'::jsonb,
      v_src_id,
      'https://example.gov.in/test-rls-svc-2',
      now() - interval '1 day',
      true
    );

  -- Service-owned required document (scheme_id stays NULL per XOR check)
  INSERT INTO public.required_documents (
    id, service_id, scheme_id, sort_order, name_i18n, category, required
  ) VALUES (
    v_doc_id, v_service_id, NULL, 1,
    '{"en-IN":"Test Identity Proof"}'::jsonb,
    'identity',
    true
  );

  INSERT INTO public.application_steps (
    id, service_id, sort_order, title_i18n, detail_i18n, mode
  ) VALUES (
    v_step_id, v_service_id, 1,
    '{"en-IN":"Test Step 1"}'::jsonb,
    '{"en-IN":"Synthetic step detail"}'::jsonb,
    'online'
  );

  -- Insert synthetic Auth users (on_auth_user_created creates profiles + prefs)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, created_at, updated_at
  ) VALUES
    (v_user_a, v_instance_id, 'authenticated', 'authenticated', 'test-rls-user-a@example.invalid', now(), now()),
    (v_user_b, v_instance_id, 'authenticated', 'authenticated', 'test-rls-user-b@example.invalid', now(), now());

  -- Verify trigger provisioned profiles and preferences for both test users
  SELECT count(*) INTO v_count FROM public.user_profiles WHERE user_id IN (v_user_a, v_user_b);
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'FAIL [setup]: expected 2 auto-provisioned user_profiles, got %', v_count;
  END IF;
  SELECT count(*) INTO v_count FROM public.user_preferences WHERE user_id IN (v_user_a, v_user_b);
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'FAIL [setup]: expected 2 auto-provisioned user_preferences, got %', v_count;
  END IF;

  INSERT INTO auth.sessions (id, user_id, created_at, updated_at) VALUES
    (v_sess_a, v_user_a, now(), now()),
    (v_sess_b, v_user_b, now(), now());

  -- Seed distinct values across ALL 6 private tables for User A and User B
  UPDATE public.user_profiles SET display_name = 'Synthetic User A' WHERE user_id = v_user_a;
  UPDATE public.user_profiles SET display_name = 'Synthetic User B' WHERE user_id = v_user_b;

  UPDATE public.user_preferences SET preferred_language = 'kn-IN' WHERE user_id = v_user_a;
  UPDATE public.user_preferences SET preferred_language = 'hi-IN' WHERE user_id = v_user_b;

  INSERT INTO public.applications (
    id, user_id, service_id, reference_no, stage, submitted_at, notes
  ) VALUES
    (v_app_a, v_user_a, v_service_id, 'TEST-REF-A', 'submitted', current_date, 'Synthetic note A'),
    (v_app_b, v_user_b, v_service_id, 'TEST-REF-B', 'submitted', current_date, 'Synthetic note B');

  INSERT INTO public.user_doc_statuses (
    user_id, service_id, document_id, status
  ) VALUES
    (v_user_a, v_service_id, v_doc_id, 'have'),
    (v_user_b, v_service_id, v_doc_id, 'missing');

  INSERT INTO public.user_step_progress (
    user_id, service_id, step_id, completed
  ) VALUES
    (v_user_a, v_service_id, v_step_id, false),
    (v_user_b, v_service_id, v_step_id, true);

  INSERT INTO public.form_drafts (
    user_id, service_id, draft_data
  ) VALUES
    (v_user_a, v_service_id, jsonb_build_object('serviceId', v_service_id, 'district', 'Bengaluru Urban')),
    (v_user_b, v_service_id, jsonb_build_object('serviceId', v_service_id, 'district', 'Mysuru'));

  -- ---------------------------------------------------------------------------
  -- 2. anon denial on ALL 6 private tables (SELECT / INSERT / UPDATE / DELETE)
  -- ---------------------------------------------------------------------------
  SET LOCAL ROLE anon;
  PERFORM set_config('request.jwt.claims', '{}', true);

  -- 2a. user_profiles
  v_denied := false;
  BEGIN PERFORM 1 FROM public.user_profiles LIMIT 1; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: SELECT user_profiles was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN INSERT INTO public.user_profiles (user_id) VALUES (v_user_a); EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: INSERT user_profiles was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN UPDATE public.user_profiles SET display_name = 'Anon'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: UPDATE user_profiles was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN DELETE FROM public.user_profiles; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: DELETE user_profiles was not denied (42501)'; END IF;

  -- 2b. user_preferences
  v_denied := false;
  BEGIN PERFORM 1 FROM public.user_preferences LIMIT 1; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: SELECT user_preferences was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN INSERT INTO public.user_preferences (user_id) VALUES (v_user_a); EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: INSERT user_preferences was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN UPDATE public.user_preferences SET simple_mode = true; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: UPDATE user_preferences was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN DELETE FROM public.user_preferences; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: DELETE user_preferences was not denied (42501)'; END IF;

  -- 2c. applications
  v_denied := false;
  BEGIN PERFORM 1 FROM public.applications LIMIT 1; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: SELECT applications was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN
    INSERT INTO public.applications (user_id, service_id, reference_no, submitted_at)
    VALUES (v_user_a, v_service_id, 'TEST-ANON', current_date);
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: INSERT applications was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN UPDATE public.applications SET stage = 'ready'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: UPDATE applications was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN DELETE FROM public.applications; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: DELETE applications was not denied (42501)'; END IF;

  -- 2d. user_doc_statuses
  v_denied := false;
  BEGIN PERFORM 1 FROM public.user_doc_statuses LIMIT 1; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: SELECT user_doc_statuses was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN
    INSERT INTO public.user_doc_statuses (user_id, service_id, document_id, status)
    VALUES (v_user_a, v_service_id, v_doc_id, 'have');
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: INSERT user_doc_statuses was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN UPDATE public.user_doc_statuses SET status = 'missing'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: UPDATE user_doc_statuses was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN DELETE FROM public.user_doc_statuses; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: DELETE user_doc_statuses was not denied (42501)'; END IF;

  -- 2e. user_step_progress
  v_denied := false;
  BEGIN PERFORM 1 FROM public.user_step_progress LIMIT 1; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: SELECT user_step_progress was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN
    INSERT INTO public.user_step_progress (user_id, service_id, step_id, completed)
    VALUES (v_user_a, v_service_id, v_step_id, true);
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: INSERT user_step_progress was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN UPDATE public.user_step_progress SET completed = true; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: UPDATE user_step_progress was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN DELETE FROM public.user_step_progress; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: DELETE user_step_progress was not denied (42501)'; END IF;

  -- 2f. form_drafts
  v_denied := false;
  BEGIN PERFORM 1 FROM public.form_drafts LIMIT 1; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: SELECT form_drafts was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN
    INSERT INTO public.form_drafts (user_id, service_id, draft_data)
    VALUES (v_user_a, v_service_id_2, jsonb_build_object('serviceId', v_service_id_2));
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: INSERT form_drafts was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN
    UPDATE public.form_drafts
    SET draft_data = jsonb_build_object('serviceId', v_service_id, 'district', 'Anon');
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: UPDATE form_drafts was not denied (42501)'; END IF;
  v_denied := false;
  BEGIN DELETE FROM public.form_drafts; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [anon]: DELETE form_drafts was not denied (42501)'; END IF;

  RESET ROLE;

  -- ---------------------------------------------------------------------------
  -- 3. User A with active session: own-only SELECT/UPDATE, cross-user denied
  -- ---------------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_a, 'role', 'authenticated', 'session_id', v_sess_a)::text,
    true
  );

  SELECT private.is_current_auth_session_active() INTO v_session_ok;
  IF v_session_ok IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'FAIL [user_a active]: expected is_current_auth_session_active() = true, got %', v_session_ok;
  END IF;

  -- 3a. SELECT sees ONLY User A's row on all 6 tables
  SELECT count(*) INTO v_count FROM public.user_profiles;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: user_profiles count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.user_profiles WHERE user_id = v_user_b;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: leaked user_b user_profiles'; END IF;

  SELECT count(*) INTO v_count FROM public.user_preferences;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: user_preferences count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.user_preferences WHERE user_id = v_user_b;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: leaked user_b user_preferences'; END IF;

  SELECT count(*) INTO v_count FROM public.applications;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: applications count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.applications WHERE user_id = v_user_b;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: leaked user_b applications'; END IF;

  SELECT count(*) INTO v_count FROM public.user_doc_statuses;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: user_doc_statuses count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.user_doc_statuses WHERE user_id = v_user_b;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: leaked user_b user_doc_statuses'; END IF;

  SELECT count(*) INTO v_count FROM public.user_step_progress;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: user_step_progress count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.user_step_progress WHERE user_id = v_user_b;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: leaked user_b user_step_progress'; END IF;

  SELECT count(*) INTO v_count FROM public.form_drafts;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: form_drafts count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.form_drafts WHERE user_id = v_user_b;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [user_a SELECT]: leaked user_b form_drafts'; END IF;

  -- 3b. INSERT with user_id = user_b raises 42501 on all 6 tables
  v_denied := false;
  BEGIN INSERT INTO public.user_profiles (user_id) VALUES (v_user_b); EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [user_a INSERT]: cross-user user_profiles allowed'; END IF;

  v_denied := false;
  BEGIN INSERT INTO public.user_preferences (user_id) VALUES (v_user_b); EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [user_a INSERT]: cross-user user_preferences allowed'; END IF;

  v_denied := false;
  BEGIN
    INSERT INTO public.applications (user_id, service_id, reference_no, submitted_at)
    VALUES (v_user_b, v_service_id, 'TEST-CROSS-A', current_date);
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [user_a INSERT]: cross-user applications allowed'; END IF;

  v_denied := false;
  BEGIN
    INSERT INTO public.user_doc_statuses (user_id, service_id, document_id, status)
    VALUES (v_user_b, v_service_id, v_doc_id, 'have');
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [user_a INSERT]: cross-user user_doc_statuses allowed'; END IF;

  v_denied := false;
  BEGIN
    INSERT INTO public.user_step_progress (user_id, service_id, step_id, completed)
    VALUES (v_user_b, v_service_id, v_step_id, true);
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [user_a INSERT]: cross-user user_step_progress allowed'; END IF;

  v_denied := false;
  BEGIN
    INSERT INTO public.form_drafts (user_id, service_id, draft_data)
    VALUES (v_user_b, v_service_id_2, jsonb_build_object('serviceId', v_service_id_2, 'district', 'Udupi'));
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [user_a INSERT]: cross-user form_drafts allowed'; END IF;

  -- 3c. UPDATE / DELETE targeting User B affects 0 rows on all 6 tables
  UPDATE public.user_profiles SET display_name = 'Tampered' WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a UPDATE]: touched user_b user_profiles (%)', v_rows; END IF;
  DELETE FROM public.user_profiles WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a DELETE]: deleted user_b user_profiles (%)', v_rows; END IF;

  UPDATE public.user_preferences SET simple_mode = true WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a UPDATE]: touched user_b user_preferences (%)', v_rows; END IF;
  DELETE FROM public.user_preferences WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a DELETE]: deleted user_b user_preferences (%)', v_rows; END IF;

  UPDATE public.applications SET stage = 'ready' WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a UPDATE]: touched user_b applications (%)', v_rows; END IF;
  DELETE FROM public.applications WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a DELETE]: deleted user_b applications (%)', v_rows; END IF;

  UPDATE public.user_doc_statuses SET status = 'needs_fix' WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a UPDATE]: touched user_b user_doc_statuses (%)', v_rows; END IF;
  DELETE FROM public.user_doc_statuses WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a DELETE]: deleted user_b user_doc_statuses (%)', v_rows; END IF;

  UPDATE public.user_step_progress SET completed = false WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a UPDATE]: touched user_b user_step_progress (%)', v_rows; END IF;
  DELETE FROM public.user_step_progress WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a DELETE]: deleted user_b user_step_progress (%)', v_rows; END IF;

  UPDATE public.form_drafts
  SET draft_data = jsonb_build_object('serviceId', v_service_id, 'district', 'Tampered')
  WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a UPDATE]: touched user_b form_drafts (%)', v_rows; END IF;
  DELETE FROM public.form_drafts WHERE user_id = v_user_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [user_a DELETE]: deleted user_b form_drafts (%)', v_rows; END IF;

  -- 3d. Own-row UPDATE succeeds on all 6 tables (and enforces display_name <= 100)
  UPDATE public.user_profiles
  SET display_name = 'Synthetic User A Updated', state_code = 'KA'
  WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'FAIL [user_a own UPDATE]: user_profiles rows = %', v_rows; END IF;

  v_denied := false;
  BEGIN
    UPDATE public.user_profiles SET display_name = repeat('a', 101) WHERE user_id = v_user_a;
  EXCEPTION WHEN check_violation THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [user_a display_name CHECK]: 101-char display_name was accepted';
  END IF;

  UPDATE public.user_preferences SET plain_words = false WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'FAIL [user_a own UPDATE]: user_preferences rows = %', v_rows; END IF;

  UPDATE public.applications SET stage = 'verification' WHERE id = v_app_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'FAIL [user_a own UPDATE]: applications rows = %', v_rows; END IF;

  UPDATE public.user_doc_statuses SET status = 'needs_fix' WHERE user_id = v_user_a AND service_id = v_service_id AND document_id = v_doc_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'FAIL [user_a own UPDATE]: user_doc_statuses rows = %', v_rows; END IF;

  UPDATE public.user_step_progress SET completed = true, completed_at = now() WHERE user_id = v_user_a AND service_id = v_service_id AND step_id = v_step_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'FAIL [user_a own UPDATE]: user_step_progress rows = %', v_rows; END IF;

  UPDATE public.form_drafts
  SET draft_data = jsonb_build_object('serviceId', v_service_id, 'district', 'Dakshina Kannada')
  WHERE user_id = v_user_a AND service_id = v_service_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'FAIL [user_a own UPDATE]: form_drafts rows = %', v_rows; END IF;

  -- ---------------------------------------------------------------------------
  -- 4. Inactive / revoked / missing / malformed session rejection
  -- ---------------------------------------------------------------------------
  RESET ROLE;
  DELETE FROM auth.sessions WHERE id = v_sess_a;

  SET LOCAL ROLE authenticated;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_a, 'role', 'authenticated', 'session_id', v_sess_a)::text,
    true
  );

  SELECT private.is_current_auth_session_active() INTO v_session_ok;
  IF v_session_ok IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'FAIL [revoked session]: expected false, got %', v_session_ok;
  END IF;

  -- SELECT returns 0 rows on all 6 tables even though User A rows exist
  SELECT count(*) INTO v_count FROM public.user_profiles;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session SELECT]: user_profiles count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.user_preferences;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session SELECT]: user_preferences count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.applications;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session SELECT]: applications count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.user_doc_statuses;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session SELECT]: user_doc_statuses count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.user_step_progress;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session SELECT]: user_step_progress count = %', v_count; END IF;
  SELECT count(*) INTO v_count FROM public.form_drafts;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session SELECT]: form_drafts count = %', v_count; END IF;

  -- INSERT fails with 42501 on all 6 tables
  v_denied := false;
  BEGIN INSERT INTO public.user_profiles (user_id) VALUES (v_user_a); EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [revoked session INSERT]: user_profiles allowed'; END IF;
  v_denied := false;
  BEGIN INSERT INTO public.user_preferences (user_id) VALUES (v_user_a); EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [revoked session INSERT]: user_preferences allowed'; END IF;
  v_denied := false;
  BEGIN
    INSERT INTO public.applications (user_id, service_id, reference_no, submitted_at)
    VALUES (v_user_a, v_service_id, 'TEST-REVOKED', current_date);
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [revoked session INSERT]: applications allowed'; END IF;
  v_denied := false;
  BEGIN
    INSERT INTO public.user_doc_statuses (user_id, service_id, document_id, status)
    VALUES (v_user_a, v_service_id, v_doc_id, 'have');
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [revoked session INSERT]: user_doc_statuses allowed'; END IF;
  v_denied := false;
  BEGIN
    INSERT INTO public.user_step_progress (user_id, service_id, step_id, completed)
    VALUES (v_user_a, v_service_id, v_step_id, true);
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [revoked session INSERT]: user_step_progress allowed'; END IF;
  v_denied := false;
  BEGIN
    INSERT INTO public.form_drafts (user_id, service_id, draft_data)
    VALUES (v_user_a, v_service_id_2, jsonb_build_object('serviceId', v_service_id_2));
  EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [revoked session INSERT]: form_drafts allowed'; END IF;

  -- UPDATE and DELETE affect 0 rows on all 6 tables
  UPDATE public.user_profiles SET display_name = 'Revoked' WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session UPDATE]: user_profiles rows = %', v_rows; END IF;
  UPDATE public.user_preferences SET simple_mode = true WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session UPDATE]: user_preferences rows = %', v_rows; END IF;
  UPDATE public.applications SET stage = 'ready' WHERE id = v_app_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session UPDATE]: applications rows = %', v_rows; END IF;
  UPDATE public.user_doc_statuses SET status = 'missing' WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session UPDATE]: user_doc_statuses rows = %', v_rows; END IF;
  UPDATE public.user_step_progress SET completed = false WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session UPDATE]: user_step_progress rows = %', v_rows; END IF;
  UPDATE public.form_drafts
  SET draft_data = jsonb_build_object('serviceId', v_service_id, 'district', 'Revoked')
  WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session UPDATE]: form_drafts rows = %', v_rows; END IF;

  DELETE FROM public.user_profiles WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session DELETE]: user_profiles rows = %', v_rows; END IF;
  DELETE FROM public.user_preferences WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session DELETE]: user_preferences rows = %', v_rows; END IF;
  DELETE FROM public.applications WHERE id = v_app_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session DELETE]: applications rows = %', v_rows; END IF;
  DELETE FROM public.user_doc_statuses WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session DELETE]: user_doc_statuses rows = %', v_rows; END IF;
  DELETE FROM public.user_step_progress WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session DELETE]: user_step_progress rows = %', v_rows; END IF;
  DELETE FROM public.form_drafts WHERE user_id = v_user_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'FAIL [revoked session DELETE]: form_drafts rows = %', v_rows; END IF;

  -- Missing session_id claim returns false cleanly
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_b, 'role', 'authenticated')::text,
    true
  );
  SELECT private.is_current_auth_session_active() INTO v_session_ok;
  IF v_session_ok IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'FAIL [missing session_id]: expected false, got %', v_session_ok;
  END IF;

  -- Malformed non-UUID session_id claim returns false without cast error
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_b, 'role', 'authenticated', 'session_id', 'not-a-uuid')::text,
    true
  );
  SELECT private.is_current_auth_session_active() INTO v_session_ok;
  IF v_session_ok IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'FAIL [malformed session_id]: expected false, got %', v_session_ok;
  END IF;

  -- ---------------------------------------------------------------------------
  -- 5. form_drafts DB validation trigger (using User B active session)
  -- ---------------------------------------------------------------------------
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_b, 'role', 'authenticated', 'session_id', v_sess_b)::text,
    true
  );

  -- Build an incompressible >4096-byte JSONB payload (md5 hex resists TOAST compression)
  SELECT string_agg(md5(g::text), '') INTO v_big_blob FROM generate_series(1, 160) AS g;
  v_oversized := jsonb_build_object('serviceId', v_service_id_2, 'extraBlob', v_big_blob);
  IF pg_column_size(v_oversized) <= 4096 THEN
    RAISE EXCEPTION 'FAIL [setup]: expected oversized payload > 4096 bytes, got %', pg_column_size(v_oversized);
  END IF;

  FOR v_case IN
    SELECT * FROM (VALUES
      ('non-object json',      '[]'::jsonb,                                                                                 ''),
      ('extra key fullName',   jsonb_build_object('serviceId', v_service_id_2, 'fullName', 'Sentinel Test Person'),         'Sentinel Test Person'),
      ('non-string ageGroup',  jsonb_build_object('serviceId', v_service_id_2, 'ageGroup', 30),                             ''),
      ('missing serviceId',    jsonb_build_object('district', 'Bengaluru Urban'),                                           ''),
      ('mismatched serviceId', jsonb_build_object('serviceId', 'wrong-service-sentinel'),                                   'wrong-service-sentinel'),
      ('district > 100 chars', jsonb_build_object('serviceId', v_service_id_2, 'district', repeat('d', 101)),               repeat('d', 20)),
      ('aadhaar 12 digits',    jsonb_build_object('serviceId', v_service_id_2, 'occupation', '234567890123'),               '234567890123'),
      ('aadhaar 4-4-4 space',  jsonb_build_object('serviceId', v_service_id_2, 'occupation', '2345 6789 0123'),             '2345 6789 0123'),
      ('aadhaar 4-4-4 hyphen', jsonb_build_object('serviceId', v_service_id_2, 'occupation', '2345-6789-0123'),             '2345-6789-0123'),
      ('pan pattern',          jsonb_build_object('serviceId', v_service_id_2, 'villageOrArea', 'ABCDE1234F'),              'ABCDE1234F'),
      ('phone 10 digits',      jsonb_build_object('serviceId', v_service_id_2, 'villageOrArea', '9876543210'),              '9876543210'),
      ('phone +91 prefixed',   jsonb_build_object('serviceId', v_service_id_2, 'villageOrArea', '+91 9876543210'),          '9876543210'),
      ('ration card BPL',      jsonb_build_object('serviceId', v_service_id_2, 'occupation', 'BPL123456'),                  'BPL123456'),
      ('oversized > 4096 B',   v_oversized,                                                                                 left(v_big_blob, 32))
    ) AS cases(label, payload, sentinel)
  LOOP
    v_denied := false;
    v_sqlstate := NULL;
    v_errmsg := NULL;
    BEGIN
      INSERT INTO public.form_drafts (user_id, service_id, draft_data)
      VALUES (v_user_b, v_service_id_2, v_case.payload);
    EXCEPTION WHEN check_violation THEN
      v_denied := true;
      v_sqlstate := SQLSTATE;
      v_errmsg := SQLERRM;
    END;

    IF NOT v_denied OR v_sqlstate IS DISTINCT FROM '23514' THEN
      RAISE EXCEPTION 'FAIL [form_drafts %]: expected check_violation (23514), denied=%, sqlstate=%',
        v_case.label, v_denied, v_sqlstate;
    END IF;

    IF v_case.sentinel <> '' AND position(v_case.sentinel in v_errmsg) > 0 THEN
      RAISE EXCEPTION 'FAIL [form_drafts %]: error message echoed submitted sentinel value', v_case.label;
    END IF;
  END LOOP;

  -- Accept valid allowlisted payload
  INSERT INTO public.form_drafts (user_id, service_id, draft_data)
  VALUES (
    v_user_b,
    v_service_id_2,
    jsonb_build_object(
      'serviceId', v_service_id_2,
      'ageGroup', 'adult',
      'incomeBracket', 'below_1l',
      'district', 'Bengaluru Urban'
    )
  );

  SELECT count(*) INTO v_count
  FROM public.form_drafts
  WHERE user_id = v_user_b AND service_id = v_service_id_2;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [form_drafts valid INSERT]: expected 1 row, got %', v_count;
  END IF;

  -- Verify trigger also rejects invalid payloads on UPDATE without echoing sentinel
  v_denied := false;
  v_errmsg := NULL;
  BEGIN
    UPDATE public.form_drafts
    SET draft_data = jsonb_build_object('serviceId', v_service_id_2, 'occupation', 'ABCDE1234F')
    WHERE user_id = v_user_b AND service_id = v_service_id_2;
  EXCEPTION WHEN check_violation THEN
    v_denied := true;
    v_errmsg := SQLERRM;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [form_drafts invalid UPDATE]: expected check_violation (23514)';
  END IF;
  IF position('ABCDE1234F' in v_errmsg) > 0 THEN
    RAISE EXCEPTION 'FAIL [form_drafts invalid UPDATE]: error message echoed submitted sentinel value';
  END IF;

  RESET ROLE;
  RAISE NOTICE 'PASS: rls_isolation.test.sql';
END;
$$;

ROLLBACK;
