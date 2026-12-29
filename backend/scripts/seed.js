"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");
const {
    UPSERT_ORDER,
    CONFLICT_TARGETS,
    parseAllowlist,
    validateSeedDataset,
} = require("./seed-validator.js");

const DEFAULT_SEED_DIR = path.resolve(__dirname, "..", "..", "supabase", "seed");
const SAFE_PG_CODE_RE = /^[A-Z0-9_]{1,32}$/;

function createEmptyCounts() {
    return Object.fromEntries(
        UPSERT_ORDER.map((table) => [
            table,
            { draftOnly: 0, readyUnpublished: 0, readyPublished: 0 },
        ])
    );
}

function loadAllowlistFile(allowlistPath) {
    let raw;
    try {
        raw = fs.readFileSync(allowlistPath, "utf8");
    } catch (err) {
        throw new Error(`Failed to read allowlist file: ${err.code || "READ_ERROR"}.`);
    }

    let parsed;
    try {
        parsed = JSON.parse(raw);
    } catch {
        throw new Error("Allowlist file is not valid JSON.");
    }

    if (!Array.isArray(parsed)) {
        throw new Error("Allowlist file must contain a JSON array of exact hostname strings.");
    }

    // Validate immediately so invalid entries fail before dataset checks.
    parseAllowlist(parsed);
    return parsed;
}

function loadDataset(seedDir) {
    const dataset = {};
    const errors = [];

    for (const table of UPSERT_ORDER) {
        const filePath = path.join(seedDir, `${table}.json`);
        let raw;
        try {
            raw = fs.readFileSync(filePath, "utf8");
        } catch (err) {
            errors.push(`Missing or unreadable seed file "${table}.json" (${err.code || "READ_ERROR"}).`);
            continue;
        }

        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch {
            errors.push(`Seed file "${table}.json" contains invalid JSON.`);
            continue;
        }

        if (!Array.isArray(parsed)) {
            errors.push(`Seed file "${table}.json" must contain a top-level JSON array.`);
            continue;
        }

        dataset[table] = parsed;
    }

    return { dataset, errors };
}

function validateSupabaseUrl(rawUrl) {
    if (typeof rawUrl !== "string" || rawUrl.trim().length === 0) {
        throw new Error("SUPABASE_URL environment variable is required for live seeding.");
    }
    const trimmed = rawUrl.trim();
    let parsed;
    try {
        parsed = new URL(trimmed);
    } catch {
        throw new Error("SUPABASE_URL must be a valid HTTPS URL.");
    }
    if (parsed.protocol !== "https:") {
        throw new Error("SUPABASE_URL must use https: protocol.");
    }
    if (parsed.username !== "" || parsed.password !== "") {
        throw new Error("SUPABASE_URL must not contain userinfo credentials.");
    }
    if (parsed.search !== "" || parsed.hash !== "") {
        throw new Error("SUPABASE_URL must not contain query parameters or hash fragments.");
    }
    const pathname = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${pathname}`;
}

function validateServiceRoleKey(rawKey) {
    if (typeof rawKey !== "string" || rawKey.trim().length === 0) {
        throw new Error("SUPABASE_SERVICE_ROLE_KEY environment variable is required for live seeding.");
    }
    return rawKey.trim();
}

function buildServiceRequestHeaders(serviceKey) {
    const headers = {
        apikey: serviceKey,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
    };
    // Opaque sb_secret_ keys are not JWTs and must only be sent in the apikey header.
    if (!serviceKey.startsWith("sb_secret_")) {
        headers.Authorization = `Bearer ${serviceKey}`;
    }
    return headers;
}

async function formatHttpError(table, response) {
    const status = Number.isInteger(response && response.status) ? response.status : "unknown";
    let codeSuffix = "";
    try {
        if (response && typeof response.text === "function") {
            const text = await response.text();
            if (text && text.length <= 4096) {
                const body = JSON.parse(text);
                if (body && typeof body.code === "string" && SAFE_PG_CODE_RE.test(body.code)) {
                    codeSuffix = ` (code: ${body.code})`;
                }
            }
        }
    } catch {
        // Ignore unparseable error bodies to avoid echoing arbitrary response text.
    }
    return `PostgREST upsert failed for table "${table}" with HTTP status ${status}${codeSuffix}.`;
}

async function runSeed({
    seedDir = DEFAULT_SEED_DIR,
    dryRun = false,
    allowPublish = false,
    allowlist = [],
    env = process.env,
    fetchImpl = globalThis.fetch,
    logger = console,
} = {}) {
    const { dataset, errors: loadErrors } = loadDataset(seedDir);
    if (loadErrors.length > 0) {
        return {
            ok: false,
            dryRun: Boolean(dryRun),
            allowPublish: Boolean(allowPublish),
            counts: createEmptyCounts(),
            warnings: [],
            errors: loadErrors,
            upserted: {},
        };
    }

    const validation = validateSeedDataset(dataset, {
        allowPublish: Boolean(allowPublish),
        allowlist,
    });

    if (dryRun) {
        return {
            ok: validation.ok,
            dryRun: true,
            allowPublish: Boolean(allowPublish),
            counts: validation.counts,
            warnings: validation.warnings,
            errors: validation.errors,
            upserted: {},
        };
    }

    if (!validation.ok) {
        return {
            ok: false,
            dryRun: false,
            allowPublish: Boolean(allowPublish),
            counts: validation.counts,
            warnings: validation.warnings,
            errors: validation.errors,
            upserted: {},
        };
    }

    const totalEligible = UPSERT_ORDER.reduce(
        (sum, table) => sum + validation.upsertPayloads[table].length,
        0
    );

    if (totalEligible === 0) {
        if (logger && typeof logger.log === "function") {
            logger.log("No verified records eligible for upsert; draft records remain JSON-only.");
        }
        return {
            ok: true,
            dryRun: false,
            allowPublish: Boolean(allowPublish),
            counts: validation.counts,
            warnings: validation.warnings,
            errors: [],
            upserted: {},
        };
    }

    const baseUrl = validateSupabaseUrl(env && env.SUPABASE_URL);
    const serviceKey = validateServiceRoleKey(env && env.SUPABASE_SERVICE_ROLE_KEY);

    if (typeof fetchImpl !== "function") {
        throw new Error("A fetch implementation is required for live seeding.");
    }

    const upserted = {};
    for (const table of UPSERT_ORDER) {
        const rows = validation.upsertPayloads[table];
        if (rows.length === 0) continue;

        const onConflict = encodeURIComponent(CONFLICT_TARGETS[table]);
        const url = `${baseUrl}/rest/v1/${table}?on_conflict=${onConflict}`;

        const response = await fetchImpl(url, {
            method: "POST",
            headers: buildServiceRequestHeaders(serviceKey),
            body: JSON.stringify(rows),
        });

        if (!response || !response.ok) {
            const message = await formatHttpError(table, response);
            throw new Error(message);
        }

        upserted[table] = rows.length;
    }

    return {
        ok: true,
        dryRun: false,
        allowPublish: Boolean(allowPublish),
        counts: validation.counts,
        warnings: validation.warnings,
        errors: [],
        upserted,
    };
}

function parseCliArgs(argv) {
    const { values } = parseArgs({
        args: argv,
        options: {
            "dry-run": { type: "boolean", default: false },
            "allow-publish": { type: "boolean", default: false },
            "seed-dir": { type: "string" },
            allowlist: { type: "string" },
        },
        strict: true,
    });

    return {
        dryRun: Boolean(values["dry-run"]),
        allowPublish: Boolean(values["allow-publish"]),
        seedDir: values["seed-dir"] ? path.resolve(values["seed-dir"]) : DEFAULT_SEED_DIR,
        allowlistPath: values.allowlist ? path.resolve(values.allowlist) : null,
    };
}

function sanitizeErrorMessage(message, secretValue) {
    const text = typeof message === "string" ? message : "Seed execution failed.";
    if (typeof secretValue === "string" && secretValue.length > 0) {
        return text.split(secretValue).join("[REDACTED]");
    }
    return text;
}

async function main() {
    let args;
    try {
        args = parseCliArgs(process.argv.slice(2));
    } catch (err) {
        const output = {
            ok: false,
            dryRun: false,
            allowPublish: false,
            counts: createEmptyCounts(),
            warnings: [],
            errors: [sanitizeErrorMessage(err.message, process.env.SUPABASE_SERVICE_ROLE_KEY)],
            upserted: {},
        };
        process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
        process.exitCode = 1;
        return;
    }

    let allowlist = [];
    if (args.allowlistPath) {
        try {
            allowlist = loadAllowlistFile(args.allowlistPath);
        } catch (err) {
            const output = {
                ok: false,
                dryRun: args.dryRun,
                allowPublish: args.allowPublish,
                counts: createEmptyCounts(),
                warnings: [],
                errors: [sanitizeErrorMessage(err.message, process.env.SUPABASE_SERVICE_ROLE_KEY)],
                upserted: {},
            };
            process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
            process.exitCode = 1;
            return;
        }
    }

    try {
        const result = await runSeed({
            seedDir: args.seedDir,
            dryRun: args.dryRun,
            allowPublish: args.allowPublish,
            allowlist,
            env: process.env,
            fetchImpl: globalThis.fetch,
            logger: {
                log: (msg) => process.stderr.write(`${msg}\n`),
            },
        });
        process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
        process.exitCode = result.ok ? 0 : 1;
    } catch (err) {
        const output = {
            ok: false,
            dryRun: args.dryRun,
            allowPublish: args.allowPublish,
            counts: createEmptyCounts(),
            warnings: [],
            errors: [sanitizeErrorMessage(err.message, process.env.SUPABASE_SERVICE_ROLE_KEY)],
            upserted: {},
        };
        process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
        process.exitCode = 1;
    }
}

if (require.main === module) {
    main();
}

module.exports = {
    DEFAULT_SEED_DIR,
    parseCliArgs,
    loadAllowlistFile,
    loadDataset,
    runSeed,
};
