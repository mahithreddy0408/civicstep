"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const {
    UPSERT_ORDER,
    CONFLICT_TARGETS,
    CHECKLIST_KEYS,
    parseAllowlist,
    validateOfficialUrl,
    validateLocalizedText,
    validateVerificationManifest,
    validateEligibilityRuleForPublication,
    validateSeedDataset,
} = require("../scripts/seed-validator.js");
const { runSeed } = require("../scripts/seed.js");

const SENTINEL_KEY = "test-service-role-sentinel-never-log";
const SEED_SCRIPT_PATH = path.resolve(__dirname, "..", "scripts", "seed.js");

function makeChecklist(table) {
    return Object.fromEntries(CHECKLIST_KEYS[table].map((key) => [key, true]));
}

function makeManifest(table, {
    reviewer = "Ananya Rao",
    checkedAt = "2026-12-20T10:00:00Z",
    evidenceUrls = ["https://nadakacheri.karnataka.gov.in/"],
    approvedForPublication = false,
    approvedBy = undefined,
    approvedAt = undefined,
    checklist = undefined,
} = {}) {
    const manifest = {
        reviewer,
        checkedAt,
        evidenceUrls,
        checklist: checklist || makeChecklist(table),
        approvedForPublication,
    };
    if (approvedBy !== undefined) manifest.approvedBy = approvedBy;
    if (approvedAt !== undefined) manifest.approvedAt = approvedAt;
    return manifest;
}

function makeDraftDataset() {
    return {
        official_sources: [
            {
                id: "nadakacheri",
                name_i18n: { "en-IN": "Nadakacheri", "kn-IN": "ನಾಡಕಚೇರಿ", "hi-IN": "नाडकेचरी", "od-IN": "ନାଡକଚେରୀ" },
                authority_level: "state",
                state_code: "KA",
                portal_url: "https://nadakacheri.karnataka.gov.in/",
                grievance_helpline: "080-44554455",
                grievance_url: "https://sakala.kar.nic.in/",
                verified_by: null,
                verified_at: null,
                review_due_at: null,
                freshness_status: null,
                is_active: false,
                draftNotes: "Pending official review",
            },
        ],
        services: [
            {
                id: "income-cert",
                slug: "income-cert",
                category: "certificates",
                icon: "file-text",
                name_i18n: { "en-IN": "Income Certificate" },
                short_name_i18n: null,
                tagline_i18n: null,
                summary_i18n: { "en-IN": "Draft summary for income certificate." },
                plain_summary_i18n: null,
                eligibility_summary_i18n: null,
                plain_eligibility_i18n: null,
                difficulty_score: 4,
                estimated_minutes: 20,
                online_available: true,
                official_fee_i18n: { "en-IN": "Pending verification" },
                bribe_warning_i18n: { "en-IN": "Pay only the official fee." },
                processing_time_i18n: null,
                life_situations: ["scholarship"],
                source_id: "nadakacheri",
                source_url: "https://nadakacheri.karnataka.gov.in/",
                last_verified_at: null,
                is_published: false,
                draftNotes: "Prototype draft only",
            },
        ],
        service_offices: [
            {
                service_id: "income-cert",
                id: "jayanagar-office",
                name_i18n: { "en-IN": "Taluk Office" },
                area: "Jayanagar",
                hours_i18n: null,
                counter_i18n: null,
                best_time_i18n: null,
                maps_query: null,
                accepts_token: null,
                address_i18n: null,
                latitude: null,
                longitude: null,
                source_id: "nadakacheri",
                source_url: "https://nadakacheri.karnataka.gov.in/",
                verified_by: null,
                verified_at: null,
                review_due_at: null,
                freshness_status: null,
                is_published: false,
            },
        ],
        government_schemes: [
            {
                id: "sandhya-suraksha",
                category: "benefits",
                name_i18n: { "en-IN": "Sandhya Suraksha" },
                benefit_i18n: { "en-IN": "Pending verification" },
                summary_i18n: { "en-IN": "Draft pension scheme." },
                plain_summary_i18n: null,
                tags_i18n: [{ "en-IN": "Senior citizens" }],
                linked_service_id: "income-cert",
                source_id: "nadakacheri",
                source_url: "https://nadakacheri.karnataka.gov.in/",
                official_fee_i18n: { "en-IN": "Pending verification" },
                last_verified_at: null,
                is_published: false,
            },
        ],
        eligibility_rules: [
            {
                scheme_id: "sandhya-suraksha",
                rule_key: "ageYears",
                operator: "between",
                value_json: [60, 100],
                description_i18n: { "en-IN": "Age between 60 and 100 years." },
                plain_description_i18n: null,
                is_required: true,
                sort_order: 1,
                source_id: "nadakacheri",
                source_url: "https://nadakacheri.karnataka.gov.in/",
            },
        ],
        required_documents: [
            {
                id: "income-cert-address-proof",
                service_id: "income-cert",
                scheme_id: null,
                sort_order: 1,
                name_i18n: { "en-IN": "Address Proof" },
                plain_name_i18n: null,
                description_i18n: null,
                where_to_get_i18n: null,
                fee_hint_i18n: null,
                category: "address",
                required: true,
                original_needed: false,
                client_spec_json: {
                    format: "PDF/JPEG",
                    maxSizeKB: 2048,
                    dimensions: null,
                    tip: { "en-IN": "Ensure text is readable." },
                    acceptedTypes: ["application/pdf", "image/jpeg"],
                    maxSizeLabel: "2 MB",
                },
            },
        ],
        application_steps: [
            {
                id: "income-cert-step-1",
                service_id: "income-cert",
                sort_order: 1,
                title_i18n: { "en-IN": "Submit online" },
                detail_i18n: { "en-IN": "Open the official portal and submit details." },
                plain_detail_i18n: null,
                mode: "online",
                estimated_time_i18n: null,
                portal_url: "https://nadakacheri.karnataka.gov.in/",
                tip_i18n: null,
            },
        ],
    };
}

function makeVerifiedDataset({ publish = false, freshness = "fresh" } = {}) {
    const checkedAt = "2026-12-20T10:00:00Z";
    const reviewDueAt = "2027-03-20T10:00:00Z";
    const approvedAt = "2026-12-21T09:00:00Z";
    const approval = publish
        ? { approvedForPublication: true, approvedBy: "Kalyan Kumar", approvedAt }
        : { approvedForPublication: false };

    const ds = makeDraftDataset();
    ds.official_sources[0] = {
        ...ds.official_sources[0],
        verified_by: "Ananya Rao",
        verified_at: checkedAt,
        review_due_at: reviewDueAt,
        freshness_status: freshness,
        is_active: publish,
        verification: makeManifest("official_sources", { checkedAt, ...approval }),
    };
    ds.services[0] = {
        ...ds.services[0],
        last_verified_at: checkedAt,
        is_published: publish,
        verification: makeManifest("services", { checkedAt, ...approval }),
    };
    ds.service_offices[0] = {
        ...ds.service_offices[0],
        verified_by: "Ananya Rao",
        verified_at: checkedAt,
        review_due_at: reviewDueAt,
        freshness_status: freshness,
        is_published: publish,
        verification: makeManifest("service_offices", { checkedAt, ...approval }),
    };
    ds.government_schemes[0] = {
        ...ds.government_schemes[0],
        last_verified_at: checkedAt,
        is_published: publish,
        verification: makeManifest("government_schemes", { checkedAt, ...approval }),
    };
    return ds;
}

async function withTempSeedDir(dataset, fn) {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "civicstep-seed-test-"));
    try {
        for (const table of UPSERT_ORDER) {
            await fs.writeFile(
                path.join(tmpDir, `${table}.json`),
                JSON.stringify(dataset[table], null, 2),
                "utf8"
            );
        }
        return await fn(tmpDir);
    } finally {
        await fs.rm(tmpDir, { recursive: true, force: true });
    }
}

describe("URL domain boundary and allowlist validation", () => {
    it("accepts .gov.in and .nic.in roots and subdomains over https", () => {
        for (const url of [
            "https://uidai.gov.in/",
            "https://myaadhaar.uidai.gov.in/path",
            "https://ahara.kar.nic.in/",
            "https://gov.in/",
            "https://nic.in/",
        ]) {
            const res = validateOfficialUrl(url);
            assert.equal(res.ok, true, `Expected valid URL: ${url}`);
        }
    });

    it("rejects http, lookalikes, userinfo credentials, and malformed URLs", () => {
        for (const url of [
            "http://uidai.gov.in/",
            "https://evilgov.in/",
            "https://mygov.in/",
            "https://uidai.gov.in.evil.com/",
            "https://user:pass@uidai.gov.in/",
            "https://@uidai.gov.in/",
            "not-a-url",
            "",
        ]) {
            const res = validateOfficialUrl(url);
            assert.equal(res.ok, false, `Expected rejected URL: ${url}`);
        }
    });

    it("supports exact-hostname allowlist only and rejects wildcard/suffix entries", () => {
        const allowlist = parseAllowlist(["portal.example.org"]);
        assert.equal(validateOfficialUrl("https://portal.example.org/", allowlist).ok, true);
        assert.equal(validateOfficialUrl("https://sub.portal.example.org/", allowlist).ok, false);

        assert.throws(() => parseAllowlist(["*.example.org"]));
        assert.throws(() => parseAllowlist([".example.org"]));
        assert.throws(() => parseAllowlist(["https://portal.example.org"]));
        assert.throws(() => parseAllowlist(["portal.example.org:443"]));
        assert.throws(() => parseAllowlist(["portal.example.org/path"]));
        assert.throws(() => parseAllowlist([" portal.example.org"]));
        assert.throws(() => parseAllowlist(["127.0.0.1"]));
        assert.throws(() => parseAllowlist([""]));
    });
});

describe("Draft exclusion, column allowlist, and locale rules", () => {
    it("skips draft-only records in dry-run and sends zero HTTP requests in live mode", async () => {
        const ds = makeDraftDataset();
        await withTempSeedDir(ds, async (seedDir) => {
            const dryRes = await runSeed({ seedDir, dryRun: true });
            assert.equal(dryRes.ok, true);
            assert.deepEqual(dryRes.errors, []);
            for (const table of UPSERT_ORDER) {
                assert.equal(dryRes.counts[table].draftOnly, 1, `Expected draftOnly=1 for ${table}`);
                assert.equal(dryRes.counts[table].readyUnpublished, 0);
                assert.equal(dryRes.counts[table].readyPublished, 0);
            }

            let fetchCalls = 0;
            const logs = [];
            const liveRes = await runSeed({
                seedDir,
                dryRun: false,
                env: {},
                fetchImpl: async () => {
                    fetchCalls += 1;
                    throw new Error("fetch should never be called for draft-only seed");
                },
                logger: { log: (msg) => logs.push(msg) },
            });
            assert.equal(liveRes.ok, true);
            assert.equal(fetchCalls, 0);
            assert.deepEqual(liveRes.upserted, {});
            assert.equal(logs.length, 1);
            assert.match(logs[0], /No verified records eligible for upsert/i);
        });
    });

    it("rejects missing or non-boolean publication flags", () => {
        const dsMissing = makeDraftDataset();
        delete dsMissing.official_sources[0].is_active;
        assert.equal(validateSeedDataset(dsMissing).ok, false);

        const dsString = makeDraftDataset();
        dsString.services[0].is_published = "false";
        assert.equal(validateSeedDataset(dsString).ok, false);
    });

    it("rejects unknown/forbidden columns such as distanceKm, distance_km, verifiedBy, lastUpdated", () => {
        for (const [table, key, val] of [
            ["service_offices", "distanceKm", 2.4],
            ["service_offices", "distance_km", 2.4],
            ["official_sources", "verifiedBy", "Alice"],
            ["services", "lastUpdated", "Dec 2026"],
            ["services", "surveyMentions", 5],
            ["required_documents", "sampleExpiry", "2028-01-01"],
        ]) {
            const ds = makeDraftDataset();
            ds[table][0][key] = val;
            const res = validateSeedDataset(ds);
            assert.equal(res.ok, false, `Expected ${table}.${key} to be rejected`);
            assert.ok(res.errors.some((e) => e.includes(key)), `Expected error mentioning ${key}`);
        }
    });

    it("rejects short locale keys and or-IN while accepting canonical BCP-47 including od-IN", () => {
        assert.deepEqual(
            validateLocalizedText({ "en-IN": "Hello", "kn-IN": "ನಮಸ್ಕಾರ", "hi-IN": "नमस्ते", "od-IN": "ନମସ୍କାର" }, "name_i18n", { required: true }),
            []
        );
        for (const bad of [
            { en: "Hello" },
            { "en-IN": "Hello", kn: "ನಮಸ್ಕಾರ" },
            { "en-IN": "Hello", hi: "नमस्ते" },
            { "en-IN": "Hello", "or-IN": "ନମସ୍କାର" },
        ]) {
            const errs = validateLocalizedText(bad, "name_i18n", { required: true });
            assert.ok(errs.length > 0, `Expected locale error for ${JSON.stringify(bad)}`);
        }
    });
});

describe("Verification manifest validation and stripping", () => {
    it("rejects placeholder reviewers, month strings, mismatches, missing checklist items, and bad evidence URLs", () => {
        const base = makeVerifiedDataset({ publish: false }).official_sources[0];

        const badReviewer = structuredClone(base);
        badReviewer.verified_by = "CivicStep Team (Kalyan)";
        badReviewer.verification.reviewer = "CivicStep Team (Kalyan)";
        assert.equal(validateVerificationManifest("official_sources", badReviewer).ok, false);

        const todoReviewer = structuredClone(base);
        todoReviewer.verified_by = "TODO";
        todoReviewer.verification.reviewer = "TODO";
        assert.equal(validateVerificationManifest("official_sources", todoReviewer).ok, false);

        const monthTs = structuredClone(base);
        monthTs.verified_at = "Dec 2026";
        monthTs.verification.checkedAt = "Dec 2026";
        assert.equal(validateVerificationManifest("official_sources", monthTs).ok, false);

        const invalidCalendar = structuredClone(base);
        invalidCalendar.verified_at = "2026-02-30T10:00:00Z";
        invalidCalendar.verification.checkedAt = "2026-02-30T10:00:00Z";
        assert.equal(validateVerificationManifest("official_sources", invalidCalendar).ok, false);

        const mismatchReviewer = structuredClone(base);
        mismatchReviewer.verified_by = "Someone Else";
        assert.equal(validateVerificationManifest("official_sources", mismatchReviewer).ok, false);

        const svcBase = makeVerifiedDataset({ publish: false }).services[0];
        const mismatchLastVerified = structuredClone(svcBase);
        mismatchLastVerified.last_verified_at = "2026-12-19T10:00:00Z";
        assert.equal(validateVerificationManifest("services", mismatchLastVerified).ok, false);

        const missingCheck = structuredClone(base);
        missingCheck.verification.checklist.portalUrlVerified = false;
        assert.equal(validateVerificationManifest("official_sources", missingCheck).ok, false);

        const emptyEvidence = structuredClone(base);
        emptyEvidence.verification.evidenceUrls = [];
        assert.equal(validateVerificationManifest("official_sources", emptyEvidence).ok, false);

        const nonGovEvidence = structuredClone(base);
        nonGovEvidence.verification.evidenceUrls = ["https://evilgov.in/doc"];
        assert.equal(validateVerificationManifest("official_sources", nonGovEvidence).ok, false);
    });

    it("accepts verified-but-unpublished records and strips verification and draftNotes without mutating input", () => {
        const ds = makeVerifiedDataset({ publish: false });
        const res = validateSeedDataset(ds);
        assert.equal(res.ok, true, res.errors.join("; "));
        assert.equal(res.counts.official_sources.readyUnpublished, 1);
        assert.equal(res.counts.services.readyUnpublished, 1);
        assert.equal(res.counts.service_offices.readyUnpublished, 1);
        assert.equal(res.counts.government_schemes.readyUnpublished, 1);

        for (const table of UPSERT_ORDER) {
            for (const row of res.upsertPayloads[table]) {
                assert.equal("verification" in row, false, `${table} payload leaked verification`);
                assert.equal("draftNotes" in row, false, `${table} payload leaked draftNotes`);
            }
        }
        assert.ok(ds.official_sources[0].verification, "Original dataset must not be mutated");
        assert.equal(ds.official_sources[0].draftNotes, "Pending official review");
    });
});

describe("Separate publication approval gate and freshness checks", () => {
    it("rejects publishing without --allow-publish", () => {
        const ds = makeVerifiedDataset({ publish: true });
        const res = validateSeedDataset(ds, { allowPublish: false });
        assert.equal(res.ok, false);
        assert.ok(res.errors.some((e) => e.includes("--allow-publish")));
    });

    it("rejects publishing when approvedForPublication is false or approver/timestamp invalid", () => {
        const dsNotApproved = makeVerifiedDataset({ publish: true });
        dsNotApproved.services[0].verification.approvedForPublication = false;
        assert.equal(validateSeedDataset(dsNotApproved, { allowPublish: true }).ok, false);

        const dsNoApprover = makeVerifiedDataset({ publish: true });
        delete dsNoApprover.services[0].verification.approvedBy;
        assert.equal(validateSeedDataset(dsNoApprover, { allowPublish: true }).ok, false);

        const dsEarlyApproval = makeVerifiedDataset({ publish: true });
        dsEarlyApproval.services[0].verification.approvedAt = "2026-12-19T00:00:00Z";
        assert.equal(validateSeedDataset(dsEarlyApproval, { allowPublish: true }).ok, false);
    });

    it("blocks publishing services, offices, and schemes when own, parent, linked, or rule source is inactive or stale", () => {
        // Stale source blocks service, office, and scheme
        const dsStale = makeVerifiedDataset({ publish: true, freshness: "stale" });
        const staleRes = validateSeedDataset(dsStale, { allowPublish: true });
        assert.equal(staleRes.ok, false);
        assert.ok(staleRes.errors.some((e) => e.includes("services[0]") && e.includes("stale")));
        assert.ok(staleRes.errors.some((e) => e.includes("service_offices[0]") && e.includes("stale")));
        assert.ok(staleRes.errors.some((e) => e.includes("government_schemes[0]") && e.includes("stale")));

        // Inactive source blocks service, office, and scheme
        const dsInactive = makeVerifiedDataset({ publish: true });
        dsInactive.official_sources[0].is_active = false;
        dsInactive.official_sources[0].verification.approvedForPublication = false;
        const inactiveRes = validateSeedDataset(dsInactive, { allowPublish: true });
        assert.equal(inactiveRes.ok, false);
        assert.ok(inactiveRes.errors.some((e) => e.includes("services[0]") && e.includes("inactive")));
        assert.ok(inactiveRes.errors.some((e) => e.includes("service_offices[0]") && e.includes("inactive")));
        assert.ok(inactiveRes.errors.some((e) => e.includes("government_schemes[0]") && e.includes("inactive")));

        // Stale linked service source blocks scheme
        const dsLinkedStale = makeVerifiedDataset({ publish: true });
        dsLinkedStale.official_sources.push({
            ...structuredClone(dsLinkedStale.official_sources[0]),
            id: "stale-svc-source",
            freshness_status: "stale",
        });
        dsLinkedStale.services[0].source_id = "stale-svc-source";
        const linkedRes = validateSeedDataset(dsLinkedStale, { allowPublish: true });
        assert.equal(linkedRes.ok, false);
        assert.ok(linkedRes.errors.some((e) => e.includes("government_schemes[0]") && e.includes("linked service source")));

        // Stale parent service source blocks office
        assert.ok(linkedRes.errors.some((e) => e.includes("service_offices[0]") && e.includes("parent service source")));

        // Stale rule source blocks scheme publication
        const dsRuleStale = makeVerifiedDataset({ publish: true });
        dsRuleStale.official_sources.push({
            ...structuredClone(dsRuleStale.official_sources[0]),
            id: "stale-rule-source",
            freshness_status: "stale",
        });
        dsRuleStale.eligibility_rules[0].source_id = "stale-rule-source";
        const ruleRes = validateSeedDataset(dsRuleStale, { allowPublish: true });
        assert.equal(ruleRes.ok, false);
        assert.ok(ruleRes.errors.some((e) => e.includes("eligibility_rules[0]") && e.includes("stale")));
    });

    it("allows publishing with review_soon source when approved and emits freshness warnings", () => {
        const ds = makeVerifiedDataset({ publish: true, freshness: "review_soon" });
        const res = validateSeedDataset(ds, { allowPublish: true });
        assert.equal(res.ok, true, res.errors.join("; "));
        assert.ok(res.warnings.length > 0);
        assert.ok(res.warnings.some((w) => w.includes("review_soon")));
    });
});

describe("Eligibility rules, offices, documents, and FK graph", () => {
    it("rejects bool operator, bad keys/enums, descending between, non-homogeneous in, and > 100 rules", () => {
        const activeSources = new Map([
            ["nadakacheri", { id: "nadakacheri", is_active: true, freshness_status: "fresh" }],
        ]);
        const baseRule = {
            scheme_id: "s1",
            rule_key: "ageYears",
            operator: "between",
            value_json: [18, 60],
            description_i18n: { "en-IN": "Eligible age range." },
            plain_description_i18n: null,
            is_required: true,
            sort_order: 1,
            source_id: "nadakacheri",
            source_url: null,
        };

        assert.equal(validateEligibilityRuleForPublication(baseRule, activeSources).ok, true);
        assert.equal(validateEligibilityRuleForPublication({ ...baseRule, operator: "bool", value_json: true }, activeSources).ok, false);
        assert.equal(validateEligibilityRuleForPublication({ ...baseRule, rule_key: "isFarmer" }, activeSources).ok, false);
        assert.equal(validateEligibilityRuleForPublication({ ...baseRule, rule_key: "occupation", operator: "in", value_json: ["astronaut"] }, activeSources).ok, false);
        assert.equal(validateEligibilityRuleForPublication({ ...baseRule, rule_key: "incomeBracket", operator: "eq", value_json: "over_10l" }, activeSources).ok, false);
        assert.equal(validateEligibilityRuleForPublication({ ...baseRule, operator: "between", value_json: [60, 18] }, activeSources).ok, false);
        assert.equal(validateEligibilityRuleForPublication({ ...baseRule, rule_key: "occupation", operator: "in", value_json: ["farmer", 123] }, activeSources).ok, false);
        assert.equal(validateEligibilityRuleForPublication({ ...baseRule, rule_key: "occupation", operator: "gte", value_json: 10 }, activeSources).ok, false);

        const dsTooMany = makeVerifiedDataset({ publish: true });
        dsTooMany.eligibility_rules = Array.from({ length: 101 }, (_, idx) => ({
            ...baseRule,
            scheme_id: "sandhya-suraksha",
            rule_key: idx === 0 ? "ageYears" : `extra_${idx}`,
            sort_order: idx,
        }));
        const res = validateSeedDataset(dsTooMany, { allowPublish: true });
        assert.equal(res.ok, false);
        assert.ok(res.errors.some((e) => e.includes("maximum of 100")));
    });

    it("rejects mismatched lat/lng pairs, out-of-range coordinates, and non-boolean accepts_token", () => {
        const dsOneCoord = makeDraftDataset();
        dsOneCoord.service_offices[0].latitude = 12.9716;
        assert.equal(validateSeedDataset(dsOneCoord).ok, false);

        const dsBadRange = makeDraftDataset();
        dsBadRange.service_offices[0].latitude = 91;
        dsBadRange.service_offices[0].longitude = 181;
        assert.equal(validateSeedDataset(dsBadRange).ok, false);

        const dsBadToken = makeDraftDataset();
        dsBadToken.service_offices[0].accepts_token = "yes";
        assert.equal(validateSeedDataset(dsBadToken).ok, false);
    });

    it("rejects duplicate required_documents.id across services and invalid XOR ownership", () => {
        const dsDup = makeDraftDataset();
        dsDup.services.push({
            ...structuredClone(dsDup.services[0]),
            id: "pan",
            slug: "pan",
        });
        dsDup.required_documents.push({
            ...structuredClone(dsDup.required_documents[0]),
            service_id: "pan",
        });
        const dupRes = validateSeedDataset(dsDup);
        assert.equal(dupRes.ok, false);
        assert.ok(dupRes.errors.some((e) => e.includes("duplicate required_documents.id")));

        const dsBoth = makeDraftDataset();
        dsBoth.required_documents[0].scheme_id = "sandhya-suraksha";
        assert.equal(validateSeedDataset(dsBoth).ok, false);

        const dsNeither = makeDraftDataset();
        dsNeither.required_documents[0].service_id = null;
        assert.equal(validateSeedDataset(dsNeither).ok, false);
    });

    it("rejects verified record referencing a draft-only parent", () => {
        const ds = makeVerifiedDataset({ publish: false });
        delete ds.official_sources[0].verification;
        ds.official_sources[0].verified_by = null;
        ds.official_sources[0].verified_at = null;
        ds.official_sources[0].review_due_at = null;
        ds.official_sources[0].freshness_status = null;

        const res = validateSeedDataset(ds);
        assert.equal(res.ok, false);
        assert.ok(res.errors.some((e) => e.includes("draft-only source")));
    });
});

describe("Dependency-ordered idempotent upsert, CLI, and secret hygiene", () => {
    it("upserts all 7 tables in exact UPSERT_ORDER twice with stripped payloads and sanitized HTTP 500 errors", async () => {
        const ds = makeVerifiedDataset({ publish: true });
        await withTempSeedDir(ds, async (seedDir) => {
            const requests = [];
            const fakeFetch = async (url, init) => {
                requests.push({ url, init, body: JSON.parse(init.body) });
                return { ok: true, status: 201, text: async () => "" };
            };
            const env = {
                SUPABASE_URL: "https://example-project.supabase.co/",
                SUPABASE_SERVICE_ROLE_KEY: SENTINEL_KEY,
            };

            const firstRun = await runSeed({ seedDir, allowPublish: true, env, fetchImpl: fakeFetch });
            const secondRun = await runSeed({ seedDir, allowPublish: true, env, fetchImpl: fakeFetch });

            assert.equal(firstRun.ok, true);
            assert.equal(secondRun.ok, true);
            assert.deepEqual(firstRun.upserted, secondRun.upserted);
            assert.equal(requests.length, UPSERT_ORDER.length * 2);

            for (let run = 0; run < 2; run += 1) {
                for (let idx = 0; idx < UPSERT_ORDER.length; idx += 1) {
                    const table = UPSERT_ORDER[idx];
                    const req = requests[run * UPSERT_ORDER.length + idx];
                    const expectedConflict = encodeURIComponent(CONFLICT_TARGETS[table]);
                    assert.equal(
                        req.url,
                        `https://example-project.supabase.co/rest/v1/${table}?on_conflict=${expectedConflict}`
                    );
                    assert.equal(req.init.method, "POST");
                    assert.equal(req.init.headers.Prefer, "resolution=merge-duplicates,return=minimal");
                    assert.equal(req.init.headers.apikey, SENTINEL_KEY);
                    assert.equal(req.init.headers.Authorization, `Bearer ${SENTINEL_KEY}`);
                    assert.equal(req.body.length, 1);
                    assert.equal("verification" in req.body[0], false);
                    assert.equal("draftNotes" in req.body[0], false);
                }
            }

            // Confirm HTTP 500 error never leaks the service-role sentinel key even if echoed in body
            await assert.rejects(
                () =>
                    runSeed({
                        seedDir,
                        allowPublish: true,
                        env,
                        fetchImpl: async () => ({
                            ok: false,
                            status: 500,
                            text: async () => `echoed secret ${SENTINEL_KEY}`,
                        }),
                    }),
                (err) => {
                    assert.match(err.message, /official_sources/);
                    assert.match(err.message, /500/);
                    assert.equal(err.message.includes(SENTINEL_KEY), false);
                    return true;
                }
            );
        });
    });

    it("sends sb_secret_ keys only in apikey (no Authorization header), preserves legacy JWT headers, and never leaks secrets", async () => {
        const ds = makeVerifiedDataset({ publish: true });
        const secretKey = "sb_secret_test_opaque_sentinel_value";
        const legacyJwt = "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.sig";

        await withTempSeedDir(ds, async (seedDir) => {
            // Modern sb_secret_ key: apikey only, NO Authorization header
            const secretReqs = [];
            const secretRes = await runSeed({
                seedDir,
                allowPublish: true,
                env: {
                    SUPABASE_URL: "https://example-project.supabase.co",
                    SUPABASE_SERVICE_ROLE_KEY: secretKey,
                },
                fetchImpl: async (url, init) => {
                    secretReqs.push({ url, init });
                    return { ok: true, status: 201, text: async () => "" };
                },
            });
            assert.equal(secretRes.ok, true);
            assert.equal(secretReqs.length, UPSERT_ORDER.length);
            for (const req of secretReqs) {
                assert.equal(req.init.headers.apikey, secretKey);
                assert.equal("Authorization" in req.init.headers, false);
            }

            // Legacy JWT service_role key: both apikey and Authorization: Bearer
            const legacyReqs = [];
            const legacyRes = await runSeed({
                seedDir,
                allowPublish: true,
                env: {
                    SUPABASE_URL: "https://example-project.supabase.co",
                    SUPABASE_SERVICE_ROLE_KEY: legacyJwt,
                },
                fetchImpl: async (url, init) => {
                    legacyReqs.push({ url, init });
                    return { ok: true, status: 201, text: async () => "" };
                },
            });
            assert.equal(legacyRes.ok, true);
            assert.equal(legacyReqs.length, UPSERT_ORDER.length);
            for (const req of legacyReqs) {
                assert.equal(req.init.headers.apikey, legacyJwt);
                assert.equal(req.init.headers.Authorization, `Bearer ${legacyJwt}`);
            }

            // Error messages never leak sb_secret_ value even if echoed in body
            await assert.rejects(
                () =>
                    runSeed({
                        seedDir,
                        allowPublish: true,
                        env: {
                            SUPABASE_URL: "https://example-project.supabase.co",
                            SUPABASE_SERVICE_ROLE_KEY: secretKey,
                        },
                        fetchImpl: async () => ({
                            ok: false,
                            status: 401,
                            text: async () => `invalid key ${secretKey}`,
                        }),
                    }),
                (err) => {
                    assert.match(err.message, /official_sources/);
                    assert.match(err.message, /401/);
                    assert.equal(err.message.includes(secretKey), false);
                    return true;
                }
            );

            // Dry-run remains offline and performs zero fetch calls
            let dryRunCalls = 0;
            const dryRes = await runSeed({
                seedDir,
                dryRun: true,
                allowPublish: true,
                env: {
                    SUPABASE_URL: "https://example-project.supabase.co",
                    SUPABASE_SERVICE_ROLE_KEY: secretKey,
                },
                fetchImpl: async () => {
                    dryRunCalls += 1;
                    throw new Error("fetch must not be called in dry-run");
                },
            });
            assert.equal(dryRes.ok, true);
            assert.equal(dryRes.dryRun, true);
            assert.equal(dryRunCalls, 0);
        });
    });

    it("runs --dry-run via CLI subprocess with exit code 0 and JSON output", async () => {
        const ds = makeDraftDataset();
        await withTempSeedDir(ds, async (seedDir) => {
            const proc = spawnSync(process.execPath, [SEED_SCRIPT_PATH, "--dry-run", "--seed-dir", seedDir], {
                encoding: "utf8",
            });
            assert.equal(proc.status, 0, proc.stderr || proc.stdout);
            const parsed = JSON.parse(proc.stdout);
            assert.equal(parsed.ok, true);
            assert.equal(parsed.dryRun, true);
            assert.equal(parsed.counts.official_sources.draftOnly, 1);
        });
    });
});
