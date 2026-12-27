const DEFAULT_SUPABASE_TIMEOUT_MS = 10_000;
const APPLICATION_STAGES = Object.freeze([
    "submitted",
    "verification",
    "approval",
    "ready"
]);
const APPLICATION_STAGE_SET = new Set(APPLICATION_STAGES);

const APPLICATION_SELECT = [
    "id",
    "user_id",
    "service_id",
    "scheme_id",
    "reference_no",
    "stage",
    "submitted_at",
    "expected_date",
    "last_update",
    "next_action_i18n",
    "notes",
    "created_at",
    "updated_at"
].join(",");

const CREATE_ALLOWED_KEYS = new Set([
    "service_id",
    "scheme_id",
    "reference_no",
    "stage",
    "submitted_at",
    "expected_date",
    "next_action_i18n",
    "notes"
]);

const UPDATE_ALLOWED_KEYS = new Set([
    "stage",
    "expected_date",
    "next_action_i18n",
    "notes"
]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CATALOG_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
const LOCALE_KEY_RE = /^[A-Za-z]{2,3}-[A-Za-z]{2}$/;
const BEARER_RE = /^Bearer\s+(\S+)$/i;

const MAX_REFERENCE_NO_LEN = 64;
const MAX_NOTES_LEN = 1000;
const MAX_I18N_KEYS = 15;
const MAX_I18N_VALUE_LEN = 500;

class SupabaseConfigError extends Error {
    constructor(message = "Application storage is not configured.") {
        super(message);
        this.name = "SupabaseConfigError";
        this.code = "SUPABASE_NOT_CONFIGURED";
        this.statusCode = 503;
    }
}

class SupabaseAuthError extends Error {
    constructor(message = "Authentication required.") {
        super(message);
        this.name = "SupabaseAuthError";
        this.code = "SUPABASE_AUTH_ERROR";
        this.statusCode = 401;
    }
}

class SupabaseValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = "SupabaseValidationError";
        this.code = "SUPABASE_VALIDATION_ERROR";
        this.statusCode = 400;
    }
}

class SupabaseRequestError extends Error {
    constructor(message, statusCode = 502, code = "SUPABASE_REQUEST_ERROR") {
        super(message);
        this.name = "SupabaseRequestError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isUuid(value) {
    return typeof value === "string" && UUID_RE.test(value);
}

function isValidIsoDate(value) {
    if (typeof value !== "string" || !DATE_RE.test(value)) {
        return false;
    }
    const [yearStr, monthStr, dayStr] = value.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
    );
}

function isValidCatalogId(value) {
    return typeof value === "string" && CATALOG_ID_RE.test(value);
}

function getSupabaseTimeoutMs(override) {
    const raw = override ?? Number(process.env.SUPABASE_TIMEOUT_MS);
    return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_SUPABASE_TIMEOUT_MS;
}

function getSupabaseConfig() {
    const rawUrl = typeof process.env.SUPABASE_URL === "string" ? process.env.SUPABASE_URL.trim() : "";
    const anonKey = typeof process.env.SUPABASE_ANON_KEY === "string" ? process.env.SUPABASE_ANON_KEY.trim() : "";

    if (!rawUrl || !anonKey) {
        throw new SupabaseConfigError();
    }

    let parsed;
    try {
        parsed = new URL(rawUrl);
    } catch {
        throw new SupabaseConfigError("Application storage URL is invalid.");
    }

    const isLocalHttp =
        parsed.protocol === "http:" &&
        (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
    if (parsed.protocol !== "https:" && !isLocalHttp) {
        throw new SupabaseConfigError("Application storage URL must use HTTPS.");
    }
    if (parsed.username || parsed.password) {
        throw new SupabaseConfigError("Application storage URL must not include credentials.");
    }

    return {
        url: rawUrl.replace(/\/+$/, ""),
        anonKey
    };
}

function extractBearerToken(authHeader) {
    if (typeof authHeader !== "string") {
        return null;
    }
    const match = BEARER_RE.exec(authHeader.trim());
    return match ? match[1] : null;
}

async function fetchJsonWithTimeout(url, options, timeoutMs, fetchFn) {
    const controller = new AbortController();
    let timedOut = false;
    let onAbort;
    const abortPromise = new Promise((_, reject) => {
        onAbort = () => {
            reject(new SupabaseRequestError("Database request timed out.", 504, "SUPABASE_TIMEOUT"));
        };
        controller.signal.addEventListener("abort", onAbort, { once: true });
    });
    const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, timeoutMs);
    timer.unref?.();

    try {
        const fetchPromise = Promise.resolve().then(() =>
            fetchFn(url, { ...options, signal: controller.signal })
        );
        fetchPromise.catch(() => {});
        const response = await Promise.race([fetchPromise, abortPromise]);

        let rawText;
        try {
            const textPromise = Promise.resolve().then(() => response.text());
            textPromise.catch(() => {});
            rawText = await Promise.race([textPromise, abortPromise]);
        } catch (error) {
            if (timedOut || error?.name === "AbortError" || error?.code === "SUPABASE_TIMEOUT") {
                throw new SupabaseRequestError("Database request timed out.", 504, "SUPABASE_TIMEOUT");
            }
            if (response.ok) {
                throw new SupabaseRequestError("Database request failed.", 502, "SUPABASE_INVALID_RESPONSE");
            }
            rawText = "";
        }

        let hasJson = false;
        let payload = null;
        if (typeof rawText === "string" && rawText.trim().length > 0) {
            try {
                payload = JSON.parse(rawText);
                hasJson = true;
            } catch {
                hasJson = false;
                payload = null;
            }
        }

        return {
            ok: response.ok,
            status: response.status,
            hasJson,
            payload
        };
    } catch (error) {
        if (timedOut || error?.name === "AbortError" || error?.code === "SUPABASE_TIMEOUT") {
            throw new SupabaseRequestError("Database request timed out.", 504, "SUPABASE_TIMEOUT");
        }
        if (error instanceof SupabaseRequestError) {
            throw error;
        }
        throw new SupabaseRequestError("Database request failed.", 502, "SUPABASE_NETWORK_ERROR");
    } finally {
        clearTimeout(timer);
        controller.signal.removeEventListener("abort", onAbort);
    }
}

async function getAuthenticatedUser(accessToken, options = {}) {
    const config = getSupabaseConfig();
    if (typeof accessToken !== "string" || !accessToken.trim()) {
        throw new SupabaseAuthError("Authentication required.");
    }

    const fetchFn = options.fetch ?? globalThis.fetch;
    const timeoutMs = getSupabaseTimeoutMs(options.timeoutMs);
    const response = await fetchJsonWithTimeout(
        `${config.url}/auth/v1/user`,
        {
            method: "GET",
            headers: {
                apikey: config.anonKey,
                Authorization: `Bearer ${accessToken}`,
                Accept: "application/json"
            }
        },
        timeoutMs,
        fetchFn
    );

    if (response.status === 401 || response.status === 403) {
        throw new SupabaseAuthError("Invalid or expired authentication token.");
    }
    if (!response.ok) {
        throw new SupabaseRequestError("Authentication service failed.", 502, "SUPABASE_AUTH_UPSTREAM");
    }

    if (!response.hasJson || !isPlainObject(response.payload) || !isUuid(response.payload.id)) {
        throw new SupabaseAuthError("Invalid or expired authentication token.");
    }

    return { id: response.payload.id };
}

function mapPostgrestError(status, payload) {
    const pgCode = isPlainObject(payload) && typeof payload.code === "string" ? payload.code : "";

    if (status === 401) {
        return new SupabaseAuthError("Invalid or expired authentication token.");
    }
    if (status === 403) {
        return new SupabaseRequestError("Access denied.", 403, "SUPABASE_FORBIDDEN");
    }
    if (pgCode === "23505") {
        return new SupabaseRequestError(
            "An application with this service and reference number already exists.",
            409,
            "DUPLICATE_APPLICATION"
        );
    }
    if (pgCode === "23503") {
        return new SupabaseRequestError(
            "Referenced service or scheme does not exist.",
            400,
            "INVALID_REFERENCE"
        );
    }
    if (pgCode === "22P02") {
        return new SupabaseRequestError("Invalid input format.", 400, "INVALID_INPUT");
    }
    if (pgCode === "23514") {
        return new SupabaseRequestError(
            "Application data violates schema constraints.",
            400,
            "CONSTRAINT_VIOLATION"
        );
    }
    if (status === 409) {
        return new SupabaseRequestError(
            "An application with this service and reference number already exists.",
            409,
            "DUPLICATE_APPLICATION"
        );
    }
    if (status >= 400 && status < 500) {
        return new SupabaseRequestError("Invalid application request.", 400, "SUPABASE_BAD_REQUEST");
    }
    return new SupabaseRequestError("Database request failed.", 502, "SUPABASE_UPSTREAM_ERROR");
}

async function supabaseRest(resourcePath, options = {}) {
    const config = getSupabaseConfig();
    const {
        accessToken,
        method = "GET",
        query = null,
        body = undefined,
        prefer = undefined,
        fetchFn = globalThis.fetch,
        timeoutMs
    } = options;

    if (typeof accessToken !== "string" || !accessToken.trim()) {
        throw new SupabaseAuthError("Authentication required.");
    }

    const url = new URL(`${config.url}/rest/v1/${resourcePath.replace(/^\/+/, "")}`);
    if (query && typeof query === "object") {
        for (const [key, value] of Object.entries(query)) {
            if (value !== undefined && value !== null) {
                url.searchParams.set(key, String(value));
            }
        }
    }

    const headers = {
        apikey: config.anonKey,
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json"
    };
    if (prefer) {
        headers.Prefer = prefer;
    }

    const fetchOptions = { method, headers };
    if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetchJsonWithTimeout(
        url.toString(),
        fetchOptions,
        getSupabaseTimeoutMs(timeoutMs),
        fetchFn
    );

    if (!response.ok) {
        throw mapPostgrestError(response.status, response.payload);
    }

    if (!response.hasJson || !Array.isArray(response.payload)) {
        throw new SupabaseRequestError("Database request failed.", 502, "SUPABASE_INVALID_RESPONSE");
    }

    return response.payload;
}

function validateNextActionI18n(value) {
    if (value === null) return null;
    if (!isPlainObject(value)) {
        throw new SupabaseValidationError("next_action_i18n must be an object or null.");
    }
    const entries = Object.entries(value);
    if (entries.length > MAX_I18N_KEYS) {
        throw new SupabaseValidationError(`next_action_i18n exceeds maximum of ${MAX_I18N_KEYS} entries.`);
    }
    const clean = {};
    for (const [locale, text] of entries) {
        if (!LOCALE_KEY_RE.test(locale)) {
            throw new SupabaseValidationError("next_action_i18n keys must be valid locale codes.");
        }
        if (typeof text !== "string" || text.length > MAX_I18N_VALUE_LEN) {
            throw new SupabaseValidationError(
                `next_action_i18n values must be strings up to ${MAX_I18N_VALUE_LEN} characters.`
            );
        }
        clean[locale] = text;
    }
    return clean;
}

function validateCreateApplication(body) {
    if (!isPlainObject(body)) {
        throw new SupabaseValidationError("Please provide a valid JSON request body.");
    }

    for (const key of Object.keys(body)) {
        if (!CREATE_ALLOWED_KEYS.has(key)) {
            throw new SupabaseValidationError(`Field "${key}" is not allowed.`);
        }
    }

    const serviceId = typeof body.service_id === "string" ? body.service_id.trim() : "";
    if (!isValidCatalogId(serviceId)) {
        throw new SupabaseValidationError("Please provide a valid service_id.");
    }

    let schemeId = null;
    if (body.scheme_id !== undefined && body.scheme_id !== null) {
        const trimmedScheme = typeof body.scheme_id === "string" ? body.scheme_id.trim() : "";
        if (!isValidCatalogId(trimmedScheme)) {
            throw new SupabaseValidationError("Please provide a valid scheme_id.");
        }
        schemeId = trimmedScheme;
    }

    const referenceNo = typeof body.reference_no === "string" ? body.reference_no.trim() : "";
    if (!referenceNo || referenceNo.length > MAX_REFERENCE_NO_LEN) {
        throw new SupabaseValidationError(
            `reference_no must be a non-empty string up to ${MAX_REFERENCE_NO_LEN} characters.`
        );
    }

    const stage = body.stage === undefined ? "submitted" : body.stage;
    if (typeof stage !== "string" || !APPLICATION_STAGE_SET.has(stage)) {
        throw new SupabaseValidationError(
            `stage must be one of: ${APPLICATION_STAGES.join(", ")}.`
        );
    }

    if (!isValidIsoDate(body.submitted_at)) {
        throw new SupabaseValidationError("submitted_at must be a valid YYYY-MM-DD date.");
    }

    let expectedDate = null;
    if (body.expected_date !== undefined && body.expected_date !== null) {
        if (!isValidIsoDate(body.expected_date)) {
            throw new SupabaseValidationError("expected_date must be a valid YYYY-MM-DD date or null.");
        }
        expectedDate = body.expected_date;
    }

    let notes = null;
    if (body.notes !== undefined && body.notes !== null) {
        if (typeof body.notes !== "string" || body.notes.length > MAX_NOTES_LEN) {
            throw new SupabaseValidationError(`notes must be a string up to ${MAX_NOTES_LEN} characters.`);
        }
        notes = body.notes;
    }

    const record = {
        service_id: serviceId,
        scheme_id: schemeId,
        reference_no: referenceNo,
        stage,
        submitted_at: body.submitted_at,
        expected_date: expectedDate,
        notes
    };

    if (body.next_action_i18n !== undefined) {
        record.next_action_i18n = validateNextActionI18n(body.next_action_i18n);
    }

    return record;
}

function validateUpdateApplication(body) {
    if (!isPlainObject(body)) {
        throw new SupabaseValidationError("Please provide a valid JSON request body.");
    }

    const keys = Object.keys(body);
    if (keys.length === 0) {
        throw new SupabaseValidationError("Please provide at least one field to update.");
    }

    for (const key of keys) {
        if (!UPDATE_ALLOWED_KEYS.has(key)) {
            throw new SupabaseValidationError(`Field "${key}" cannot be updated.`);
        }
    }

    const patch = {};

    if ("stage" in body) {
        if (typeof body.stage !== "string" || !APPLICATION_STAGE_SET.has(body.stage)) {
            throw new SupabaseValidationError(
                `stage must be one of: ${APPLICATION_STAGES.join(", ")}.`
            );
        }
        patch.stage = body.stage;
    }

    if ("expected_date" in body) {
        if (body.expected_date !== null && !isValidIsoDate(body.expected_date)) {
            throw new SupabaseValidationError("expected_date must be a valid YYYY-MM-DD date or null.");
        }
        patch.expected_date = body.expected_date;
    }

    if ("notes" in body) {
        if (body.notes !== null && (typeof body.notes !== "string" || body.notes.length > MAX_NOTES_LEN)) {
            throw new SupabaseValidationError(`notes must be a string up to ${MAX_NOTES_LEN} characters.`);
        }
        patch.notes = body.notes;
    }

    if ("next_action_i18n" in body) {
        patch.next_action_i18n = validateNextActionI18n(body.next_action_i18n);
    }

    patch.last_update = new Date().toISOString();
    return patch;
}

function validateStageFilter(rawStage) {
    if (rawStage === undefined || rawStage === null || rawStage === "") {
        return null;
    }
    if (typeof rawStage !== "string" || !APPLICATION_STAGE_SET.has(rawStage)) {
        throw new SupabaseValidationError(
            `stage filter must be one of: ${APPLICATION_STAGES.join(", ")}.`
        );
    }
    return rawStage;
}

function isValidApplicationRow(row) {
    return (
        isPlainObject(row) &&
        isUuid(row.id) &&
        typeof row.service_id === "string" &&
        typeof row.stage === "string"
    );
}

function isValidDeletedRow(row) {
    return isPlainObject(row) && isUuid(row.id);
}

function mapApplicationRow(row) {
    return {
        id: row.id,
        user_id: row.user_id,
        service_id: row.service_id,
        scheme_id: row.scheme_id ?? null,
        reference_no: row.reference_no,
        stage: row.stage,
        submitted_at: row.submitted_at,
        expected_date: row.expected_date ?? null,
        last_update: row.last_update,
        next_action_i18n: row.next_action_i18n ?? null,
        notes: row.notes ?? null,
        created_at: row.created_at,
        updated_at: row.updated_at
    };
}

module.exports = {
    APPLICATION_STAGES,
    APPLICATION_SELECT,
    SupabaseConfigError,
    SupabaseAuthError,
    SupabaseValidationError,
    SupabaseRequestError,
    isUuid,
    isValidApplicationRow,
    isValidDeletedRow,
    getSupabaseConfig,
    extractBearerToken,
    getAuthenticatedUser,
    supabaseRest,
    validateCreateApplication,
    validateUpdateApplication,
    validateStageFilter,
    mapApplicationRow
};
