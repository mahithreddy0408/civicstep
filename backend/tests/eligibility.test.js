const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
    evaluateEligibility,
    MVP_SCHEMES,
    DISCLAIMER,
} = require("../eligibility");

function byId(result) {
    return Object.fromEntries(result.data.results.map((r) => [r.id, r]));
}

describe("backend/eligibility.js (MVP demo evaluator)", () => {
    it("evaluates valid student profile across income and residence", () => {
        const res = evaluateEligibility({ role: "student", income: "low_income", area: "rural" });
        assert.equal(res.ok, true);
        assert.equal(res.data.isDemoEstimate, true);
        assert.equal(res.data.disclaimer, DISCLAIMER);
        assert.equal(res.data.results.length, MVP_SCHEMES.length);

        const map = byId(res);
        assert.equal(map["sch-nsp"].status, "likely_match");
        assert.ok(map["sch-nsp"].requiredDocs.includes("Income Certificate"));
        assert.ok(map["sch-nsp"].missingInfo.length > 0);
        assert.equal(map["sch-pmjay"].status, "insufficient_info");
        assert.ok(map["sch-pmjay"].missingInfo.some((m) => /beneficiary entitlement/i.test(m)));
        assert.deepEqual(map["sch-pmjay"].requiredDocs, ["Aadhaar Card", "Ration Card / SECC Family ID"]);
        assert.equal(map["sch-pmjay"].applyUrl, "https://beneficiary.nha.gov.in");
        assert.equal(map["sch-pm-kisan"].status, "not_match");
        assert.equal(map["sch-ujjwala"].status, "not_match");
        assert.equal(map["sch-vayo"].status, "not_match");
    });

    it("evaluates farmer profile (rural vs urban)", () => {
        const rural = evaluateEligibility({ role: "farmer", income: "low_income", area: "rural" });
        const urban = evaluateEligibility({ role: "farmer", income: "low_income", area: "urban" });

        assert.equal(byId(rural)["sch-pm-kisan"].status, "likely_match");
        assert.equal(byId(urban)["sch-pm-kisan"].status, "not_match");
    });

    it("evaluates woman applicant across income and residence", () => {
        const ruralLow = evaluateEligibility({ role: "woman", income: "low_income", area: "rural" });
        const m1 = byId(ruralLow);
        assert.equal(m1["sch-ujjwala"].status, "likely_match");
        assert.equal(m1["sch-pmay"].status, "likely_match");
        assert.equal(m1["sch-pm-kisan"].status, "not_match");

        const urbanMid = evaluateEligibility({ role: "woman", income: "middle_income", area: "urban" });
        const m2 = byId(urbanMid);
        assert.equal(m2["sch-pmay"].status, "likely_match");
        assert.equal(m2["sch-ujjwala"].status, "not_match");
    });

    it("evaluates senior citizen profile across income ranges", () => {
        const low = evaluateEligibility({ role: "senior", income: "low_income", area: "urban" });
        const m1 = byId(low);
        assert.equal(m1["sch-pmjay"].status, "insufficient_info");
        assert.ok(m1["sch-pmjay"].reasons.some((r) => /official beneficiary entitlement/i.test(r)));
        assert.equal(m1["sch-vayo"].status, "likely_match");
        assert.equal(m1["sch-nsp"].status, "not_match");

        const mid = evaluateEligibility({ role: "senior", income: "middle_income", area: "urban" });
        assert.equal(byId(mid)["sch-pmjay"].status, "not_match");
        assert.equal(byId(mid)["sch-vayo"].status, "not_match");
    });

    it("does not reject non-senior applicants for PM-JAY based on profile alone", () => {
        for (const role of ["student", "farmer", "woman", "senior"]) {
            const res = evaluateEligibility({ role, income: "low_income", area: "rural" });
            const pmjay = byId(res)["sch-pmjay"];
            assert.equal(pmjay.status, "insufficient_info");
            assert.equal(pmjay.applyUrl, "https://beneficiary.nha.gov.in");
            assert.deepEqual(pmjay.requiredDocs, ["Aadhaar Card", "Ration Card / SECC Family ID"]);
            assert.ok(pmjay.missingInfo.some((m) => /beneficiary entitlement/i.test(m)));
            assert.ok(pmjay.reasons.every((r) => !/expects Senior citizen/i.test(r)));
        }
    });

    it("returns zero matching schemes for high-income urban farmer", () => {
        const res = evaluateEligibility({ role: "farmer", income: "other", area: "urban" });
        assert.equal(res.ok, true);
        assert.equal(res.data.summary.likelyMatch, 0);
        assert.equal(res.data.summary.insufficientInfo, 0);
        assert.equal(res.data.summary.notMatch, MVP_SCHEMES.length);
    });

    it("returns insufficient_info when required answers are missing", () => {
        const partial = evaluateEligibility({ role: "student" });
        assert.equal(partial.ok, true);
        assert.equal(byId(partial)["sch-nsp"].status, "insufficient_info");
        assert.ok(byId(partial)["sch-nsp"].missingInfo.some((m) => m.includes("income")));
        assert.equal(byId(partial)["sch-pm-kisan"].status, "not_match");

        const empty = evaluateEligibility({});
        assert.equal(empty.ok, true);
        assert.equal(empty.data.summary.likelyMatch, 0);
        assert.equal(empty.data.summary.insufficientInfo, MVP_SCHEMES.length);
    });

    it("rejects non-object bodies, unknown fields, and invalid enum values", () => {
        assert.equal(evaluateEligibility(null).ok, false);
        assert.equal(evaluateEligibility([]).ok, false);
        assert.equal(evaluateEligibility("student").ok, false);
        assert.equal(evaluateEligibility({ role: "student", extra: "bad" }).ok, false);
        assert.equal(evaluateEligibility({ role: "doctor", income: "low_income", area: "rural" }).ok, false);
        assert.equal(evaluateEligibility({ role: "student", income: 100000, area: "rural" }).ok, false);
        assert.equal(evaluateEligibility({ role: "student", income: "low_income", area: "suburb" }).ok, false);
    });

    it("never emits arbitrary percentage match scores", () => {
        const res = evaluateEligibility({ role: "student", income: "low_income", area: "rural" });
        for (const item of res.data.results) {
            assert.equal("matchScore" in item, false);
            assert.equal(item.isDemoEstimate, true);
            assert.ok(item.applyUrl.startsWith("https://"));
        }
    });
});
