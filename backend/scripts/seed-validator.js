"use strict";

const UPSERT_ORDER = Object.freeze([
    "official_sources",
    "services",
    "service_offices",
    "government_schemes",
    "eligibility_rules",
    "required_documents",
    "application_steps",
]);

const CONFLICT_TARGETS = Object.freeze({
    official_sources: "id",
    services: "id",
    service_offices: "service_id,id",
    government_schemes: "id",
    eligibility_rules: "scheme_id,rule_key",
    required_documents: "id",
    application_steps: "id",
});

const CANONICAL_LOCALES = Object.freeze([
    "en-IN",
    "hi-IN",
    "bn-IN",
    "gu-IN",
    "kn-IN",
    "ml-IN",
    "mr-IN",
    "od-IN",
    "pa-IN",
    "ta-IN",
    "te-IN",
]);

const CANONICAL_LOCALE_SET = new Set(CANONICAL_LOCALES);

const SERVICE_CATEGORIES = Object.freeze([
    "identity",
    "certificates",
    "travel",
    "benefits",
    "education",
]);

const DOCUMENT_CATEGORIES = Object.freeze([
    "identity",
    "address",
    "income",
    "age",
    "photo",
    "supporting",
]);

const STEP_MODES = Object.freeze(["online", "office", "both"]);
const FRESHNESS_STATUSES = Object.freeze(["fresh", "review_soon", "stale"]);
const AUTHORITY_LEVELS = Object.freeze(["central", "state", "local"]);
const ALL_RULE_OPERATORS = Object.freeze(["eq", "in", "gte", "lte", "between", "bool"]);

const MVP_RULE_KEYS = Object.freeze(["ageYears", "occupation", "incomeBracket"]);
const MVP_OCCUPATIONS = Object.freeze([
    "farmer",
    "student",
    "daily_wage",
    "self_employed",
    "senior",
    "homemaker",
]);
const MVP_INCOME_BRACKETS = Object.freeze(["below_1l", "1l_3l", "above_3l"]);

const MVP_OCCUPATION_SET = new Set(MVP_OCCUPATIONS);
const MVP_INCOME_BRACKET_SET = new Set(MVP_INCOME_BRACKETS);
const SERVICE_CATEGORY_SET = new Set(SERVICE_CATEGORIES);
const DOCUMENT_CATEGORY_SET = new Set(DOCUMENT_CATEGORIES);
const STEP_MODE_SET = new Set(STEP_MODES);
const FRESHNESS_STATUS_SET = new Set(FRESHNESS_STATUSES);
const AUTHORITY_LEVEL_SET = new Set(AUTHORITY_LEVELS);
const ALL_RULE_OPERATOR_SET = new Set(ALL_RULE_OPERATORS);
const MVP_RULE_KEY_SET = new Set(MVP_RULE_KEYS);

const NON_PERSISTED_KEYS = Object.freeze(["verification", "draftNotes"]);
const NON_PERSISTED_KEY_SET = new Set(NON_PERSISTED_KEYS);

const ALLOWED_COLUMNS = Object.freeze({
    official_sources: Object.freeze([
        "id",
        "name_i18n",
        "authority_level",
        "state_code",
        "portal_url",
        "grievance_helpline",
        "grievance_url",
        "verified_by",
        "verified_at",
        "review_due_at",
        "freshness_status",
        "is_active",
    ]),
    services: Object.freeze([
        "id",
        "slug",
        "category",
        "icon",
        "name_i18n",
        "short_name_i18n",
        "tagline_i18n",
        "summary_i18n",
        "plain_summary_i18n",
        "eligibility_summary_i18n",
        "plain_eligibility_i18n",
        "difficulty_score",
        "estimated_minutes",
        "online_available",
        "official_fee_i18n",
        "bribe_warning_i18n",
        "processing_time_i18n",
        "life_situations",
        "source_id",
        "source_url",
        "last_verified_at",
        "is_published",
    ]),
    service_offices: Object.freeze([
        "service_id",
        "id",
        "name_i18n",
        "area",
        "hours_i18n",
        "counter_i18n",
        "best_time_i18n",
        "maps_query",
        "accepts_token",
        "address_i18n",
        "latitude",
        "longitude",
        "source_id",
        "source_url",
        "verified_by",
        "verified_at",
        "review_due_at",
        "freshness_status",
        "is_published",
    ]),
    government_schemes: Object.freeze([
        "id",
        "category",
        "name_i18n",
        "benefit_i18n",
        "summary_i18n",
        "plain_summary_i18n",
        "tags_i18n",
        "linked_service_id",
        "source_id",
        "source_url",
        "official_fee_i18n",
        "last_verified_at",
        "is_published",
    ]),
    eligibility_rules: Object.freeze([
        "scheme_id",
        "rule_key",
        "operator",
        "value_json",
        "description_i18n",
        "plain_description_i18n",
        "is_required",
        "sort_order",
        "source_id",
        "source_url",
    ]),
    required_documents: Object.freeze([
        "id",
        "service_id",
        "scheme_id",
        "sort_order",
        "name_i18n",
        "plain_name_i18n",
        "description_i18n",
        "where_to_get_i18n",
        "fee_hint_i18n",
        "category",
        "required",
        "original_needed",
        "client_spec_json",
    ]),
    application_steps: Object.freeze([
        "id",
        "service_id",
        "sort_order",
        "title_i18n",
        "detail_i18n",
        "plain_detail_i18n",
        "mode",
        "estimated_time_i18n",
        "portal_url",
        "tip_i18n",
    ]),
});

const ALLOWED_COLUMN_SETS = Object.freeze(
    Object.fromEntries(
        UPSERT_ORDER.map((table) => [table, new Set(ALLOWED_COLUMNS[table])])
    )
);

const FLAG_FIELD_BY_TABLE = Object.freeze({
    official_sources: "is_active",
    services: "is_published",
    service_offices: "is_published",
    government_schemes: "is_published",
});

const CHECKLIST_KEYS = Object.freeze({
    official_sources: Object.freeze([
        "authorityVerified",
        "portalUrlVerified",
        "grievanceVerified",
        "cadenceSet",
    ]),
    services: Object.freeze([
        "sourceVerified",
        "feesVerified",
        "eligibilityVerified",
        "documentsVerified",
        "stepsVerified",
        "processingTimeVerified",
        "translationsVerified",
    ]),
    service_offices: Object.freeze([
        "identityVerified",
        "serviceAssociationVerified",
        "addressOrAreaVerified",
        "hoursAndCounterChecked",
        "tokenAcceptanceChecked",
        "coordinatesChecked",
        "translationsVerified",
    ]),
    government_schemes: Object.freeze([
        "sourceVerified",
        "benefitsVerified",
        "feesVerified",
        "eligibilityRulesVerified",
        "documentsVerified",
        "translationsVerified",
    ]),
});

const CLIENT_SPEC_KEYS = new Set([
    "format",
    "maxSizeKB",
    "dimensions",
    "tip",
    "acceptedTypes",
    "maxSizeLabel",
]);

const ID_RE = /^[a-z0-9][a-z0-9_-]*$/;
const HOST_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const ISO_TIMESTAMP_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(Z|([+-])(\d{2}):(\d{2}))$/;
const PLACEHOLDER_REVIEWER_RE = /CivicStep\s*Team|\bTODO\b|\bTBD\b|placeholder|example/i;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

const INT32_MIN = -2147483648;
const INT32_MAX = 2147483647;
const MAX_URL_LENGTH = 2048;
const MAX_RULES_PER_SCHEME = 100;

function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isInt32(value) {
    return typeof value === "number" && Number.isInteger(value) && value >= INT32_MIN && value <= INT32_MAX;
}

function isValidId(value) {
    return typeof value === "string" && value.length >= 1 && value.length <= 100 && ID_RE.test(value);
}

function isValidIsoTimestamp(value) {
    if (typeof value !== "string") return false;
    const match = ISO_TIMESTAMP_RE.exec(value);
    if (!match) return false;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6]);

    if (month < 1 || month > 12) return false;
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) return false;

    const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (day < 1 || day > maxDay) return false;

    if (match[7] !== "Z") {
        const offsetHour = Number(match[9]);
        const offsetMinute = Number(match[10]);
        if (offsetHour < 0 || offsetHour > 23 || offsetMinute < 0 || offsetMinute > 59) return false;
    }

    return Number.isFinite(Date.parse(value));
}

function isPlaceholderReviewer(value) {
    return typeof value !== "string" || value.trim().length < 2 || PLACEHOLDER_REVIEWER_RE.test(value);
}

function normalizeExactHostname(rawHost) {
    if (typeof rawHost !== "string") {
        throw new Error("Allowlist entry must be a string.");
    }
    if (rawHost.length === 0) {
        throw new Error("Allowlist entry must not be empty.");
    }
    if (/\s/.test(rawHost) || CONTROL_CHAR_RE.test(rawHost)) {
        throw new Error(`Allowlist entry must not contain whitespace or control characters: "${rawHost}".`);
    }
    if (rawHost.includes("*")) {
        throw new Error(`Wildcard allowlist entries are forbidden: "${rawHost}".`);
    }
    if (rawHost.startsWith(".")) {
        throw new Error(`Leading-dot suffix allowlist entries are forbidden: "${rawHost}".`);
    }
    if (rawHost.includes("://") || /[/?#@:\\[\]%]/.test(rawHost)) {
        throw new Error(`Allowlist entry must be an exact hostname without scheme, port, or path: "${rawHost}".`);
    }

    const normalized = rawHost.toLowerCase().endsWith(".")
        ? rawHost.toLowerCase().slice(0, -1)
        : rawHost.toLowerCase();

    if (normalized.length === 0 || normalized.length > 253) {
        throw new Error(`Invalid allowlist hostname length: "${rawHost}".`);
    }
    if (normalized.endsWith(".") || normalized.includes("..")) {
        throw new Error(`Invalid allowlist hostname syntax: "${rawHost}".`);
    }

    const labels = normalized.split(".");
    if (labels.length < 2) {
        throw new Error(`Allowlist hostname must include a domain suffix: "${rawHost}".`);
    }
    for (const label of labels) {
        if (!HOST_LABEL_RE.test(label)) {
            throw new Error(`Invalid label in allowlist hostname: "${rawHost}".`);
        }
    }
    const tld = labels[labels.length - 1];
    if (/^\d+$/.test(tld)) {
        throw new Error(`IP literals are not permitted in allowlist: "${rawHost}".`);
    }

    return normalized;
}

function parseAllowlist(entries = []) {
    if (!Array.isArray(entries)) {
        throw new TypeError("Allowlist must be an array of exact hostname strings.");
    }
    const set = new Set();
    for (const entry of entries) {
        set.add(normalizeExactHostname(entry));
    }
    return set;
}

function resolveAllowlistSet(allowlist) {
    if (allowlist === undefined) return new Set();
    if (allowlist instanceof Set) {
        return parseAllowlist(Array.from(allowlist));
    }
    return parseAllowlist(allowlist);
}

function validateOfficialUrl(rawUrl, allowlistSet = new Set()) {
    if (typeof rawUrl !== "string") {
        return { ok: false, error: "URL must be a string." };
    }
    if (rawUrl.length === 0 || rawUrl.length > MAX_URL_LENGTH) {
        return { ok: false, error: `URL length must be 1..${MAX_URL_LENGTH} characters.` };
    }
    if (rawUrl !== rawUrl.trim() || /\s/.test(rawUrl) || CONTROL_CHAR_RE.test(rawUrl)) {
        return { ok: false, error: "URL must not contain leading/trailing whitespace or control characters." };
    }

    let resolvedSet;
    try {
        resolvedSet = allowlistSet instanceof Set ? allowlistSet : resolveAllowlistSet(allowlistSet);
    } catch (err) {
        return { ok: false, error: err.message };
    }

    const schemeSep = rawUrl.indexOf("://");
    if (schemeSep !== -1) {
        const afterScheme = rawUrl.slice(schemeSep + 3);
        const authEnd = afterScheme.search(/[/?#]/);
        const authority = authEnd === -1 ? afterScheme : afterScheme.slice(0, authEnd);
        if (authority.includes("@")) {
            return { ok: false, error: "URL must not include userinfo credentials." };
        }
    }

    let parsed;
    try {
        parsed = new URL(rawUrl);
    } catch {
        return { ok: false, error: "Malformed URL." };
    }

    if (parsed.protocol !== "https:") {
        return { ok: false, error: "URL must use https: protocol." };
    }
    if (parsed.username !== "" || parsed.password !== "") {
        return { ok: false, error: "URL must not include userinfo credentials." };
    }
    if (!parsed.hostname) {
        return { ok: false, error: "URL must include a hostname." };
    }
    if (parsed.hostname.startsWith("[")) {
        return { ok: false, error: "IP literal hostnames are not permitted." };
    }

    const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    if (!host || host.startsWith(".") || host.includes("..")) {
        return { ok: false, error: "URL hostname is invalid." };
    }

    const isOfficialGovHost =
        host === "gov.in" ||
        host.endsWith(".gov.in") ||
        host === "nic.in" ||
        host.endsWith(".nic.in");

    if (!isOfficialGovHost && !resolvedSet.has(host)) {
        return {
            ok: false,
            error: `Hostname "${host}" is not a .gov.in/.nic.in domain or exact allowlisted host.`,
        };
    }

    return { ok: true, hostname: host, url: parsed.toString() };
}

function validateLocalizedText(value, fieldName, { required = false, maxLen = 3000 } = {}) {
    const errors = [];
    if (value === undefined || value === null) {
        if (required) {
            errors.push(`${fieldName} is required and must be a localized text object.`);
        }
        return errors;
    }

    if (!isPlainObject(value)) {
        errors.push(`${fieldName} must be a plain object keyed by canonical BCP-47 locales.`);
        return errors;
    }

    const keys = Object.keys(value);
    for (const key of keys) {
        if (key === "or-IN") {
            errors.push(`${fieldName} uses forbidden browser-fallback key "or-IN"; use "od-IN".`);
        } else if (!CANONICAL_LOCALE_SET.has(key)) {
            errors.push(`${fieldName} has invalid locale key "${key}"; use canonical BCP-47 keys.`);
        }
    }

    if (!Object.prototype.hasOwnProperty.call(value, "en-IN")) {
        errors.push(`${fieldName} must include required "en-IN" text.`);
    }

    for (const key of keys) {
        if (!CANONICAL_LOCALE_SET.has(key)) continue;
        const text = value[key];
        if (typeof text !== "string") {
            errors.push(`${fieldName}.${key} must be a string.`);
        } else if (text.trim().length === 0 || text.length > maxLen) {
            errors.push(`${fieldName}.${key} must be a non-empty string of at most ${maxLen} characters.`);
        }
    }

    return errors;
}

function validateClientSpec(value, prefix) {
    const errors = [];
    if (value === undefined || value === null) return errors;
    if (!isPlainObject(value)) {
        errors.push(`${prefix}.client_spec_json must be a plain object or null.`);
        return errors;
    }
    for (const key of Object.keys(value)) {
        if (!CLIENT_SPEC_KEYS.has(key)) {
            errors.push(`${prefix}.client_spec_json has unknown key "${key}".`);
        }
    }
    if (typeof value.format !== "string" || value.format.trim().length === 0 || value.format.length > 100) {
        errors.push(`${prefix}.client_spec_json.format must be a string of 1..100 characters.`);
    }
    if (typeof value.maxSizeKB !== "number" || !Number.isFinite(value.maxSizeKB) || value.maxSizeKB <= 0) {
        errors.push(`${prefix}.client_spec_json.maxSizeKB must be a finite number > 0.`);
    }
    if (
        value.dimensions !== undefined &&
        value.dimensions !== null &&
        (typeof value.dimensions !== "string" || value.dimensions.trim().length === 0 || value.dimensions.length > 100)
    ) {
        errors.push(`${prefix}.client_spec_json.dimensions must be null or a string of 1..100 characters.`);
    }
    errors.push(
        ...validateLocalizedText(value.tip, `${prefix}.client_spec_json.tip`, {
            required: true,
            maxLen: 1000,
        })
    );
    if (!Array.isArray(value.acceptedTypes) || value.acceptedTypes.length > 20) {
        errors.push(`${prefix}.client_spec_json.acceptedTypes must be an array of at most 20 strings.`);
    } else {
        value.acceptedTypes.forEach((entry, idx) => {
            if (typeof entry !== "string" || entry.trim().length === 0 || entry.length > 100) {
                errors.push(`${prefix}.client_spec_json.acceptedTypes[${idx}] must be a string of 1..100 characters.`);
            }
        });
    }
    if (
        typeof value.maxSizeLabel !== "string" ||
        value.maxSizeLabel.trim().length === 0 ||
        value.maxSizeLabel.length > 100
    ) {
        errors.push(`${prefix}.client_spec_json.maxSizeLabel must be a string of 1..100 characters.`);
    }
    return errors;
}

function getSourceRecord(sourcesById, sourceId) {
    if (!sourcesById || typeof sourceId !== "string") return null;
    if (sourcesById instanceof Map) return sourcesById.get(sourceId) || null;
    return Object.prototype.hasOwnProperty.call(sourcesById, sourceId) ? sourcesById[sourceId] : null;
}

function validateVerificationManifest(table, record, allowlistSet = new Set()) {
    const errors = [];
    const requiredChecklist = CHECKLIST_KEYS[table];
    if (!requiredChecklist) {
        return { ok: false, errors: [`Table "${table}" does not support verification manifests.`] };
    }
    if (!isPlainObject(record)) {
        return { ok: false, errors: ["Record must be a plain object."] };
    }

    const verification = record.verification;
    if (!isPlainObject(verification)) {
        return { ok: false, errors: ["verification manifest must be a plain object."] };
    }

    if (typeof verification.reviewer !== "string" || verification.reviewer.trim().length === 0) {
        errors.push("verification.reviewer is required and must be a non-empty string.");
    } else if (isPlaceholderReviewer(verification.reviewer)) {
        errors.push("verification.reviewer must identify an actual reviewer, not a placeholder.");
    } else if (verification.reviewer !== verification.reviewer.trim()) {
        errors.push("verification.reviewer must not have leading or trailing whitespace.");
    }

    if (!isValidIsoTimestamp(verification.checkedAt)) {
        errors.push("verification.checkedAt must be a strict ISO 8601 timestamp with timezone.");
    }

    if (!Array.isArray(verification.evidenceUrls) || verification.evidenceUrls.length === 0) {
        errors.push("verification.evidenceUrls must be a non-empty array of official HTTPS URLs.");
    } else {
        verification.evidenceUrls.forEach((evidenceUrl, idx) => {
            const check = validateOfficialUrl(evidenceUrl, allowlistSet);
            if (!check.ok) {
                errors.push(`verification.evidenceUrls[${idx}]: ${check.error}`);
            }
        });
    }

    if (!isPlainObject(verification.checklist)) {
        errors.push("verification.checklist must be a plain object.");
    } else {
        for (const key of requiredChecklist) {
            if (verification.checklist[key] !== true) {
                errors.push(`verification.checklist.${key} must be strictly true.`);
            }
        }
    }

    if (typeof verification.approvedForPublication !== "boolean") {
        errors.push("verification.approvedForPublication must be a boolean.");
    } else if (verification.approvedForPublication === true) {
        if (typeof verification.approvedBy !== "string" || isPlaceholderReviewer(verification.approvedBy)) {
            errors.push("verification.approvedBy must identify an actual approver when approvedForPublication is true.");
        }
        if (!isValidIsoTimestamp(verification.approvedAt)) {
            errors.push("verification.approvedAt must be a strict ISO 8601 timestamp when approvedForPublication is true.");
        } else if (
            isValidIsoTimestamp(verification.checkedAt) &&
            Date.parse(verification.approvedAt) < Date.parse(verification.checkedAt)
        ) {
            errors.push("verification.approvedAt must be >= verification.checkedAt.");
        }
    } else {
        if (
            verification.approvedBy !== undefined &&
            verification.approvedBy !== null &&
            isPlaceholderReviewer(verification.approvedBy)
        ) {
            errors.push("verification.approvedBy must not be a placeholder when provided.");
        }
        if (
            verification.approvedAt !== undefined &&
            verification.approvedAt !== null &&
            !isValidIsoTimestamp(verification.approvedAt)
        ) {
            errors.push("verification.approvedAt must be a strict ISO 8601 timestamp when provided.");
        }
    }

    if (table === "official_sources" || table === "service_offices") {
        if (typeof record.verified_by !== "string" || record.verified_by !== verification.reviewer) {
            errors.push("verified_by must exactly match verification.reviewer.");
        }
        if (!isValidIsoTimestamp(record.verified_at)) {
            errors.push("verified_at must be a strict ISO 8601 timestamp with timezone.");
        } else if (
            isValidIsoTimestamp(verification.checkedAt) &&
            Date.parse(record.verified_at) !== Date.parse(verification.checkedAt)
        ) {
            errors.push("verified_at must match verification.checkedAt.");
        }
        if (!isValidIsoTimestamp(record.review_due_at)) {
            errors.push("review_due_at must be a strict ISO 8601 timestamp with timezone.");
        } else if (
            isValidIsoTimestamp(record.verified_at) &&
            Date.parse(record.review_due_at) < Date.parse(record.verified_at)
        ) {
            errors.push("review_due_at must be >= verified_at.");
        }
        if (!FRESHNESS_STATUS_SET.has(record.freshness_status)) {
            errors.push(`freshness_status must be one of ${FRESHNESS_STATUSES.join(", ")}.`);
        }
    } else {
        if (!isValidIsoTimestamp(record.last_verified_at)) {
            errors.push("last_verified_at must be a strict ISO 8601 timestamp with timezone.");
        } else if (
            isValidIsoTimestamp(verification.checkedAt) &&
            Date.parse(record.last_verified_at) !== Date.parse(verification.checkedAt)
        ) {
            errors.push("last_verified_at must match verification.checkedAt.");
        }
    }

    return { ok: errors.length === 0, errors };
}

function isValidValueForKey(ruleKey, value) {
    if (ruleKey === "ageYears") {
        return typeof value === "number" && Number.isFinite(value);
    }
    if (ruleKey === "occupation") {
        return typeof value === "string" && MVP_OCCUPATION_SET.has(value);
    }
    if (ruleKey === "incomeBracket") {
        return typeof value === "string" && MVP_INCOME_BRACKET_SET.has(value);
    }
    return false;
}

function validateEligibilityRuleForPublication(rule, sourcesById = new Map(), allowlistSet = new Set()) {
    const errors = [];
    const warnings = [];

    if (!isPlainObject(rule)) {
        return { ok: false, errors: ["Eligibility rule must be a plain object."], warnings };
    }

    const { rule_key: ruleKey, operator, value_json: value } = rule;

    if (!MVP_RULE_KEY_SET.has(ruleKey)) {
        errors.push(`Unsupported rule_key "${String(ruleKey)}"; MVP supports ${MVP_RULE_KEYS.join(", ")}.`);
    }

    if (operator === "bool") {
        errors.push('Operator "bool" is not allowed for publication because the MVP contract has no boolean answer input.');
    } else if (!ALL_RULE_OPERATOR_SET.has(operator)) {
        errors.push(`Unsupported operator "${String(operator)}".`);
    } else if (MVP_RULE_KEY_SET.has(ruleKey)) {
        if (operator === "eq") {
            if (!isValidValueForKey(ruleKey, value)) {
                errors.push(`Operator "eq" value for "${ruleKey}" has invalid type or enum value.`);
            }
        } else if (operator === "in") {
            if (!Array.isArray(value) || value.length < 1 || value.length > 50) {
                errors.push('Operator "in" requires a non-empty array of 1..50 primitive values.');
            } else {
                const firstType = typeof value[0];
                if (firstType !== "string" && firstType !== "number") {
                    errors.push('Operator "in" array elements must be homogeneous non-null string or number primitives.');
                }
                for (let idx = 0; idx < value.length; idx += 1) {
                    const item = value[idx];
                    if (item === null || typeof item !== firstType || !isValidValueForKey(ruleKey, item)) {
                        errors.push(`Operator "in" value at index ${idx} is invalid or not homogeneous for "${ruleKey}".`);
                    }
                }
            }
        } else if (operator === "gte" || operator === "lte") {
            if (ruleKey !== "ageYears") {
                errors.push(`Operator "${operator}" is only valid for numeric rule_key "ageYears".`);
            } else if (typeof value !== "number" || !Number.isFinite(value)) {
                errors.push(`Operator "${operator}" requires a finite JSON number.`);
            }
        } else if (operator === "between") {
            if (ruleKey !== "ageYears") {
                errors.push('Operator "between" is only valid for numeric rule_key "ageYears".');
            } else if (
                !Array.isArray(value) ||
                value.length !== 2 ||
                typeof value[0] !== "number" ||
                !Number.isFinite(value[0]) ||
                typeof value[1] !== "number" ||
                !Number.isFinite(value[1])
            ) {
                errors.push('Operator "between" requires an array of exactly two finite numbers [min, max].');
            } else if (value[0] > value[1]) {
                errors.push('Operator "between" requires minimum <= maximum.');
            }
        }
    }

    if (typeof rule.is_required !== "boolean") {
        errors.push("is_required must be a non-null boolean.");
    }

    errors.push(
        ...validateLocalizedText(rule.description_i18n, "description_i18n", {
            required: true,
            maxLen: 1000,
        })
    );
    errors.push(
        ...validateLocalizedText(rule.plain_description_i18n, "plain_description_i18n", {
            required: false,
            maxLen: 1000,
        })
    );

    if (rule.sort_order !== undefined && rule.sort_order !== null && !isInt32(rule.sort_order)) {
        errors.push("sort_order must be a valid int32 integer.");
    }

    if (rule.source_url !== undefined && rule.source_url !== null) {
        const urlCheck = validateOfficialUrl(rule.source_url, allowlistSet);
        if (!urlCheck.ok) {
            errors.push(`source_url: ${urlCheck.error}`);
        }
    }

    if (rule.source_id !== undefined && rule.source_id !== null) {
        const source = getSourceRecord(sourcesById, rule.source_id);
        if (!source) {
            errors.push(`source_id "${String(rule.source_id)}" does not reference an existing official_sources record.`);
        } else if (source.is_active !== true) {
            errors.push(`source_id "${rule.source_id}" must reference an active official_sources record before publication.`);
        } else if (source.freshness_status === "stale") {
            errors.push(`source_id "${rule.source_id}" is stale; rule's scheme cannot be published.`);
        } else if (source.freshness_status === "review_soon") {
            warnings.push(`eligibility_rules "${rule.scheme_id}.${rule.rule_key}" references review_soon source "${rule.source_id}".`);
        } else if (source.freshness_status !== "fresh") {
            errors.push(`source_id "${rule.source_id}" must have freshness_status "fresh" or "review_soon".`);
        }
    }

    return { ok: errors.length === 0, errors, warnings };
}

function stripRecord(table, record) {
    const allowed = ALLOWED_COLUMNS[table];
    const clean = {};
    for (const key of allowed) {
        if (Object.prototype.hasOwnProperty.call(record, key)) {
            clean[key] = structuredClone(record[key]);
        }
    }
    return clean;
}

function checkAllowedKeys(table, record, prefix, errors) {
    const allowedSet = ALLOWED_COLUMN_SETS[table];
    for (const key of Object.keys(record)) {
        if (!allowedSet.has(key) && !NON_PERSISTED_KEY_SET.has(key)) {
            errors.push(`${prefix}: unknown or forbidden column "${key}".`);
        }
    }
}

function validateOptionalString(value, fieldName, maxLen, errors) {
    if (value === undefined || value === null) return;
    if (typeof value !== "string" || value.trim().length === 0 || value.length > maxLen) {
        errors.push(`${fieldName} must be null or a non-empty string of at most ${maxLen} characters.`);
    }
}

function validateRequiredString(value, fieldName, maxLen, errors) {
    if (typeof value !== "string" || value.trim().length === 0 || value.length > maxLen) {
        errors.push(`${fieldName} must be a non-empty string of at most ${maxLen} characters.`);
    }
}

function validateSeedDataset(dataset, { allowPublish = false, allowlist = [] } = {}) {
    const errors = [];
    const warnings = [];

    const counts = Object.fromEntries(
        UPSERT_ORDER.map((table) => [
            table,
            { draftOnly: 0, readyUnpublished: 0, readyPublished: 0 },
        ])
    );
    const upsertPayloads = Object.fromEntries(UPSERT_ORDER.map((table) => [table, []]));

    let allowlistSet = new Set();
    try {
        allowlistSet = resolveAllowlistSet(allowlist);
    } catch (err) {
        errors.push(`allowlist: ${err.message}`);
        return { ok: false, errors, warnings, counts, upsertPayloads };
    }

    if (!isPlainObject(dataset)) {
        errors.push("Seed dataset must be a plain object keyed by catalog table names.");
        return { ok: false, errors, warnings, counts, upsertPayloads };
    }

    for (const table of UPSERT_ORDER) {
        if (!Array.isArray(dataset[table])) {
            errors.push(`dataset.${table} must be an array.`);
        }
    }
    if (errors.length > 0) {
        return { ok: false, errors, warnings, counts, upsertPayloads };
    }

    const sourcesById = new Map();
    const servicesById = new Map();
    const serviceSlugs = new Set();
    const officesByKey = new Map();
    const schemesById = new Map();
    const docIds = new Set();
    const stepIds = new Set();
    const stepOrderByService = new Map();
    const ruleKeysByScheme = new Map();
    const rulesByScheme = new Map();

    const recordState = {
        official_sources: new Map(),
        services: new Map(),
        service_offices: new Map(),
        government_schemes: new Map(),
    };

    function classifyFlaggedRecord(table, record, key, prefix) {
        const flagField = FLAG_FIELD_BY_TABLE[table];
        const flagVal = record[flagField];
        if (typeof flagVal !== "boolean") {
            errors.push(`${prefix}: explicit boolean "${flagField}" is required.`);
            return "invalid";
        }

        const hasVerification = record.verification !== undefined && record.verification !== null;

        if (flagVal === false && !hasVerification) {
            if (table === "official_sources" || table === "service_offices") {
                if (record.verified_at !== undefined && record.verified_at !== null && !isValidIsoTimestamp(record.verified_at)) {
                    errors.push(`${prefix}: verified_at must be null or a strict ISO 8601 timestamp.`);
                }
                if (record.review_due_at !== undefined && record.review_due_at !== null && !isValidIsoTimestamp(record.review_due_at)) {
                    errors.push(`${prefix}: review_due_at must be null or a strict ISO 8601 timestamp.`);
                }
                if (
                    record.freshness_status !== undefined &&
                    record.freshness_status !== null &&
                    !FRESHNESS_STATUS_SET.has(record.freshness_status)
                ) {
                    errors.push(`${prefix}: freshness_status must be null or one of ${FRESHNESS_STATUSES.join(", ")}.`);
                }
            } else if (
                record.last_verified_at !== undefined &&
                record.last_verified_at !== null &&
                !isValidIsoTimestamp(record.last_verified_at)
            ) {
                errors.push(`${prefix}: last_verified_at must be null or a strict ISO 8601 timestamp.`);
            }
            recordState[table].set(key, "draftOnly");
            counts[table].draftOnly += 1;
            return "draftOnly";
        }

        const manifestResult = validateVerificationManifest(table, record, allowlistSet);
        for (const err of manifestResult.errors) {
            errors.push(`${prefix}: ${err}`);
        }

        if (flagVal === false) {
            recordState[table].set(key, "readyUnpublished");
            counts[table].readyUnpublished += 1;
            return "readyUnpublished";
        }

        if (!allowPublish) {
            errors.push(`${prefix}: "${flagField}: true" requires explicit --allow-publish approval.`);
        }
        if (hasVerification && isPlainObject(record.verification) && record.verification.approvedForPublication !== true) {
            errors.push(`${prefix}: "${flagField}: true" requires verification.approvedForPublication === true.`);
        }

        if (table === "official_sources") {
            if (record.freshness_status === "review_soon") {
                warnings.push(`${prefix}: official source "${record.id}" is active with freshness_status "review_soon".`);
            } else if (record.freshness_status === "stale") {
                warnings.push(`${prefix}: official source "${record.id}" is active with freshness_status "stale"; dependent content cannot be published.`);
            }
        }

        recordState[table].set(key, "readyPublished");
        counts[table].readyPublished += 1;
        return "readyPublished";
    }

    // 1. official_sources
    dataset.official_sources.forEach((record, idx) => {
        const prefix = `official_sources[${idx}]`;
        if (!isPlainObject(record)) {
            errors.push(`${prefix}: must be a plain object.`);
            return;
        }
        checkAllowedKeys("official_sources", record, prefix, errors);

        if (!isValidId(record.id)) {
            errors.push(`${prefix}: id must match ^[a-z0-9][a-z0-9_-]*$ (1..100 chars).`);
        } else if (sourcesById.has(record.id)) {
            errors.push(`${prefix}: duplicate official_sources.id "${record.id}".`);
        } else {
            sourcesById.set(record.id, record);
        }

        errors.push(...validateLocalizedText(record.name_i18n, `${prefix}.name_i18n`, { required: true, maxLen: 200 }));
        if (
            record.authority_level !== undefined &&
            record.authority_level !== null &&
            !AUTHORITY_LEVEL_SET.has(record.authority_level)
        ) {
            errors.push(`${prefix}: authority_level must be one of ${AUTHORITY_LEVELS.join(", ")}.`);
        }
        validateOptionalString(record.state_code, `${prefix}.state_code`, 10, errors);

        const portalCheck = validateOfficialUrl(record.portal_url, allowlistSet);
        if (!portalCheck.ok) {
            errors.push(`${prefix}.portal_url: ${portalCheck.error}`);
        }
        validateOptionalString(record.grievance_helpline, `${prefix}.grievance_helpline`, 100, errors);
        if (record.grievance_url !== undefined && record.grievance_url !== null) {
            const grievanceCheck = validateOfficialUrl(record.grievance_url, allowlistSet);
            if (!grievanceCheck.ok) {
                errors.push(`${prefix}.grievance_url: ${grievanceCheck.error}`);
            }
        }

        const state = classifyFlaggedRecord("official_sources", record, record.id, prefix);
        if (state === "readyUnpublished" || state === "readyPublished") {
            upsertPayloads.official_sources.push(stripRecord("official_sources", record));
        }
    });

    // 2. services
    dataset.services.forEach((record, idx) => {
        const prefix = `services[${idx}]`;
        if (!isPlainObject(record)) {
            errors.push(`${prefix}: must be a plain object.`);
            return;
        }
        checkAllowedKeys("services", record, prefix, errors);

        if (!isValidId(record.id)) {
            errors.push(`${prefix}: id must match ^[a-z0-9][a-z0-9_-]*$ (1..100 chars).`);
        } else if (servicesById.has(record.id)) {
            errors.push(`${prefix}: duplicate services.id "${record.id}".`);
        } else {
            servicesById.set(record.id, record);
        }

        if (!isValidId(record.slug)) {
            errors.push(`${prefix}: slug must match ^[a-z0-9][a-z0-9_-]*$ (1..100 chars).`);
        } else if (serviceSlugs.has(record.slug)) {
            errors.push(`${prefix}: duplicate services.slug "${record.slug}".`);
        } else {
            serviceSlugs.add(record.slug);
        }

        if (!SERVICE_CATEGORY_SET.has(record.category)) {
            errors.push(`${prefix}: category must be one of ${SERVICE_CATEGORIES.join(", ")}.`);
        }
        validateOptionalString(record.icon, `${prefix}.icon`, 100, errors);

        errors.push(...validateLocalizedText(record.name_i18n, `${prefix}.name_i18n`, { required: true, maxLen: 200 }));
        errors.push(...validateLocalizedText(record.short_name_i18n, `${prefix}.short_name_i18n`, { maxLen: 100 }));
        errors.push(...validateLocalizedText(record.tagline_i18n, `${prefix}.tagline_i18n`, { maxLen: 300 }));
        errors.push(...validateLocalizedText(record.summary_i18n, `${prefix}.summary_i18n`, { required: true, maxLen: 2000 }));
        errors.push(...validateLocalizedText(record.plain_summary_i18n, `${prefix}.plain_summary_i18n`, { maxLen: 2000 }));
        errors.push(...validateLocalizedText(record.eligibility_summary_i18n, `${prefix}.eligibility_summary_i18n`, { maxLen: 2000 }));
        errors.push(...validateLocalizedText(record.plain_eligibility_i18n, `${prefix}.plain_eligibility_i18n`, { maxLen: 2000 }));
        errors.push(...validateLocalizedText(record.official_fee_i18n, `${prefix}.official_fee_i18n`, { required: true, maxLen: 500 }));
        errors.push(...validateLocalizedText(record.bribe_warning_i18n, `${prefix}.bribe_warning_i18n`, { required: true, maxLen: 1000 }));
        errors.push(...validateLocalizedText(record.processing_time_i18n, `${prefix}.processing_time_i18n`, { maxLen: 500 }));

        if (record.difficulty_score !== undefined && record.difficulty_score !== null) {
            if (!Number.isInteger(record.difficulty_score) || record.difficulty_score < 1 || record.difficulty_score > 10) {
                errors.push(`${prefix}: difficulty_score must be null or an integer between 1 and 10.`);
            }
        }
        if (record.estimated_minutes !== undefined && record.estimated_minutes !== null) {
            if (!isInt32(record.estimated_minutes) || record.estimated_minutes <= 0) {
                errors.push(`${prefix}: estimated_minutes must be null or a positive int32 integer.`);
            }
        }
        if (
            record.online_available !== undefined &&
            record.online_available !== null &&
            typeof record.online_available !== "boolean"
        ) {
            errors.push(`${prefix}: online_available must be null or a boolean.`);
        }
        if (record.life_situations !== undefined && record.life_situations !== null) {
            if (!Array.isArray(record.life_situations) || record.life_situations.length > 50) {
                errors.push(`${prefix}: life_situations must be null or an array of at most 50 strings.`);
            } else {
                record.life_situations.forEach((item, sIdx) => {
                    if (typeof item !== "string" || item.trim().length === 0 || item.length > 100) {
                        errors.push(`${prefix}.life_situations[${sIdx}] must be a non-empty string of at most 100 characters.`);
                    }
                });
            }
        }

        const sourceCheck = validateOfficialUrl(record.source_url, allowlistSet);
        if (!sourceCheck.ok) {
            errors.push(`${prefix}.source_url: ${sourceCheck.error}`);
        }

        const source = sourcesById.get(record.source_id);
        if (!source) {
            errors.push(`${prefix}: source_id "${String(record.source_id)}" does not exist in official_sources.`);
        }

        const state = classifyFlaggedRecord("services", record, record.id, prefix);
        if (state === "readyUnpublished" || state === "readyPublished") {
            const sourceState = recordState.official_sources.get(record.source_id);
            if (source && sourceState === "draftOnly") {
                errors.push(`${prefix}: verified/published service cannot reference draft-only source "${record.source_id}".`);
            }
            if (state === "readyPublished" && source) {
                if (source.is_active !== true) {
                    errors.push(`${prefix}: cannot publish service when source "${record.source_id}" is inactive.`);
                } else if (source.freshness_status === "stale") {
                    errors.push(`${prefix}: cannot publish service when source "${record.source_id}" is stale.`);
                } else if (source.freshness_status === "review_soon") {
                    warnings.push(`${prefix}: published service "${record.id}" depends on review_soon source "${record.source_id}".`);
                }
            }
            upsertPayloads.services.push(stripRecord("services", record));
        }
    });

    // 3. service_offices
    dataset.service_offices.forEach((record, idx) => {
        const prefix = `service_offices[${idx}]`;
        if (!isPlainObject(record)) {
            errors.push(`${prefix}: must be a plain object.`);
            return;
        }
        checkAllowedKeys("service_offices", record, prefix, errors);

        if (!isValidId(record.service_id)) {
            errors.push(`${prefix}: service_id must match ^[a-z0-9][a-z0-9_-]*$ (1..100 chars).`);
        }
        if (!isValidId(record.id)) {
            errors.push(`${prefix}: id must match ^[a-z0-9][a-z0-9_-]*$ (1..100 chars).`);
        }
        const officeKey = `${String(record.service_id)}::${String(record.id)}`;
        if (officesByKey.has(officeKey)) {
            errors.push(`${prefix}: duplicate service_offices key (${record.service_id}, ${record.id}).`);
        } else {
            officesByKey.set(officeKey, record);
        }

        errors.push(...validateLocalizedText(record.name_i18n, `${prefix}.name_i18n`, { required: true, maxLen: 200 }));
        validateRequiredString(record.area, `${prefix}.area`, 200, errors);
        errors.push(...validateLocalizedText(record.hours_i18n, `${prefix}.hours_i18n`, { maxLen: 500 }));
        errors.push(...validateLocalizedText(record.counter_i18n, `${prefix}.counter_i18n`, { maxLen: 300 }));
        errors.push(...validateLocalizedText(record.best_time_i18n, `${prefix}.best_time_i18n`, { maxLen: 500 }));
        errors.push(...validateLocalizedText(record.address_i18n, `${prefix}.address_i18n`, { maxLen: 500 }));
        validateOptionalString(record.maps_query, `${prefix}.maps_query`, 500, errors);

        if (
            record.accepts_token !== undefined &&
            record.accepts_token !== null &&
            typeof record.accepts_token !== "boolean"
        ) {
            errors.push(`${prefix}: accepts_token must be true, false, or null.`);
        }

        const latIsNull = record.latitude === undefined || record.latitude === null;
        const lngIsNull = record.longitude === undefined || record.longitude === null;
        if (latIsNull !== lngIsNull) {
            errors.push(`${prefix}: latitude and longitude must both be null or both be finite numbers.`);
        } else if (!latIsNull) {
            if (typeof record.latitude !== "number" || !Number.isFinite(record.latitude) || record.latitude < -90 || record.latitude > 90) {
                errors.push(`${prefix}: latitude must be a finite number between -90 and 90.`);
            }
            if (typeof record.longitude !== "number" || !Number.isFinite(record.longitude) || record.longitude < -180 || record.longitude > 180) {
                errors.push(`${prefix}: longitude must be a finite number between -180 and 180.`);
            }
        }

        const urlCheck = validateOfficialUrl(record.source_url, allowlistSet);
        if (!urlCheck.ok) {
            errors.push(`${prefix}.source_url: ${urlCheck.error}`);
        }

        const parentService = servicesById.get(record.service_id);
        if (!parentService) {
            errors.push(`${prefix}: service_id "${String(record.service_id)}" does not exist in services.`);
        }
        const ownSource = sourcesById.get(record.source_id);
        if (!ownSource) {
            errors.push(`${prefix}: source_id "${String(record.source_id)}" does not exist in official_sources.`);
        }

        const state = classifyFlaggedRecord("service_offices", record, officeKey, prefix);
        if (state === "readyUnpublished" || state === "readyPublished") {
            const parentState = recordState.services.get(record.service_id);
            const ownSourceState = recordState.official_sources.get(record.source_id);
            if (parentService && parentState === "draftOnly") {
                errors.push(`${prefix}: verified/published office cannot reference draft-only service "${record.service_id}".`);
            }
            if (ownSource && ownSourceState === "draftOnly") {
                errors.push(`${prefix}: verified/published office cannot reference draft-only source "${record.source_id}".`);
            }
            if (state === "readyPublished") {
                if (ownSource) {
                    if (ownSource.is_active !== true) {
                        errors.push(`${prefix}: cannot publish office when its source "${record.source_id}" is inactive.`);
                    } else if (ownSource.freshness_status === "stale") {
                        errors.push(`${prefix}: cannot publish office when its source "${record.source_id}" is stale.`);
                    } else if (ownSource.freshness_status === "review_soon") {
                        warnings.push(`${prefix}: published office "${record.id}" depends on review_soon source "${record.source_id}".`);
                    }
                }
                if (record.freshness_status === "stale") {
                    errors.push(`${prefix}: cannot publish office with freshness_status "stale".`);
                } else if (record.freshness_status === "review_soon") {
                    warnings.push(`${prefix}: published office "${record.id}" has freshness_status "review_soon".`);
                }
                if (parentService) {
                    if (parentService.is_published !== true) {
                        errors.push(`${prefix}: cannot publish office when parent service "${record.service_id}" is not published.`);
                    }
                    const parentSource = sourcesById.get(parentService.source_id);
                    if (parentSource) {
                        if (parentSource.is_active !== true) {
                            errors.push(`${prefix}: cannot publish office when parent service source "${parentService.source_id}" is inactive.`);
                        } else if (parentSource.freshness_status === "stale") {
                            errors.push(`${prefix}: cannot publish office when parent service source "${parentService.source_id}" is stale.`);
                        } else if (parentSource.freshness_status === "review_soon") {
                            warnings.push(`${prefix}: published office "${record.id}" parent service depends on review_soon source "${parentService.source_id}".`);
                        }
                    }
                }
            }
            upsertPayloads.service_offices.push(stripRecord("service_offices", record));
        }
    });

    // 4. government_schemes
    dataset.government_schemes.forEach((record, idx) => {
        const prefix = `government_schemes[${idx}]`;
        if (!isPlainObject(record)) {
            errors.push(`${prefix}: must be a plain object.`);
            return;
        }
        checkAllowedKeys("government_schemes", record, prefix, errors);

        if (!isValidId(record.id)) {
            errors.push(`${prefix}: id must match ^[a-z0-9][a-z0-9_-]*$ (1..100 chars).`);
        } else if (schemesById.has(record.id)) {
            errors.push(`${prefix}: duplicate government_schemes.id "${record.id}".`);
        } else {
            schemesById.set(record.id, record);
        }

        if (!SERVICE_CATEGORY_SET.has(record.category)) {
            errors.push(`${prefix}: category must be one of ${SERVICE_CATEGORIES.join(", ")}.`);
        }

        errors.push(...validateLocalizedText(record.name_i18n, `${prefix}.name_i18n`, { required: true, maxLen: 200 }));
        errors.push(...validateLocalizedText(record.benefit_i18n, `${prefix}.benefit_i18n`, { required: true, maxLen: 2000 }));
        errors.push(...validateLocalizedText(record.summary_i18n, `${prefix}.summary_i18n`, { required: true, maxLen: 2000 }));
        errors.push(...validateLocalizedText(record.plain_summary_i18n, `${prefix}.plain_summary_i18n`, { maxLen: 2000 }));
        errors.push(...validateLocalizedText(record.official_fee_i18n, `${prefix}.official_fee_i18n`, { required: true, maxLen: 500 }));

        if (record.tags_i18n !== undefined && record.tags_i18n !== null) {
            if (!Array.isArray(record.tags_i18n) || record.tags_i18n.length > 50) {
                errors.push(`${prefix}: tags_i18n must be an array of at most 50 localized text objects.`);
            } else {
                record.tags_i18n.forEach((tag, tIdx) => {
                    errors.push(
                        ...validateLocalizedText(tag, `${prefix}.tags_i18n[${tIdx}]`, {
                            required: true,
                            maxLen: 200,
                        })
                    );
                });
            }
        }

        const urlCheck = validateOfficialUrl(record.source_url, allowlistSet);
        if (!urlCheck.ok) {
            errors.push(`${prefix}.source_url: ${urlCheck.error}`);
        }

        const source = sourcesById.get(record.source_id);
        if (!source) {
            errors.push(`${prefix}: source_id "${String(record.source_id)}" does not exist in official_sources.`);
        }

        const linkedService = record.linked_service_id !== undefined && record.linked_service_id !== null
            ? servicesById.get(record.linked_service_id)
            : null;
        if (record.linked_service_id !== undefined && record.linked_service_id !== null && !linkedService) {
            errors.push(`${prefix}: linked_service_id "${String(record.linked_service_id)}" does not exist in services.`);
        }

        const state = classifyFlaggedRecord("government_schemes", record, record.id, prefix);
        if (state === "readyUnpublished" || state === "readyPublished") {
            const sourceState = recordState.official_sources.get(record.source_id);
            if (source && sourceState === "draftOnly") {
                errors.push(`${prefix}: verified/published scheme cannot reference draft-only source "${record.source_id}".`);
            }
            if (linkedService && recordState.services.get(record.linked_service_id) === "draftOnly") {
                errors.push(`${prefix}: verified/published scheme cannot link to draft-only service "${record.linked_service_id}".`);
            }
            if (state === "readyPublished") {
                if (source) {
                    if (source.is_active !== true) {
                        errors.push(`${prefix}: cannot publish scheme when source "${record.source_id}" is inactive.`);
                    } else if (source.freshness_status === "stale") {
                        errors.push(`${prefix}: cannot publish scheme when source "${record.source_id}" is stale.`);
                    } else if (source.freshness_status === "review_soon") {
                        warnings.push(`${prefix}: published scheme "${record.id}" depends on review_soon source "${record.source_id}".`);
                    }
                }
                if (linkedService) {
                    if (linkedService.is_published !== true) {
                        errors.push(`${prefix}: cannot publish scheme when linked service "${record.linked_service_id}" is not published.`);
                    }
                    const linkedSource = sourcesById.get(linkedService.source_id);
                    if (linkedSource) {
                        if (linkedSource.is_active !== true) {
                            errors.push(`${prefix}: cannot publish scheme when linked service source "${linkedService.source_id}" is inactive.`);
                        } else if (linkedSource.freshness_status === "stale") {
                            errors.push(`${prefix}: cannot publish scheme when linked service source "${linkedService.source_id}" is stale.`);
                        } else if (linkedSource.freshness_status === "review_soon") {
                            warnings.push(`${prefix}: published scheme "${record.id}" linked service depends on review_soon source "${linkedService.source_id}".`);
                        }
                    }
                }
            }
            upsertPayloads.government_schemes.push(stripRecord("government_schemes", record));
        }
    });

    // 5. eligibility_rules
    dataset.eligibility_rules.forEach((record, idx) => {
        const prefix = `eligibility_rules[${idx}]`;
        if (!isPlainObject(record)) {
            errors.push(`${prefix}: must be a plain object.`);
            return;
        }
        checkAllowedKeys("eligibility_rules", record, prefix, errors);

        const parentScheme = schemesById.get(record.scheme_id);
        if (!parentScheme) {
            errors.push(`${prefix}: scheme_id "${String(record.scheme_id)}" does not exist in government_schemes.`);
        }

        validateRequiredString(record.rule_key, `${prefix}.rule_key`, 100, errors);
        const compositeKey = `${String(record.scheme_id)}::${String(record.rule_key)}`;
        if (ruleKeysByScheme.has(compositeKey)) {
            errors.push(`${prefix}: duplicate eligibility_rules key (${record.scheme_id}, ${record.rule_key}).`);
        } else {
            ruleKeysByScheme.set(compositeKey, true);
        }

        if (!rulesByScheme.has(record.scheme_id)) {
            rulesByScheme.set(record.scheme_id, []);
        }
        rulesByScheme.get(record.scheme_id).push(record);

        if (!ALL_RULE_OPERATOR_SET.has(record.operator)) {
            errors.push(`${prefix}: unsupported operator "${String(record.operator)}".`);
        }
        errors.push(...validateLocalizedText(record.description_i18n, `${prefix}.description_i18n`, { required: true, maxLen: 1000 }));
        errors.push(...validateLocalizedText(record.plain_description_i18n, `${prefix}.plain_description_i18n`, { maxLen: 1000 }));

        if (record.is_required !== undefined && record.is_required !== null && typeof record.is_required !== "boolean") {
            errors.push(`${prefix}: is_required must be a boolean.`);
        }
        if (record.sort_order !== undefined && record.sort_order !== null && !isInt32(record.sort_order)) {
            errors.push(`${prefix}: sort_order must be an int32 integer.`);
        }
        if (record.source_url !== undefined && record.source_url !== null) {
            const urlCheck = validateOfficialUrl(record.source_url, allowlistSet);
            if (!urlCheck.ok) {
                errors.push(`${prefix}.source_url: ${urlCheck.error}`);
            }
        }
        if (record.source_id !== undefined && record.source_id !== null && !sourcesById.has(record.source_id)) {
            errors.push(`${prefix}: source_id "${String(record.source_id)}" does not exist in official_sources.`);
        }

        const parentState = recordState.government_schemes.get(record.scheme_id);
        if (!parentScheme || parentState === "draftOnly" || parentState === "invalid" || !parentState) {
            counts.eligibility_rules.draftOnly += 1;
            return;
        }

        if (
            record.source_id !== undefined &&
            record.source_id !== null &&
            recordState.official_sources.get(record.source_id) === "draftOnly"
        ) {
            errors.push(`${prefix}: rule for verified/published scheme cannot reference draft-only source "${record.source_id}".`);
        }

        if (parentState === "readyPublished") {
            const ruleCheck = validateEligibilityRuleForPublication(record, sourcesById, allowlistSet);
            for (const err of ruleCheck.errors) {
                errors.push(`${prefix}: ${err}`);
            }
            for (const warn of ruleCheck.warnings) {
                warnings.push(`${prefix}: ${warn}`);
            }
            counts.eligibility_rules.readyPublished += 1;
        } else {
            counts.eligibility_rules.readyUnpublished += 1;
        }
        upsertPayloads.eligibility_rules.push(stripRecord("eligibility_rules", record));
    });

    for (const [schemeId, rules] of rulesByScheme.entries()) {
        if (recordState.government_schemes.get(schemeId) === "readyPublished" && rules.length > MAX_RULES_PER_SCHEME) {
            errors.push(`government_schemes["${schemeId}"]: published scheme exceeds maximum of ${MAX_RULES_PER_SCHEME} eligibility rules (${rules.length}).`);
        }
    }

    // 6. required_documents
    dataset.required_documents.forEach((record, idx) => {
        const prefix = `required_documents[${idx}]`;
        if (!isPlainObject(record)) {
            errors.push(`${prefix}: must be a plain object.`);
            return;
        }
        checkAllowedKeys("required_documents", record, prefix, errors);

        if (!isValidId(record.id)) {
            errors.push(`${prefix}: id must match ^[a-z0-9][a-z0-9_-]*$ (1..100 chars).`);
        } else if (docIds.has(record.id)) {
            errors.push(`${prefix}: duplicate required_documents.id "${record.id}" (must be globally unique).`);
        } else {
            docIds.add(record.id);
        }

        const hasServiceId = record.service_id !== undefined && record.service_id !== null;
        const hasSchemeId = record.scheme_id !== undefined && record.scheme_id !== null;
        if (hasServiceId === hasSchemeId) {
            errors.push(`${prefix}: exactly one of service_id or scheme_id must be non-null.`);
        }

        let parentState = null;
        if (hasServiceId && !hasSchemeId) {
            if (!servicesById.has(record.service_id)) {
                errors.push(`${prefix}: service_id "${String(record.service_id)}" does not exist in services.`);
            } else {
                parentState = recordState.services.get(record.service_id);
            }
        } else if (hasSchemeId && !hasServiceId) {
            if (!schemesById.has(record.scheme_id)) {
                errors.push(`${prefix}: scheme_id "${String(record.scheme_id)}" does not exist in government_schemes.`);
            } else {
                parentState = recordState.government_schemes.get(record.scheme_id);
            }
        }

        if (record.sort_order !== undefined && record.sort_order !== null && !isInt32(record.sort_order)) {
            errors.push(`${prefix}: sort_order must be an int32 integer.`);
        }
        errors.push(...validateLocalizedText(record.name_i18n, `${prefix}.name_i18n`, { required: true, maxLen: 200 }));
        errors.push(...validateLocalizedText(record.plain_name_i18n, `${prefix}.plain_name_i18n`, { maxLen: 200 }));
        errors.push(...validateLocalizedText(record.description_i18n, `${prefix}.description_i18n`, { maxLen: 2000 }));
        errors.push(...validateLocalizedText(record.where_to_get_i18n, `${prefix}.where_to_get_i18n`, { maxLen: 1000 }));
        errors.push(...validateLocalizedText(record.fee_hint_i18n, `${prefix}.fee_hint_i18n`, { maxLen: 500 }));

        if (record.category !== undefined && record.category !== null && !DOCUMENT_CATEGORY_SET.has(record.category)) {
            errors.push(`${prefix}: category must be one of ${DOCUMENT_CATEGORIES.join(", ")}.`);
        }
        if (record.required !== undefined && record.required !== null && typeof record.required !== "boolean") {
            errors.push(`${prefix}: required must be a boolean.`);
        }
        if (
            record.original_needed !== undefined &&
            record.original_needed !== null &&
            typeof record.original_needed !== "boolean"
        ) {
            errors.push(`${prefix}: original_needed must be a boolean.`);
        }
        errors.push(...validateClientSpec(record.client_spec_json, prefix));

        if (!parentState || parentState === "draftOnly" || parentState === "invalid") {
            counts.required_documents.draftOnly += 1;
            return;
        }
        if (parentState === "readyPublished") {
            counts.required_documents.readyPublished += 1;
        } else {
            counts.required_documents.readyUnpublished += 1;
        }
        upsertPayloads.required_documents.push(stripRecord("required_documents", record));
    });

    // 7. application_steps
    dataset.application_steps.forEach((record, idx) => {
        const prefix = `application_steps[${idx}]`;
        if (!isPlainObject(record)) {
            errors.push(`${prefix}: must be a plain object.`);
            return;
        }
        checkAllowedKeys("application_steps", record, prefix, errors);

        if (!isValidId(record.id)) {
            errors.push(`${prefix}: id must match ^[a-z0-9][a-z0-9_-]*$ (1..100 chars).`);
        } else if (stepIds.has(record.id)) {
            errors.push(`${prefix}: duplicate application_steps.id "${record.id}".`);
        } else {
            stepIds.add(record.id);
        }

        const parentService = servicesById.get(record.service_id);
        if (!parentService) {
            errors.push(`${prefix}: service_id "${String(record.service_id)}" does not exist in services.`);
        }

        if (!isInt32(record.sort_order)) {
            errors.push(`${prefix}: sort_order must be an int32 integer.`);
        } else if (parentService) {
            const orderKey = `${record.service_id}::${record.sort_order}`;
            if (stepOrderByService.has(orderKey)) {
                errors.push(`${prefix}: duplicate (service_id, sort_order) (${record.service_id}, ${record.sort_order}).`);
            } else {
                stepOrderByService.set(orderKey, true);
            }
        }

        errors.push(...validateLocalizedText(record.title_i18n, `${prefix}.title_i18n`, { required: true, maxLen: 200 }));
        errors.push(...validateLocalizedText(record.detail_i18n, `${prefix}.detail_i18n`, { required: true, maxLen: 3000 }));
        errors.push(...validateLocalizedText(record.plain_detail_i18n, `${prefix}.plain_detail_i18n`, { maxLen: 3000 }));
        errors.push(...validateLocalizedText(record.estimated_time_i18n, `${prefix}.estimated_time_i18n`, { maxLen: 500 }));
        errors.push(...validateLocalizedText(record.tip_i18n, `${prefix}.tip_i18n`, { maxLen: 1000 }));

        if (!STEP_MODE_SET.has(record.mode)) {
            errors.push(`${prefix}: mode must be one of ${STEP_MODES.join(", ")}.`);
        }
        if (record.portal_url !== undefined && record.portal_url !== null) {
            const urlCheck = validateOfficialUrl(record.portal_url, allowlistSet);
            if (!urlCheck.ok) {
                errors.push(`${prefix}.portal_url: ${urlCheck.error}`);
            }
        }

        const parentState = recordState.services.get(record.service_id);
        if (!parentService || !parentState || parentState === "draftOnly" || parentState === "invalid") {
            counts.application_steps.draftOnly += 1;
            return;
        }
        if (parentState === "readyPublished") {
            counts.application_steps.readyPublished += 1;
        } else {
            counts.application_steps.readyUnpublished += 1;
        }
        upsertPayloads.application_steps.push(stripRecord("application_steps", record));
    });

    return {
        ok: errors.length === 0,
        errors,
        warnings,
        counts,
        upsertPayloads,
    };
}

module.exports = {
    UPSERT_ORDER,
    CONFLICT_TARGETS,
    CANONICAL_LOCALES,
    SERVICE_CATEGORIES,
    DOCUMENT_CATEGORIES,
    STEP_MODES,
    FRESHNESS_STATUSES,
    AUTHORITY_LEVELS,
    MVP_RULE_KEYS,
    MVP_OCCUPATIONS,
    MVP_INCOME_BRACKETS,
    ALLOWED_COLUMNS,
    NON_PERSISTED_KEYS,
    CHECKLIST_KEYS,
    parseAllowlist,
    validateOfficialUrl,
    validateLocalizedText,
    validateVerificationManifest,
    validateEligibilityRuleForPublication,
    validateSeedDataset,
    stripRecord,
    isValidIsoTimestamp,
};
