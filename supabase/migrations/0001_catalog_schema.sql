-- =============================================================================
-- Migration 0001: Public Verified Catalog Schema (7 Tables)
-- =============================================================================
-- Design decisions (per .gsd/SPEC.md Sections 3 & 4):
--   1. All created_at / updated_at columns use timestamptz NOT NULL DEFAULT now().
--   2. eligibility_rules.id defaults to gen_random_uuid() (native in
--      PostgreSQL 13+; no pgcrypto extension required).
--   3. created_at / updated_at are intentionally omitted on eligibility_rules,
--      required_documents, and application_steps per .gsd/SPEC.md.
--   4. required_documents.id uses a globally unique namespaced PK convention
--      ('{service_id}-{doc_slug}' or '{scheme_id}-{doc_slug}') to prevent
--      cross-service ID collisions while keeping UNIQUE (service_id, id) for
--      composite FKs from public.user_doc_statuses.
--   5. eligibility_rules.rule_key is text NOT NULL without a rigid DB CHECK so
--      future approved rule keys do not require schema churn; Phase 1 seeding
--      and the Phase 2 eligibility evaluator enforce the approved MVP keys.
--   6. Publication flags (is_active, is_published) default to false as a final
--      safety net; records must pass verification and explicit approval before
--      publication.
--   7. service_offices.accepts_token MUST remain NULL when unavailable or
--      unverified (never default to false). Distance is computed client-side
--      from verified coordinates only; no distance column is stored.
--   8. RLS policies, grants/revokes, indexes, triggers, and views are defined
--      in migrations 0003 and 0004.
-- =============================================================================

BEGIN;

-- 1. Official government sources (provenance root)
CREATE TABLE public.official_sources (
  id text PRIMARY KEY,
  name_i18n jsonb NOT NULL,
  authority_level text CHECK (
    authority_level IS NULL OR authority_level IN ('central', 'state', 'local')
  ),
  state_code text,
  portal_url text NOT NULL CHECK (
    portal_url ~ '^https://' AND char_length(portal_url) <= 2048
  ),
  grievance_helpline text,
  grievance_url text CHECK (
    grievance_url IS NULL OR (
      grievance_url ~ '^https://' AND char_length(grievance_url) <= 2048
    )
  ),
  verified_by text NOT NULL,
  verified_at timestamptz NOT NULL,
  review_due_at timestamptz NOT NULL,
  freshness_status text NOT NULL CHECK (
    freshness_status IN ('fresh', 'review_soon', 'stale')
  ),
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (review_due_at >= verified_at)
);

-- 2. Citizen services catalog
CREATE TABLE public.services (
  id text PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  category text NOT NULL CHECK (
    category IN ('identity', 'certificates', 'travel', 'benefits', 'education')
  ),
  icon text,
  name_i18n jsonb NOT NULL,
  short_name_i18n jsonb,
  tagline_i18n jsonb,
  summary_i18n jsonb NOT NULL,
  plain_summary_i18n jsonb,
  eligibility_summary_i18n jsonb,
  plain_eligibility_i18n jsonb,
  difficulty_score smallint CHECK (
    difficulty_score IS NULL OR difficulty_score BETWEEN 1 AND 10
  ),
  estimated_minutes integer CHECK (
    estimated_minutes IS NULL OR estimated_minutes > 0
  ),
  online_available boolean,
  official_fee_i18n jsonb NOT NULL,
  bribe_warning_i18n jsonb NOT NULL,
  processing_time_i18n jsonb,
  life_situations text[],
  source_id text NOT NULL REFERENCES public.official_sources(id) ON DELETE RESTRICT,
  source_url text NOT NULL CHECK (
    source_url ~ '^https://' AND char_length(source_url) <= 2048
  ),
  last_verified_at timestamptz NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Verified service offices
-- accepts_token MUST remain NULL when unavailable/unverified (never default to false).
-- No distance column is stored; distance is computed locally from verified coordinates.
CREATE TABLE public.service_offices (
  service_id text NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  id text NOT NULL,
  name_i18n jsonb NOT NULL,
  area text NOT NULL,
  hours_i18n jsonb NULL,
  counter_i18n jsonb NULL,
  best_time_i18n jsonb NULL,
  maps_query text NULL,
  accepts_token boolean NULL,
  address_i18n jsonb NULL,
  latitude numeric(9,6) NULL CHECK (
    latitude IS NULL OR latitude BETWEEN -90 AND 90
  ),
  longitude numeric(9,6) NULL CHECK (
    longitude IS NULL OR longitude BETWEEN -180 AND 180
  ),
  source_id text NOT NULL REFERENCES public.official_sources(id) ON DELETE RESTRICT,
  source_url text NOT NULL CHECK (
    source_url ~ '^https://' AND char_length(source_url) <= 2048
  ),
  verified_by text NOT NULL,
  verified_at timestamptz NOT NULL,
  review_due_at timestamptz NOT NULL,
  freshness_status text NOT NULL CHECK (
    freshness_status IN ('fresh', 'review_soon', 'stale')
  ),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (service_id, id),
  CHECK ((latitude IS NULL) = (longitude IS NULL)),
  CHECK (review_due_at >= verified_at)
);

-- 4. Government schemes catalog
CREATE TABLE public.government_schemes (
  id text PRIMARY KEY,
  category text NOT NULL CHECK (
    category IN ('identity', 'certificates', 'travel', 'benefits', 'education')
  ),
  name_i18n jsonb NOT NULL,
  benefit_i18n jsonb NOT NULL,
  summary_i18n jsonb NOT NULL,
  plain_summary_i18n jsonb,
  tags_i18n jsonb NOT NULL DEFAULT '[]'::jsonb,
  linked_service_id text NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  source_id text NOT NULL REFERENCES public.official_sources(id) ON DELETE RESTRICT,
  source_url text NOT NULL CHECK (
    source_url ~ '^https://' AND char_length(source_url) <= 2048
  ),
  official_fee_i18n jsonb NOT NULL,
  last_verified_at timestamptz NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Scheme eligibility rules
CREATE TABLE public.eligibility_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id text NOT NULL REFERENCES public.government_schemes(id) ON DELETE CASCADE,
  rule_key text NOT NULL,
  operator text NOT NULL CHECK (
    operator IN ('eq', 'in', 'gte', 'lte', 'between', 'bool')
  ),
  value_json jsonb NOT NULL,
  description_i18n jsonb NOT NULL,
  plain_description_i18n jsonb,
  is_required boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  source_id text NULL REFERENCES public.official_sources(id) ON DELETE RESTRICT,
  source_url text NULL CHECK (
    source_url IS NULL OR (
      source_url ~ '^https://' AND char_length(source_url) <= 2048
    )
  ),
  UNIQUE (scheme_id, rule_key)
);

-- 6. Required documents (owned by exactly one service OR scheme via XOR)
CREATE TABLE public.required_documents (
  id text PRIMARY KEY,
  service_id text NULL REFERENCES public.services(id) ON DELETE CASCADE,
  scheme_id text NULL REFERENCES public.government_schemes(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  name_i18n jsonb NOT NULL,
  plain_name_i18n jsonb,
  description_i18n jsonb,
  where_to_get_i18n jsonb,
  fee_hint_i18n jsonb,
  category text NULL CHECK (
    category IS NULL OR category IN (
      'identity', 'address', 'income', 'age', 'photo', 'supporting'
    )
  ),
  required boolean NOT NULL DEFAULT true,
  original_needed boolean NOT NULL DEFAULT false,
  client_spec_json jsonb,
  CHECK ((service_id IS NOT NULL) <> (scheme_id IS NOT NULL)),
  UNIQUE (service_id, id)
);

-- 7. Service application steps
CREATE TABLE public.application_steps (
  id text PRIMARY KEY,
  service_id text NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  sort_order integer NOT NULL,
  title_i18n jsonb NOT NULL,
  detail_i18n jsonb NOT NULL,
  plain_detail_i18n jsonb,
  mode text NOT NULL CHECK (mode IN ('online', 'office', 'both')),
  estimated_time_i18n jsonb,
  portal_url text NULL CHECK (
    portal_url IS NULL OR (
      portal_url ~ '^https://' AND char_length(portal_url) <= 2048
    )
  ),
  tip_i18n jsonb,
  UNIQUE (service_id, sort_order),
  UNIQUE (service_id, id)
);

COMMIT;
