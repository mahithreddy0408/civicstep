-- =============================================================================
-- DEV DEMO ONLY — NEVER RUN IN PRODUCTION OR VIA backend/scripts/seed.js
-- =============================================================================
-- Source: Synthetic INITIAL_APPLICATIONS personas extracted read-only from
--         remotes/origin/frontend:prototype/src/data/services.ts
--           - app-income-ramesh   (income-cert, verification)
--           - app-ssp-priya       (scholarship, submitted)
--           - app-aadhaar-lakshmi (aadhaar, ready)
--
-- Privacy & Safety Notes:
--   - Isolated from supabase/seed/*.json catalog files so backend/scripts/seed.js
--     never reads or upserts demo user applications.
--   - Reference numbers use clearly synthetic "DEMO-*" values (no real Aadhaar,
--     PAN, RD, ration card, bank, or phone numbers).
--   - next_action_i18n keys normalized to canonical BCP-47 (en-IN/kn-IN/hi-IN).
--   - Reruns are idempotent via ON CONFLICT (user_id, service_id, reference_no).
--
-- Usage (hosted DEV Supabase SQL Editor only):
--   1. Confirm migrations 0001..0004 are applied and target catalog services
--      ('income-cert', 'scholarship', 'aadhaar') are seeded.
--   2. Create a disposable dev Auth test user (which provisions user_profiles
--      via private.handle_new_auth_user()).
--   3. Replace v_demo_user_id := NULL below with that dev test user UUID.
--   4. Run in the dev project only. Do NOT commit your substituted UUID.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_demo_user_id uuid := NULL;
  v_missing_services text[];
BEGIN
  IF v_demo_user_id IS NULL THEN
    RAISE EXCEPTION 'DEV DEMO GUARD: Replace v_demo_user_id (currently NULL) with a real hosted DEV test Auth user UUID and confirm target services are seeded before running supabase/seed/dev_demo.sql. NEVER RUN IN PRODUCTION.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE user_id = v_demo_user_id
  ) THEN
    RAISE EXCEPTION 'DEV DEMO GUARD: user_profiles row not found for v_demo_user_id (%). Create the DEV test Auth user first so the signup trigger provisions user_profiles.', v_demo_user_id;
  END IF;

  SELECT array_agg(req.service_id ORDER BY req.service_id)
  INTO v_missing_services
  FROM (VALUES ('aadhaar'), ('income-cert'), ('scholarship')) AS req(service_id)
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.services s
    WHERE s.id = req.service_id
  );

  IF v_missing_services IS NOT NULL THEN
    RAISE EXCEPTION 'DEV DEMO GUARD: Required target services are not seeded in public.services: %. Seed verified catalog records before running dev_demo.sql.', array_to_string(v_missing_services, ', ');
  END IF;

  INSERT INTO public.applications (
    user_id,
    service_id,
    scheme_id,
    reference_no,
    stage,
    submitted_at,
    expected_date,
    last_update,
    next_action_i18n,
    notes
  )
  VALUES
    (
      v_demo_user_id,
      'income-cert',
      NULL,
      'DEMO-INC-2026-001',
      'verification',
      DATE '2026-12-10',
      DATE '2026-12-31',
      TIMESTAMPTZ '2026-12-18T00:00:00Z',
      jsonb_build_object(
        'en-IN', 'Revenue Inspector field check pending — keep phone reachable.',
        'kn-IN', 'ಕಂದಾಯ ನಿರೀಕ್ಷಕರ ಪರಿಶೀಲನೆ ಬಾಕಿ — ಫೋನ್ ಸಂಪರ್ಕದಲ್ಲಿಡಿ.',
        'hi-IN', 'राजस्व निरीक्षक जाँच लंबित — फ़ोन चालू रखें।'
      ),
      'DEV DEMO ONLY (prototype id: app-income-ramesh) — synthetic record, not a real application.'
    ),
    (
      v_demo_user_id,
      'scholarship',
      NULL,
      'DEMO-SSP-2026-002',
      'submitted',
      DATE '2026-12-14',
      DATE '2027-02-28',
      TIMESTAMPTZ '2026-12-14T00:00:00Z',
      jsonb_build_object(
        'en-IN', 'Submit printed acknowledgement to College Nodal Desk for e-Attestation.',
        'kn-IN', 'e-Attestation ಗಾಗಿ ಮುದ್ರಿತ ರಸೀದಿಯನ್ನು ಕಾಲೇಜು ನೋಡಲ್ ಡೆಸ್ಕ್‌ಗೆ ನೀಡಿ.',
        'hi-IN', 'e-Attestation के लिए प्रिंट की गई पावती कॉलेज नोडल डेस्क पर जमा करें।'
      ),
      'DEV DEMO ONLY (prototype id: app-ssp-priya) — synthetic record, not a real application.'
    ),
    (
      v_demo_user_id,
      'aadhaar',
      NULL,
      'DEMO-AAD-2026-003',
      'ready',
      DATE '2026-12-03',
      DATE '2026-12-19',
      TIMESTAMPTZ '2026-12-19T00:00:00Z',
      jsonb_build_object(
        'en-IN', 'Address update approved — download latest e-Aadhaar PDF.',
        'kn-IN', 'ವಿಳಾಸ ಅಪ್‌ಡೇಟ್ ಮಂಜೂರಾಗಿದೆ — ಹೊಸ ಇ-ಆಧಾರ್ PDF ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.',
        'hi-IN', 'पता अपडेट मंज़ूर — नया ई-आधार PDF डाउनलोड करें।'
      ),
      'DEV DEMO ONLY (prototype id: app-aadhaar-lakshmi) — synthetic record, not a real application.'
    )
  ON CONFLICT (user_id, service_id, reference_no) DO NOTHING;
END $$;

COMMIT;
