-- =============================================================================
-- CivicStep Database Test Suite: catalog_visibility.test.sql
-- =============================================================================
-- Purpose:
--   Verifies non-recursive catalog visibility RLS across ALL 7 public catalog
--   tables (including service_offices dual-source check, review_soon warning
--   visibility, stale-source child exclusion while keeping active stale rows
--   visible in official_sources, eligibility_rules rule-source check, and
--   required_documents XOR/linked-service check), explicit SELECT-only and
--   write-denial grants for both `anon` and `authenticated`, and denial of
--   public.v_stale_sources for client roles.
--
-- Execution:
--   Run as `postgres` in the Supabase SQL Editor or via `psql`.
--   Zero pgTAP or extension dependencies. Zero psql meta-commands.
--   All synthetic rows use the `test-vis-` prefix and are wrapped inside
--   BEGIN; ... ROLLBACK; so no test data persists.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_instance_id constant uuid := '00000000-0000-0000-0000-000000000000';
  v_auth_user   constant uuid := '99999999-9999-4999-8999-999999999999';
  v_auth_sess   constant uuid := 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  v_role        text;
  v_tbl         text;
  v_priv        text;
  v_actual      text[];
  v_expected    text[];
  v_status      text;
  v_past_due    boolean;
  v_non_fresh   boolean;
  v_denied      boolean;
  v_catalog_tbls constant text[] := ARRAY[
    'official_sources',
    'services',
    'service_offices',
    'government_schemes',
    'eligibility_rules',
    'required_documents',
    'application_steps'
  ];
BEGIN
  -- ---------------------------------------------------------------------------
  -- 1. Setup synthetic `test-vis-*` catalog rows as `postgres`
  -- ---------------------------------------------------------------------------

  -- 1a. official_sources (4): fresh active, review_soon active, stale active, fresh inactive
  INSERT INTO public.official_sources (
    id, name_i18n, authority_level, state_code, portal_url,
    verified_by, verified_at, review_due_at, freshness_status, is_active
  ) VALUES
    (
      'test-vis-src-fresh',
      '{"en-IN":"Test Fresh Source"}'::jsonb, 'state', 'KA',
      'https://example.gov.in/test-vis-src-fresh',
      'test-suite', now() - interval '1 day', now() + interval '90 days', 'fresh', true
    ),
    (
      'test-vis-src-review-soon',
      '{"en-IN":"Test Review Soon Source"}'::jsonb, 'state', 'KA',
      'https://example.gov.in/test-vis-src-review-soon',
      'test-suite', now() - interval '30 days', now() + interval '7 days', 'review_soon', true
    ),
    (
      'test-vis-src-stale',
      '{"en-IN":"Test Stale Source"}'::jsonb, 'state', 'KA',
      'https://example.gov.in/test-vis-src-stale',
      'test-suite', now() - interval '120 days', now() - interval '1 day', 'stale', true
    ),
    (
      'test-vis-src-inactive',
      '{"en-IN":"Test Inactive Fresh Source"}'::jsonb, 'state', 'KA',
      'https://example.gov.in/test-vis-src-inactive',
      'test-suite', now() - interval '1 day', now() + interval '90 days', 'fresh', false
    );

  -- 1b. services (5)
  INSERT INTO public.services (
    id, slug, category, name_i18n, summary_i18n,
    official_fee_i18n, bribe_warning_i18n,
    source_id, source_url, last_verified_at, is_published
  ) VALUES
    (
      'test-vis-svc-fresh', 'test-vis-svc-fresh', 'certificates',
      '{"en-IN":"Svc Fresh"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      '{"en-IN":"0"}'::jsonb, '{"en-IN":"No bribes"}'::jsonb,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-svc-fresh',
      now() - interval '1 day', true
    ),
    (
      'test-vis-svc-review-soon', 'test-vis-svc-review-soon', 'certificates',
      '{"en-IN":"Svc Review Soon"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      '{"en-IN":"0"}'::jsonb, '{"en-IN":"No bribes"}'::jsonb,
      'test-vis-src-review-soon', 'https://example.gov.in/test-vis-svc-review-soon',
      now() - interval '30 days', true
    ),
    (
      'test-vis-svc-stale', 'test-vis-svc-stale', 'certificates',
      '{"en-IN":"Svc Stale"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      '{"en-IN":"0"}'::jsonb, '{"en-IN":"No bribes"}'::jsonb,
      'test-vis-src-stale', 'https://example.gov.in/test-vis-svc-stale',
      now() - interval '120 days', true
    ),
    (
      'test-vis-svc-inactive-src', 'test-vis-svc-inactive-src', 'certificates',
      '{"en-IN":"Svc Inactive Src"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      '{"en-IN":"0"}'::jsonb, '{"en-IN":"No bribes"}'::jsonb,
      'test-vis-src-inactive', 'https://example.gov.in/test-vis-svc-inactive-src',
      now() - interval '1 day', true
    ),
    (
      'test-vis-svc-unpub', 'test-vis-svc-unpub', 'certificates',
      '{"en-IN":"Svc Unpub"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      '{"en-IN":"0"}'::jsonb, '{"en-IN":"No bribes"}'::jsonb,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-svc-unpub',
      now() - interval '1 day', false
    );

  -- 1c. service_offices (8 — covers dual-source visibility in both directions)
  INSERT INTO public.service_offices (
    service_id, id, name_i18n, area, accepts_token,
    source_id, source_url, verified_by, verified_at, review_due_at,
    freshness_status, is_published
  ) VALUES
    (
      'test-vis-svc-fresh', 'test-vis-off-visible',
      '{"en-IN":"Office Visible"}'::jsonb, 'Test Area', NULL,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-off-visible',
      'test-suite', now() - interval '1 day', now() + interval '90 days',
      'fresh', true
    ),
    (
      'test-vis-svc-fresh', 'test-vis-off-warn-own',
      '{"en-IN":"Office Warn Own"}'::jsonb, 'Test Area', NULL,
      'test-vis-src-review-soon', 'https://example.gov.in/test-vis-off-warn-own',
      'test-suite', now() - interval '30 days', now() + interval '7 days',
      'review_soon', true
    ),
    (
      'test-vis-svc-review-soon', 'test-vis-off-warn-parent',
      '{"en-IN":"Office Warn Parent"}'::jsonb, 'Test Area', NULL,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-off-warn-parent',
      'test-suite', now() - interval '1 day', now() + interval '90 days',
      'fresh', true
    ),
    (
      'test-vis-svc-fresh', 'test-vis-off-hide-own-stale',
      '{"en-IN":"Office Hide Own Stale"}'::jsonb, 'Test Area', NULL,
      'test-vis-src-stale', 'https://example.gov.in/test-vis-off-hide-own-stale',
      'test-suite', now() - interval '120 days', now() - interval '1 day',
      'stale', true
    ),
    (
      'test-vis-svc-fresh', 'test-vis-off-hide-own-inactive',
      '{"en-IN":"Office Hide Own Inactive"}'::jsonb, 'Test Area', NULL,
      'test-vis-src-inactive', 'https://example.gov.in/test-vis-off-hide-own-inactive',
      'test-suite', now() - interval '1 day', now() + interval '90 days',
      'fresh', true
    ),
    (
      'test-vis-svc-stale', 'test-vis-off-hide-parent-stale',
      '{"en-IN":"Office Hide Parent Stale"}'::jsonb, 'Test Area', NULL,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-off-hide-parent-stale',
      'test-suite', now() - interval '1 day', now() + interval '90 days',
      'fresh', true
    ),
    (
      'test-vis-svc-unpub', 'test-vis-off-hide-parent-unpub',
      '{"en-IN":"Office Hide Parent Unpub"}'::jsonb, 'Test Area', NULL,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-off-hide-parent-unpub',
      'test-suite', now() - interval '1 day', now() + interval '90 days',
      'fresh', true
    ),
    (
      'test-vis-svc-fresh', 'test-vis-off-hide-unpub',
      '{"en-IN":"Office Hide Unpub"}'::jsonb, 'Test Area', NULL,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-off-hide-unpub',
      'test-suite', now() - interval '1 day', now() + interval '90 days',
      'fresh', false
    );

  -- 1d. government_schemes (6)
  INSERT INTO public.government_schemes (
    id, category, name_i18n, benefit_i18n, summary_i18n,
    linked_service_id, source_id, source_url,
    official_fee_i18n, last_verified_at, is_published
  ) VALUES
    (
      'test-vis-sch-fresh', 'benefits',
      '{"en-IN":"Scheme Fresh"}'::jsonb, '{"en-IN":"Benefit"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      NULL, 'test-vis-src-fresh', 'https://example.gov.in/test-vis-sch-fresh',
      '{"en-IN":"0"}'::jsonb, now() - interval '1 day', true
    ),
    (
      'test-vis-sch-review-soon', 'benefits',
      '{"en-IN":"Scheme Review Soon"}'::jsonb, '{"en-IN":"Benefit"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      NULL, 'test-vis-src-review-soon', 'https://example.gov.in/test-vis-sch-review-soon',
      '{"en-IN":"0"}'::jsonb, now() - interval '30 days', true
    ),
    (
      'test-vis-sch-stale', 'benefits',
      '{"en-IN":"Scheme Stale"}'::jsonb, '{"en-IN":"Benefit"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      NULL, 'test-vis-src-stale', 'https://example.gov.in/test-vis-sch-stale',
      '{"en-IN":"0"}'::jsonb, now() - interval '120 days', true
    ),
    (
      'test-vis-sch-linked-stale', 'benefits',
      '{"en-IN":"Scheme Linked Stale"}'::jsonb, '{"en-IN":"Benefit"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      'test-vis-svc-stale', 'test-vis-src-fresh', 'https://example.gov.in/test-vis-sch-linked-stale',
      '{"en-IN":"0"}'::jsonb, now() - interval '1 day', true
    ),
    (
      'test-vis-sch-linked-fresh', 'benefits',
      '{"en-IN":"Scheme Linked Fresh"}'::jsonb, '{"en-IN":"Benefit"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      'test-vis-svc-fresh', 'test-vis-src-fresh', 'https://example.gov.in/test-vis-sch-linked-fresh',
      '{"en-IN":"0"}'::jsonb, now() - interval '1 day', true
    ),
    (
      'test-vis-sch-unpub', 'benefits',
      '{"en-IN":"Scheme Unpub"}'::jsonb, '{"en-IN":"Benefit"}'::jsonb, '{"en-IN":"Summary"}'::jsonb,
      NULL, 'test-vis-src-fresh', 'https://example.gov.in/test-vis-sch-unpub',
      '{"en-IN":"0"}'::jsonb, now() - interval '1 day', false
    );

  -- 1e. eligibility_rules (7 — checks parent scheme + optional rule source_id)
  INSERT INTO public.eligibility_rules (
    scheme_id, rule_key, operator, value_json, description_i18n,
    is_required, sort_order, source_id, source_url
  ) VALUES
    (
      'test-vis-sch-fresh', 'test-vis-rule-null-src', 'eq', '"KA"'::jsonb,
      '{"en-IN":"Null rule source"}'::jsonb, true, 1, NULL, NULL
    ),
    (
      'test-vis-sch-fresh', 'test-vis-rule-fresh-src', 'eq', '"KA"'::jsonb,
      '{"en-IN":"Fresh rule source"}'::jsonb, true, 2,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-rule-fresh'
    ),
    (
      'test-vis-sch-fresh', 'test-vis-rule-review-soon-src', 'eq', '"KA"'::jsonb,
      '{"en-IN":"Review soon rule source"}'::jsonb, true, 3,
      'test-vis-src-review-soon', 'https://example.gov.in/test-vis-rule-review-soon'
    ),
    (
      'test-vis-sch-fresh', 'test-vis-rule-stale-src', 'eq', '"KA"'::jsonb,
      '{"en-IN":"Stale rule source"}'::jsonb, true, 4,
      'test-vis-src-stale', 'https://example.gov.in/test-vis-rule-stale'
    ),
    (
      'test-vis-sch-fresh', 'test-vis-rule-inactive-src', 'eq', '"KA"'::jsonb,
      '{"en-IN":"Inactive rule source"}'::jsonb, true, 5,
      'test-vis-src-inactive', 'https://example.gov.in/test-vis-rule-inactive'
    ),
    (
      'test-vis-sch-stale', 'test-vis-rule-hidden-scheme', 'eq', '"KA"'::jsonb,
      '{"en-IN":"Under stale scheme"}'::jsonb, true, 1,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-rule-hidden-scheme'
    ),
    (
      'test-vis-sch-linked-stale', 'test-vis-rule-linked-stale-scheme', 'eq', '"KA"'::jsonb,
      '{"en-IN":"Under scheme linked to stale service"}'::jsonb, true, 1,
      'test-vis-src-fresh', 'https://example.gov.in/test-vis-rule-linked-stale'
    );

  -- 1f. required_documents (5 — XOR service_id / scheme_id)
  INSERT INTO public.required_documents (
    id, service_id, scheme_id, sort_order, name_i18n, category, required
  ) VALUES
    (
      'test-vis-doc-svc-visible', 'test-vis-svc-fresh', NULL, 1,
      '{"en-IN":"Doc Svc Visible"}'::jsonb, 'identity', true
    ),
    (
      'test-vis-doc-svc-hidden', 'test-vis-svc-stale', NULL, 1,
      '{"en-IN":"Doc Svc Hidden"}'::jsonb, 'identity', true
    ),
    (
      'test-vis-doc-sch-visible', NULL, 'test-vis-sch-fresh', 1,
      '{"en-IN":"Doc Sch Visible"}'::jsonb, 'income', true
    ),
    (
      'test-vis-doc-sch-linked-stale', NULL, 'test-vis-sch-linked-stale', 1,
      '{"en-IN":"Doc Sch Linked Stale"}'::jsonb, 'income', true
    ),
    (
      'test-vis-doc-sch-hidden', NULL, 'test-vis-sch-unpub', 1,
      '{"en-IN":"Doc Sch Hidden"}'::jsonb, 'income', true
    );

  -- 1g. application_steps (4)
  INSERT INTO public.application_steps (
    id, service_id, sort_order, title_i18n, detail_i18n, mode
  ) VALUES
    (
      'test-vis-step-visible', 'test-vis-svc-fresh', 1,
      '{"en-IN":"Step Visible"}'::jsonb, '{"en-IN":"Detail"}'::jsonb, 'online'
    ),
    (
      'test-vis-step-review-soon', 'test-vis-svc-review-soon', 1,
      '{"en-IN":"Step Review Soon"}'::jsonb, '{"en-IN":"Detail"}'::jsonb, 'office'
    ),
    (
      'test-vis-step-stale', 'test-vis-svc-stale', 1,
      '{"en-IN":"Step Stale"}'::jsonb, '{"en-IN":"Detail"}'::jsonb, 'both'
    ),
    (
      'test-vis-step-unpub', 'test-vis-svc-unpub', 1,
      '{"en-IN":"Step Unpub"}'::jsonb, '{"en-IN":"Detail"}'::jsonb, 'online'
    );

  -- Synthetic authenticated user + active session for role='authenticated' checks
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, created_at, updated_at
  ) VALUES (
    v_auth_user, v_instance_id, 'authenticated', 'authenticated',
    'test-vis-user@example.invalid', now(), now()
  );

  INSERT INTO auth.sessions (id, user_id, created_at, updated_at)
  VALUES (v_auth_sess, v_auth_user, now(), now());

  -- ---------------------------------------------------------------------------
  -- 2. Assert visibility, freshness warnings, write denial, and v_stale_sources
  --    denial for BOTH `anon` and `authenticated`
  -- ---------------------------------------------------------------------------
  FOREACH v_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    EXECUTE 'SET LOCAL ROLE ' || quote_ident(v_role);

    IF v_role = 'authenticated' THEN
      PERFORM set_config(
        'request.jwt.claims',
        json_build_object('sub', v_auth_user, 'role', 'authenticated', 'session_id', v_auth_sess)::text,
        true
      );
    ELSE
      PERFORM set_config('request.jwt.claims', '{}', true);
    END IF;

    -- 2a. official_sources: active stale remains visible as provenance; inactive hidden
    SELECT COALESCE(array_agg(id), ARRAY[]::text[]) INTO v_actual
    FROM public.official_sources WHERE id LIKE 'test-vis-%';
    v_expected := ARRAY['test-vis-src-fresh', 'test-vis-src-review-soon', 'test-vis-src-stale'];
    IF NOT (v_actual <@ v_expected AND v_expected <@ v_actual AND cardinality(v_actual) = cardinality(v_expected)) THEN
      RAISE EXCEPTION 'FAIL [% official_sources]: expected %, got %', v_role, v_expected, v_actual;
    END IF;

    SELECT freshness_status INTO v_status FROM public.official_sources WHERE id = 'test-vis-src-review-soon';
    IF v_status IS DISTINCT FROM 'review_soon' THEN
      RAISE EXCEPTION 'FAIL [% official_sources review_soon]: got %', v_role, v_status;
    END IF;
    SELECT freshness_status INTO v_status FROM public.official_sources WHERE id = 'test-vis-src-stale';
    IF v_status IS DISTINCT FROM 'stale' THEN
      RAISE EXCEPTION 'FAIL [% official_sources stale]: got %', v_role, v_status;
    END IF;

    -- 2b. services: published + active fresh/review_soon source only
    SELECT COALESCE(array_agg(id), ARRAY[]::text[]) INTO v_actual
    FROM public.services WHERE id LIKE 'test-vis-%';
    v_expected := ARRAY['test-vis-svc-fresh', 'test-vis-svc-review-soon'];
    IF NOT (v_actual <@ v_expected AND v_expected <@ v_actual AND cardinality(v_actual) = cardinality(v_expected)) THEN
      RAISE EXCEPTION 'FAIL [% services]: expected %, got %', v_role, v_expected, v_actual;
    END IF;

    -- 2c. service_offices: dual-source visibility (own source + parent service/source)
    SELECT COALESCE(array_agg(id), ARRAY[]::text[]) INTO v_actual
    FROM public.service_offices WHERE id LIKE 'test-vis-%';
    v_expected := ARRAY['test-vis-off-visible', 'test-vis-off-warn-own', 'test-vis-off-warn-parent'];
    IF NOT (v_actual <@ v_expected AND v_expected <@ v_actual AND cardinality(v_actual) = cardinality(v_expected)) THEN
      RAISE EXCEPTION 'FAIL [% service_offices]: expected %, got %', v_role, v_expected, v_actual;
    END IF;

    SELECT freshness_status INTO v_status FROM public.service_offices WHERE id = 'test-vis-off-warn-own';
    IF v_status IS DISTINCT FROM 'review_soon' THEN
      RAISE EXCEPTION 'FAIL [% service_offices warn-own freshness]: got %', v_role, v_status;
    END IF;

    -- 2d. government_schemes: scheme source + optional linked_service/source
    SELECT COALESCE(array_agg(id), ARRAY[]::text[]) INTO v_actual
    FROM public.government_schemes WHERE id LIKE 'test-vis-%';
    v_expected := ARRAY['test-vis-sch-fresh', 'test-vis-sch-linked-fresh', 'test-vis-sch-review-soon'];
    IF NOT (v_actual <@ v_expected AND v_expected <@ v_actual AND cardinality(v_actual) = cardinality(v_expected)) THEN
      RAISE EXCEPTION 'FAIL [% government_schemes]: expected %, got %', v_role, v_expected, v_actual;
    END IF;

    -- 2e. eligibility_rules: visible parent scheme + optional active non-stale rule source
    SELECT COALESCE(array_agg(rule_key), ARRAY[]::text[]) INTO v_actual
    FROM public.eligibility_rules WHERE rule_key LIKE 'test-vis-%';
    v_expected := ARRAY['test-vis-rule-fresh-src', 'test-vis-rule-null-src', 'test-vis-rule-review-soon-src'];
    IF NOT (v_actual <@ v_expected AND v_expected <@ v_actual AND cardinality(v_actual) = cardinality(v_expected)) THEN
      RAISE EXCEPTION 'FAIL [% eligibility_rules]: expected %, got %', v_role, v_expected, v_actual;
    END IF;

    -- 2f. required_documents: XOR parent (service OR scheme including linked service)
    SELECT COALESCE(array_agg(id), ARRAY[]::text[]) INTO v_actual
    FROM public.required_documents WHERE id LIKE 'test-vis-%';
    v_expected := ARRAY['test-vis-doc-sch-visible', 'test-vis-doc-svc-visible'];
    IF NOT (v_actual <@ v_expected AND v_expected <@ v_actual AND cardinality(v_actual) = cardinality(v_expected)) THEN
      RAISE EXCEPTION 'FAIL [% required_documents]: expected %, got %', v_role, v_expected, v_actual;
    END IF;

    -- 2g. application_steps: visible parent service only
    SELECT COALESCE(array_agg(id), ARRAY[]::text[]) INTO v_actual
    FROM public.application_steps WHERE id LIKE 'test-vis-%';
    v_expected := ARRAY['test-vis-step-review-soon', 'test-vis-step-visible'];
    IF NOT (v_actual <@ v_expected AND v_expected <@ v_actual AND cardinality(v_actual) = cardinality(v_expected)) THEN
      RAISE EXCEPTION 'FAIL [% application_steps]: expected %, got %', v_role, v_expected, v_actual;
    END IF;

    -- 2h. Explicit grant checks on all 7 catalog tables
    FOREACH v_tbl IN ARRAY v_catalog_tbls LOOP
      IF NOT has_table_privilege(v_role, 'public.' || v_tbl, 'SELECT') THEN
        RAISE EXCEPTION 'FAIL [% grant]: missing SELECT on public.%', v_role, v_tbl;
      END IF;
      FOREACH v_priv IN ARRAY ARRAY['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE'] LOOP
        IF has_table_privilege(v_role, 'public.' || v_tbl, v_priv) THEN
          RAISE EXCEPTION 'FAIL [% grant]: unexpected % privilege on public.%', v_role, v_priv, v_tbl;
        END IF;
      END LOOP;
    END LOOP;

    -- 2i. Runtime INSERT / UPDATE / DELETE denial (42501) on all 7 catalog tables
    v_denied := false;
    BEGIN
      INSERT INTO public.official_sources (
        id, name_i18n, portal_url, verified_by, verified_at, review_due_at, freshness_status
      ) VALUES (
        'test-vis-denied-src', '{}'::jsonb, 'https://example.gov.in/x', 'x', now(), now(), 'fresh'
      );
    EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: INSERT official_sources allowed', v_role; END IF;
    v_denied := false;
    BEGIN UPDATE public.official_sources SET is_active = false WHERE id = 'test-vis-src-fresh'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: UPDATE official_sources allowed', v_role; END IF;
    v_denied := false;
    BEGIN DELETE FROM public.official_sources WHERE id = 'test-vis-src-fresh'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: DELETE official_sources allowed', v_role; END IF;

    v_denied := false;
    BEGIN
      INSERT INTO public.services (
        id, slug, category, name_i18n, summary_i18n, official_fee_i18n, bribe_warning_i18n,
        source_id, source_url, last_verified_at
      ) VALUES (
        'test-vis-denied-svc', 'test-vis-denied-svc', 'certificates', '{}'::jsonb, '{}'::jsonb,
        '{}'::jsonb, '{}'::jsonb, 'test-vis-src-fresh', 'https://example.gov.in/x', now()
      );
    EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: INSERT services allowed', v_role; END IF;
    v_denied := false;
    BEGIN UPDATE public.services SET is_published = false WHERE id = 'test-vis-svc-fresh'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: UPDATE services allowed', v_role; END IF;
    v_denied := false;
    BEGIN DELETE FROM public.services WHERE id = 'test-vis-svc-fresh'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: DELETE services allowed', v_role; END IF;

    v_denied := false;
    BEGIN
      INSERT INTO public.service_offices (
        service_id, id, name_i18n, area, source_id, source_url,
        verified_by, verified_at, review_due_at, freshness_status
      ) VALUES (
        'test-vis-svc-fresh', 'test-vis-denied-off', '{}'::jsonb, 'Area',
        'test-vis-src-fresh', 'https://example.gov.in/x', 'x', now(), now(), 'fresh'
      );
    EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: INSERT service_offices allowed', v_role; END IF;
    v_denied := false;
    BEGIN UPDATE public.service_offices SET area = 'Tampered' WHERE id = 'test-vis-off-visible'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: UPDATE service_offices allowed', v_role; END IF;
    v_denied := false;
    BEGIN DELETE FROM public.service_offices WHERE id = 'test-vis-off-visible'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: DELETE service_offices allowed', v_role; END IF;

    v_denied := false;
    BEGIN
      INSERT INTO public.government_schemes (
        id, category, name_i18n, benefit_i18n, summary_i18n,
        source_id, source_url, official_fee_i18n, last_verified_at
      ) VALUES (
        'test-vis-denied-sch', 'benefits', '{}'::jsonb, '{}'::jsonb, '{}'::jsonb,
        'test-vis-src-fresh', 'https://example.gov.in/x', '{}'::jsonb, now()
      );
    EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: INSERT government_schemes allowed', v_role; END IF;
    v_denied := false;
    BEGIN UPDATE public.government_schemes SET is_published = false WHERE id = 'test-vis-sch-fresh'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: UPDATE government_schemes allowed', v_role; END IF;
    v_denied := false;
    BEGIN DELETE FROM public.government_schemes WHERE id = 'test-vis-sch-fresh'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: DELETE government_schemes allowed', v_role; END IF;

    v_denied := false;
    BEGIN
      INSERT INTO public.eligibility_rules (
        scheme_id, rule_key, operator, value_json, description_i18n
      ) VALUES (
        'test-vis-sch-fresh', 'test-vis-denied-rule', 'eq', '"x"'::jsonb, '{}'::jsonb
      );
    EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: INSERT eligibility_rules allowed', v_role; END IF;
    v_denied := false;
    BEGIN UPDATE public.eligibility_rules SET is_required = false WHERE rule_key = 'test-vis-rule-null-src'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: UPDATE eligibility_rules allowed', v_role; END IF;
    v_denied := false;
    BEGIN DELETE FROM public.eligibility_rules WHERE rule_key = 'test-vis-rule-null-src'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: DELETE eligibility_rules allowed', v_role; END IF;

    v_denied := false;
    BEGIN
      INSERT INTO public.required_documents (
        id, service_id, scheme_id, name_i18n
      ) VALUES (
        'test-vis-denied-doc', 'test-vis-svc-fresh', NULL, '{}'::jsonb
      );
    EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: INSERT required_documents allowed', v_role; END IF;
    v_denied := false;
    BEGIN UPDATE public.required_documents SET required = false WHERE id = 'test-vis-doc-svc-visible'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: UPDATE required_documents allowed', v_role; END IF;
    v_denied := false;
    BEGIN DELETE FROM public.required_documents WHERE id = 'test-vis-doc-svc-visible'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: DELETE required_documents allowed', v_role; END IF;

    v_denied := false;
    BEGIN
      INSERT INTO public.application_steps (
        id, service_id, sort_order, title_i18n, detail_i18n, mode
      ) VALUES (
        'test-vis-denied-step', 'test-vis-svc-fresh', 99, '{}'::jsonb, '{}'::jsonb, 'online'
      );
    EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: INSERT application_steps allowed', v_role; END IF;
    v_denied := false;
    BEGIN UPDATE public.application_steps SET mode = 'office' WHERE id = 'test-vis-step-visible'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: UPDATE application_steps allowed', v_role; END IF;
    v_denied := false;
    BEGIN DELETE FROM public.application_steps WHERE id = 'test-vis-step-visible'; EXCEPTION WHEN insufficient_privilege THEN v_denied := true; END;
    IF NOT v_denied THEN RAISE EXCEPTION 'FAIL [% write]: DELETE application_steps allowed', v_role; END IF;

    -- 2j. v_stale_sources MUST be denied for anon and authenticated
    IF has_table_privilege(v_role, 'public.v_stale_sources', 'SELECT') THEN
      RAISE EXCEPTION 'FAIL [% v_stale_sources]: unexpected SELECT privilege', v_role;
    END IF;
    v_denied := false;
    BEGIN
      PERFORM 1 FROM public.v_stale_sources LIMIT 1;
    EXCEPTION WHEN insufficient_privilege THEN
      v_denied := true;
    END;
    IF NOT v_denied THEN
      RAISE EXCEPTION 'FAIL [% v_stale_sources]: SELECT was not denied (42501)', v_role;
    END IF;

    RESET ROLE;
  END LOOP;

  -- ---------------------------------------------------------------------------
  -- 3. Admin/backend access to public.v_stale_sources (service_role + postgres)
  -- ---------------------------------------------------------------------------
  IF NOT has_table_privilege('service_role', 'public.v_stale_sources', 'SELECT') THEN
    RAISE EXCEPTION 'FAIL [service_role v_stale_sources]: missing SELECT privilege';
  END IF;

  SELECT COALESCE(array_agg(id), ARRAY[]::text[]) INTO v_actual
  FROM public.v_stale_sources WHERE id LIKE 'test-vis-%';
  v_expected := ARRAY['test-vis-src-review-soon', 'test-vis-src-stale'];
  IF NOT (v_actual <@ v_expected AND v_expected <@ v_actual AND cardinality(v_actual) = cardinality(v_expected)) THEN
    RAISE EXCEPTION 'FAIL [postgres v_stale_sources]: expected %, got %', v_expected, v_actual;
  END IF;

  SELECT is_past_due, is_non_fresh INTO v_past_due, v_non_fresh
  FROM public.v_stale_sources WHERE id = 'test-vis-src-stale';
  IF v_past_due IS DISTINCT FROM true OR v_non_fresh IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'FAIL [postgres v_stale_sources stale flags]: is_past_due=%, is_non_fresh=%', v_past_due, v_non_fresh;
  END IF;

  SELECT is_past_due, is_non_fresh INTO v_past_due, v_non_fresh
  FROM public.v_stale_sources WHERE id = 'test-vis-src-review-soon';
  IF v_past_due IS DISTINCT FROM false OR v_non_fresh IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'FAIL [postgres v_stale_sources review_soon flags]: is_past_due=%, is_non_fresh=%', v_past_due, v_non_fresh;
  END IF;

  RAISE NOTICE 'PASS: catalog_visibility.test.sql';
END;
$$;

ROLLBACK;
