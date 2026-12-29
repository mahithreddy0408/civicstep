# CivicStep Catalog Seed Files

> **Current Status: DRAFT-ONLY (unverified, never inserted into Supabase).**
> Every catalog JSON file in this directory was extracted read-only from prototype data (`remotes/origin/frontend:prototype/src/data/{services,schemes}.ts`) with all publication flags `false`, all verification timestamps/reviewers `null`, and zero `verification` manifests. Running `node backend/scripts/seed.js --dry-run` validates structure, FKs, locales, and URLs with **zero** eligible database writes.

## File Inventory

| File | Records | Table / Purpose | Status |
| --- | ---: | --- | --- |
| `official_sources.json` | 13 | `official_sources` (unique authoritative portals) | Draft-only (`is_active: false`) |
| `services.json` | 9 | `services` (catalog services) | Draft-only (`is_published: false`) |
| `service_offices.json` | 20 | `service_offices` (office entries with nullable unverified fields) | Draft-only (`is_published: false`) |
| `government_schemes.json` | 10 | `government_schemes` (welfare schemes) | Draft-only (`is_published: false`) |
| `eligibility_rules.json` | 25 | `eligibility_rules` (10 `ageYears`, 5 `occupation`, 10 `incomeBracket`; zero `'all'`, zero `bool`) | Draft-only (follows parent scheme) |
| `required_documents.json` | 63 | `required_documents` (36 service-owned + 27 scheme-owned; globally unique namespaced IDs) | Draft-only (follows parent) |
| `application_steps.json` | 36 | `application_steps` (4 steps per service) | Draft-only (follows parent service) |
| `dev_demo.sql` | 3 | `applications` synthetic demo personas — **DEV ONLY, guarded with `RAISE EXCEPTION`, never run in production or by `seed.js`** | Isolated dev script |

All `*_i18n` fields use canonical BCP-47 locale keys (`en-IN`, `kn-IN`, `hi-IN`; `od-IN` for Odia, never `or-IN`).

## 6-Step Verification & Separate Publication Workflow

Follow `.gsd/SPEC.md` Section 5 (Phase 1) for every `official_sources`, `services`, `service_offices`, and `government_schemes` record:

1. **Keep drafts JSON-only.** Leave `is_active: false` / `is_published: false` with no `verification` manifest. `backend/scripts/seed.js` refuses to upsert draft-only rows.
2. **Verify record-by-record against authoritative sources.** Check authority, HTTPS portal/grievance URLs, eligibility criteria, fees, benefits, required documents, processing times, steps, and `en-IN`/`kn-IN`/`hi-IN` translations. For each service office, verify identity, service association, localized name, area/address, hours, counter, best-time guidance, maps query, token acceptance, and coordinates — leave unavailable fields `null` (never invent or default unknown `accepts_token` to `false`).
3. **Record genuine verification metadata & manifest.** Populate DB verification fields and attach a non-persisted `verification` manifest (stripped automatically before PostgREST upsert). Never use placeholders (`CivicStep Team`, `TODO`, `TBD`, `example`) or invented dates.
4. **Set `freshness_status` honestly after checking.** Use `fresh` only when checked against the authoritative source; otherwise `review_soon` or `stale` per cadence and evidence.
5. **Upsert verified-but-unpublished records first.** Keep `is_active: false` / `is_published: false` and `approvedForPublication: false`; run `node backend/scripts/seed.js --dry-run`, inspect output, then run live upsert (without `--allow-publish`).
6. **Publish in a separate explicit approval step.** After post-verification sign-off, set `approvedForPublication: true` with real `approvedBy` and `approvedAt` (`>= checkedAt`), flip `is_active` / `is_published` to `true`, confirm no dependency uses a `stale` source, dry-run again, then run with `--allow-publish`.

### Required `verification` Manifest Shape (Non-Persisted)

```json
{
  "verification": {
    "reviewer": "<actual reviewer name>",
    "checkedAt": "2026-12-24T12:00:00Z",
    "evidenceUrls": ["https://example-agency.gov.in/official-page"],
    "checklist": {
      "sourceVerified": true
    },
    "approvedForPublication": false,
    "approvedBy": null,
    "approvedAt": null
  }
}
```

Required `checklist` keys (all must be strictly `true`, enforced by `backend/scripts/seed-validator.js`):

- **`official_sources`:** `authorityVerified`, `portalUrlVerified`, `grievanceVerified`, `cadenceSet` (cross-checked against `verified_by`, `verified_at`, `review_due_at`, `freshness_status`).
- **`services`:** `sourceVerified`, `feesVerified`, `eligibilityVerified`, `documentsVerified`, `stepsVerified`, `processingTimeVerified`, `translationsVerified` (cross-checked against `last_verified_at`).
- **`service_offices`:** `identityVerified`, `serviceAssociationVerified`, `addressOrAreaVerified`, `hoursAndCounterChecked`, `tokenAcceptanceChecked`, `coordinatesChecked`, `translationsVerified` (cross-checked against `verified_by`, `verified_at`, `review_due_at`, `freshness_status`).
- **`government_schemes`:** `sourceVerified`, `benefitsVerified`, `feesVerified`, `eligibilityRulesVerified`, `documentsVerified`, `translationsVerified` (cross-checked against `last_verified_at`).

### Accepted Official URL Rule

Every `portal_url`, `grievance_url`, `source_url`, and `evidenceUrls[]` entry is parsed with `new URL()` and must:
- Use `https:` with no userinfo credentials, whitespace, control characters, or IP literals.
- Have a hostname equal to or a subdomain of `.gov.in` or `.nic.in` (lookalikes like `evilgov.in` or `gov.in.evil.com` are rejected).
- Any legitimate non-`.gov.in`/`.nic.in` official portal requires an explicit reviewed exact-hostname JSON array passed via `--allowlist <file>` (no wildcards or leading-dot suffixes).

Domain validation does **not** prove content accuracy.

### Commands

```powershell
# Offline validation (zero network calls, zero DB writes)
node backend/scripts/seed.js --dry-run

# Optional exact-hostname allowlist
node backend/scripts/seed.js --dry-run --allowlist path/to/allowlist.json

# Verified-unpublished upsert (requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
node backend/scripts/seed.js

# Post-verification publication upsert (only for records with approvedForPublication: true)
node backend/scripts/seed.js --allow-publish
```

## Prototype Anomalies Flagged for Human Review

- **Office ID vs. area/query mismatches (`service_offices.json`):**
  - `aadhaar-ask-mgroad` has area `"Jayanagar 4th Block"` and prototype maps query `"Aadhaar Seva Kendra Jayanagar Bengaluru"`.
  - `pan-protean-mg` has area `"Malleshwaram 8th Cross"`.
  - `cc-taluk-east` has area `"KG Road"` and prototype maps query `"Bengaluru North Taluk Office KG Road"`.
  - `ssp-college-nodal` is generically named `"Your College Scholarship Nodal Desk"` while its prototype maps query points to `"BMS College of Engineering Basavanagudi Bengaluru"`.
- **Dropped/nulled unverified office fields:** Prototype `distanceKm` values were dropped completely (distance must be computed locally from verified coordinates only). `accepts_token`, `hours_i18n`, `counter_i18n`, `best_time_i18n`, `maps_query`, `address_i18n`, `latitude`, and `longitude` are all set to `null` pending per-office authoritative verification (prototype hints remain only in `draftNotes`).
- **Omitted `'all'` occupation rules (`eligibility_rules.json`):** Prototype `occupations` arrays containing `"all"` on `gruha-lakshmi`, `gruha-jyothi`, `shakti-free-bus`, `yuva-nidhi`, and `arogya-karnataka` were omitted per `.gsd/SPEC.md` (no `'all'` enum, no `bool` operator). Human reviewers must confirm actual statutory occupation, gender, graduate, and residency eligibility rules.
- **Namespaced `required_documents.id` (`required_documents.json`):** Prototype collided on raw IDs `address-proof` (`aadhaar` / `income-cert`), `passport-photo` (`aadhaar` / `income-cert`), and `aadhaar` (`income-cert` / `scholarship`). All 36 service-owned IDs are namespaced `{service_id}-{doc_id}` and all 27 scheme-owned IDs are namespaced `{scheme_id}-{slug}`. Prototype `sampleExpiry` was dropped (browser-only DocScan metadata). Scheme-owned docs keep `category: null`, `required: true`, `original_needed: false` pending human review.
- **Freshness month hints requiring priority review:** `caste-cert` (`Sep 2026`, prototype hint `review_soon`), `scholarship` and `ssp-postmatric` (`Oct 2026`, `scholarship` hint `review_soon`), and `sandhya-suraksha` (`Nov 2026`) predate `Dec 2026` prototype entries.
- **Source & translation checks:** `uidai` prototype grievance URL points to `genericError?redirect=true`; `pan` references Protean/UTIITSL without official URLs; `official_sources.json` entries `sevasindhu-gs`, `pm-kisan`, `eshram`, `arogya-karnataka`, `pm-svanidhi` lack `kn-IN`/`hi-IN` names and grievance fields; `government_schemes.json` `official_fee_i18n` and `eligibility_rules.json` `description_i18n` contain `en-IN` draft text only and need reviewed translations.
