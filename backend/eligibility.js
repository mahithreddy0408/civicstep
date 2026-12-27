// ponytail: Pure demo evaluator reusing frontend/src/data/mockCivicData.ts IDs & docs.
// Swap MVP_SCHEMES for verified DB eligibility_rules once Phase 1 Gate 2-3 complete.

const VALID_ROLES = Object.freeze(["student", "farmer", "woman", "senior"]);
const VALID_INCOMES = Object.freeze(["low_income", "middle_income", "other"]);
const VALID_AREAS = Object.freeze(["rural", "urban"]);

const ALLOWED_FIELDS = new Set(["role", "income", "area"]);

const LABELS = Object.freeze({
    role: Object.freeze({
        student: "Student",
        farmer: "Farmer / Agricultural worker",
        woman: "Woman applicant",
        senior: "Senior citizen (60+)",
    }),
    income: Object.freeze({
        low_income: "Below ₹2.5 lakh",
        middle_income: "₹2.5 lakh – ₹6 lakh",
        other: "Above ₹6 lakh",
    }),
    area: Object.freeze({
        rural: "Rural / Gram Panchayat",
        urban: "Urban / Municipal area",
    }),
});

const FIELD_VALUES = Object.freeze({
    role: new Set(VALID_ROLES),
    income: new Set(VALID_INCOMES),
    area: new Set(VALID_AREAS),
});

const DISCLAIMER =
    "Demo estimate only based on unverified MVP data — not official government advice. Always verify actual eligibility, documents, and deadlines on the official portal.";

const MVP_SCHEMES = Object.freeze([
    {
        id: "sch-pm-kisan",
        title: "PM-KISAN Samman Nidhi",
        department: "Ministry of Agriculture",
        benefit: "₹6,000 / year in 3 installments",
        category: "Farmers",
        tags: {
            role: ["farmer"],
            income: ["low_income"],
            area: ["rural"],
        },
        requiredDocs: ["Aadhaar Card", "Land Record (Khata/Pahani)", "Bank Passbook"],
        applyUrl: "https://pmkisan.gov.in",
        uncollectedChecks: [
            "Landholding/ownership records are not collected by this quick check.",
            "Official exclusions and enrollment rules must be verified on pmkisan.gov.in.",
        ],
    },
    {
        id: "sch-nsp",
        title: "Post-Matric Scholarship Scheme",
        department: "Ministry of Social Justice & Education",
        benefit: "Tuition fee + monthly stipend",
        category: "Students",
        tags: {
            role: ["student"],
            income: ["low_income", "middle_income"],
            area: null,
        },
        requiredDocs: ["Income Certificate", "Caste Certificate", "Bonafide Certificate", "Marksheet"],
        applyUrl: "https://scholarships.gov.in",
        uncollectedChecks: [
            "Course/institution enrollment and category details are not collected.",
            "Current cycle criteria and deadlines must be verified on scholarships.gov.in.",
        ],
    },
    {
        id: "sch-ujjwala",
        title: "PM Ujjwala Yojana 2.0",
        department: "Ministry of Petroleum & Natural Gas",
        benefit: "Free LPG connection + first refill",
        category: "Women",
        tags: {
            role: ["woman"],
            income: ["low_income"],
            area: ["rural"],
        },
        requiredDocs: ["Aadhaar Card", "Ration Card", "Bank Account Details"],
        applyUrl: "https://www.pmuy.gov.in",
        uncollectedChecks: [
            "Existing household LPG connection status and KYC details are not collected.",
            "Official eligibility criteria must be verified on pmuy.gov.in.",
        ],
    },
    {
        id: "sch-pmjay",
        title: "Ayushman Bharat PM-JAY",
        department: "National Health Authority",
        benefit: "Up to ₹5,00,000 / year health cover",
        category: "Health",
        tags: {
            // ponytail: never filter PM-JAY by senior role alone; SECC/beneficiary entitlement isn't collected here.
            role: null,
            income: ["low_income"],
            area: ["rural", "urban"],
        },
        requiresOfficialEntitlementCheck: true,
        requiredDocs: ["Aadhaar Card", "Ration Card / SECC Family ID"],
        applyUrl: "https://beneficiary.nha.gov.in",
        uncollectedChecks: [
            "Official beneficiary entitlement (family/SECC records) must be checked — this quick form cannot establish PM-JAY eligibility.",
            "State coverage rules and current eligibility must be verified on beneficiary.nha.gov.in.",
        ],
    },
    {
        id: "sch-pmay",
        title: "Pradhan Mantri Awas Yojana",
        department: "Ministry of Housing & Urban Affairs",
        benefit: "Housing subsidy up to ₹2.5 lakh",
        category: "Housing",
        tags: {
            role: ["woman"],
            income: ["low_income", "middle_income"],
            area: ["urban", "rural"],
        },
        requiredDocs: ["Aadhaar Card", "Income Proof", "Bank Passbook", "Self-Declaration"],
        applyUrl: "https://pmaymis.gov.in",
        uncollectedChecks: [
            "Existing house ownership and urban/rural component rules are not collected.",
            "Official eligibility must be verified on pmaymis.gov.in.",
        ],
    },
    {
        id: "sch-vayo",
        title: "National Old Age Pension (IGNOAPS)",
        department: "Ministry of Rural Development",
        benefit: "Monthly pension (state top-up varies)",
        category: "Senior Citizens",
        tags: {
            role: ["senior"],
            income: ["low_income"],
            area: null,
        },
        requiredDocs: ["Aadhaar Card", "Age Proof", "BPL / Income Certificate", "Bank Passbook"],
        applyUrl: "https://nsap.nic.in",
        uncollectedChecks: [
            "Exact age, BPL status, and state top-up rules are not collected.",
            "Official eligibility must be verified on nsap.nic.in.",
        ],
    },
]);

const FIELD_TITLE = Object.freeze({
    role: "applicant profile",
    income: "annual household income",
    area: "residence area",
});

const STATUS_ORDER = Object.freeze({
    likely_match: 0,
    insufficient_info: 1,
    not_match: 2,
});

function validateAnswers(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        return { error: "Please provide a JSON object with role, income, and/or area." };
    }

    for (const key of Object.keys(input)) {
        if (!ALLOWED_FIELDS.has(key)) {
            return { error: `Unknown field: ${key}. Allowed fields: role, income, area.` };
        }
    }

    const answers = { role: null, income: null, area: null };
    for (const field of ALLOWED_FIELDS) {
        const raw = input[field];
        if (raw === undefined || raw === null) {
            continue;
        }
        if (typeof raw !== "string" || !FIELD_VALUES[field].has(raw)) {
            return {
                error: `Invalid value for ${field}. Allowed values: ${Array.from(FIELD_VALUES[field]).join(", ")}.`,
            };
        }
        answers[field] = raw;
    }

    return { answers };
}

function evaluateScheme(scheme, answers) {
    const reasons = [];
    const missingInfo = [];
    let hasMismatch = false;
    let hasMissingAnswer = false;

    for (const field of ["role", "income", "area"]) {
        const allowed = scheme.tags[field];
        if (!allowed) continue;

        const value = answers[field];
        if (value === null) {
            hasMissingAnswer = true;
            missingInfo.push(`Provide ${FIELD_TITLE[field]} to evaluate this demo rule.`);
            continue;
        }

        const label = LABELS[field][value];
        if (allowed.includes(value)) {
            reasons.push(`Matches demo ${FIELD_TITLE[field]} tag: ${label}.`);
        } else {
            hasMismatch = true;
            const expected = allowed.map((v) => LABELS[field][v]).join(" or ");
            reasons.push(`Does not match demo ${FIELD_TITLE[field]} tag (${label}; demo tag expects ${expected}).`);
        }
    }

    missingInfo.push(...scheme.uncollectedChecks);

    let status = "likely_match";
    if (hasMismatch) {
        status = "not_match";
    } else if (hasMissingAnswer || scheme.requiresOfficialEntitlementCheck) {
        status = "insufficient_info";
    }

    if (scheme.requiresOfficialEntitlementCheck) {
        reasons.push(
            "Applicant profile alone is not used to determine or reject eligibility; official beneficiary entitlement must be checked."
        );
    }

    return {
        id: scheme.id,
        title: scheme.title,
        department: scheme.department,
        benefit: scheme.benefit,
        category: scheme.category,
        status,
        reasons,
        requiredDocs: scheme.requiredDocs,
        missingInfo,
        applyUrl: scheme.applyUrl,
        isDemoEstimate: true,
    };
}

function evaluateEligibility(input) {
    const { answers, error } = validateAnswers(input);
    if (error) {
        return { ok: false, error };
    }

    const results = MVP_SCHEMES.map((scheme) => evaluateScheme(scheme, answers)).sort(
        (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
    );

    const summary = {
        likelyMatch: results.filter((r) => r.status === "likely_match").length,
        insufficientInfo: results.filter((r) => r.status === "insufficient_info").length,
        notMatch: results.filter((r) => r.status === "not_match").length,
        total: results.length,
    };

    return {
        ok: true,
        data: {
            isDemoEstimate: true,
            dataSource: "demo_mvp_unverified",
            disclaimer: DISCLAIMER,
            answers,
            summary,
            results,
        },
    };
}

module.exports = {
    VALID_ROLES,
    VALID_INCOMES,
    VALID_AREAS,
    DISCLAIMER,
    MVP_SCHEMES,
    validateAnswers,
    evaluateEligibility,
};
