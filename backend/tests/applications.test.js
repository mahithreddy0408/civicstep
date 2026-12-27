const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const app = require("../server");

const TEST_SUPABASE_URL = "https://example.supabase.co";
const TEST_ANON_KEY = "test-anon-key-public";
const TEST_SERVICE_ROLE_KEY = "super-secret-service-role-key-must-never-be-sent";
const TEST_USER_ID = "11111111-1111-4111-8111-111111111111";
const TEST_APP_ID = "22222222-2222-4222-8222-222222222222";
const TEST_JWT = "header.payload.signature";

function sampleRow(overrides = {}) {
    return {
        id: TEST_APP_ID,
        user_id: TEST_USER_ID,
        service_id: "income-cert",
        scheme_id: null,
        reference_no: "INC-2026-001",
        stage: "submitted",
        submitted_at: "2026-12-20",
        expected_date: "2027-01-05",
        last_update: "2026-12-20T10:00:00.000Z",
        next_action_i18n: null,
        notes: "Initial submission",
        created_at: "2026-12-20T10:00:00.000Z",
        updated_at: "2026-12-20T10:00:00.000Z",
        ...overrides
    };
}

function jsonResponse(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" }
    });
}

async function withServer(fn) {
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;
    try {
        await fn(base);
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
}

describe("backend applications persistence API (mocked Supabase fetch)", () => {
    const savedEnv = {};
    let origFetch;
    let fetchCalls;
    let mockHandler;

    beforeEach(() => {
        for (const key of [
            "SUPABASE_URL",
            "SUPABASE_ANON_KEY",
            "SUPABASE_SERVICE_ROLE_KEY",
            "SUPABASE_TIMEOUT_MS"
        ]) {
            savedEnv[key] = process.env[key];
        }
        process.env.SUPABASE_URL = TEST_SUPABASE_URL;
        process.env.SUPABASE_ANON_KEY = TEST_ANON_KEY;
        process.env.SUPABASE_SERVICE_ROLE_KEY = TEST_SERVICE_ROLE_KEY;
        delete process.env.SUPABASE_TIMEOUT_MS;

        origFetch = globalThis.fetch;
        fetchCalls = [];
        mockHandler = null;

        globalThis.fetch = async (input, init = {}) => {
            const url = String(input);
            // Allow local loopback calls made by the test itself to hit our ephemeral Express server
            if (url.startsWith("http://127.0.0.1:")) {
                return origFetch(input, init);
            }
            fetchCalls.push({ url, init });
            if (mockHandler) {
                return mockHandler(url, init);
            }
            throw new Error(`Unexpected external fetch to ${url}`);
        };
    });

    afterEach(() => {
        globalThis.fetch = origFetch;
        for (const [key, val] of Object.entries(savedEnv)) {
            if (val === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = val;
            }
        }
    });

    function assertNoServiceRoleSent() {
        for (const call of fetchCalls) {
            const headers = call.init.headers || {};
            assert.notEqual(headers.apikey, TEST_SERVICE_ROLE_KEY);
            assert.notEqual(headers.Authorization, `Bearer ${TEST_SERVICE_ROLE_KEY}`);
            assert.equal(headers.apikey, TEST_ANON_KEY);
        }
    }

    it("returns 503 when Supabase environment configuration is missing", async () => {
        delete process.env.SUPABASE_URL;
        delete process.env.SUPABASE_ANON_KEY;

        await withServer(async (base) => {
            const res = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            const body = await res.json();
            assert.equal(res.status, 503);
            assert.deepEqual(body, {
                status: "error",
                message: "Application storage is not configured."
            });
            assert.equal(fetchCalls.length, 0);
        });
    });

    it("rejects missing, malformed, and invalid Bearer JWTs with 401", async () => {
        mockHandler = async (url) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ message: "invalid jwt" }, 401);
            }
            return jsonResponse([]);
        };

        await withServer(async (base) => {
            const missingRes = await fetch(`${base}/api/applications`);
            assert.equal(missingRes.status, 401);

            const badSchemeRes = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Basic ${TEST_JWT}` }
            });
            assert.equal(badSchemeRes.status, 401);
            assert.equal(fetchCalls.length, 0);

            const invalidJwtRes = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Bearer bad-token` }
            });
            const invalidBody = await invalidJwtRes.json();
            assert.equal(invalidJwtRes.status, 401);
            assert.equal(invalidBody.status, "error");
            assert.equal(fetchCalls.length, 1);
            assert.equal(fetchCalls[0].url, `${TEST_SUPABASE_URL}/auth/v1/user`);
            assertNoServiceRoleSent();
        });
    });

    it("lists applications with verified auth, stage filter, and never sends service_role", async () => {
        mockHandler = async (url) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ id: TEST_USER_ID });
            }
            if (url.startsWith(`${TEST_SUPABASE_URL}/rest/v1/applications`)) {
                return jsonResponse([sampleRow({ stage: "verification" })]);
            }
            throw new Error(`Unexpected URL: ${url}`);
        };

        await withServer(async (base) => {
            const res = await fetch(`${base}/api/applications?stage=verification`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            const body = await res.json();
            assert.equal(res.status, 200);
            assert.equal(body.status, "success");
            assert.equal(body.data.length, 1);
            assert.equal(body.data[0].stage, "verification");

            const restCall = fetchCalls.find((c) => c.url.includes("/rest/v1/applications"));
            assert.ok(restCall);
            assert.equal(restCall.init.headers.Authorization, `Bearer ${TEST_JWT}`);
            assert.ok(restCall.url.includes("stage=eq.verification"));
            assertNoServiceRoleSent();

            const badFilter = await fetch(`${base}/api/applications?stage=under_review`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            assert.equal(badFilter.status, 400);
        });
    });

    it("creates an application deriving user_id only from verified Auth", async () => {
        mockHandler = async (url, init) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ id: TEST_USER_ID });
            }
            if (url.startsWith(`${TEST_SUPABASE_URL}/rest/v1/applications`) && init.method === "POST") {
                const sent = JSON.parse(init.body);
                assert.equal(sent.user_id, TEST_USER_ID);
                assert.equal(sent.service_id, "income-cert");
                assert.equal(sent.reference_no, "INC-2026-001");
                assert.equal(sent.stage, "submitted");
                return jsonResponse([sampleRow()], 201);
            }
            throw new Error(`Unexpected URL: ${url}`);
        };

        await withServer(async (base) => {
            const res = await fetch(`${base}/api/applications`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${TEST_JWT}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    service_id: "income-cert",
                    reference_no: "INC-2026-001",
                    submitted_at: "2026-12-20",
                    expected_date: "2027-01-05",
                    notes: "Initial submission"
                })
            });
            const body = await res.json();
            assert.equal(res.status, 201);
            assert.equal(body.status, "success");
            assert.equal(body.data.id, TEST_APP_ID);
            assert.equal(body.data.user_id, TEST_USER_ID);
            assertNoServiceRoleSent();
        });
    });

    it("maps duplicate reference (23505) to 409 and missing FK (23503) to 400", async () => {
        let mode = "dup";
        mockHandler = async (url) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ id: TEST_USER_ID });
            }
            if (mode === "dup") {
                return jsonResponse({ code: "23505", message: "duplicate key value" }, 409);
            }
            return jsonResponse({ code: "23503", message: "foreign key violation" }, 409);
        };

        await withServer(async (base) => {
            const dupRes = await fetch(`${base}/api/applications`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${TEST_JWT}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    service_id: "income-cert",
                    reference_no: "INC-2026-001",
                    submitted_at: "2026-12-20"
                })
            });
            assert.equal(dupRes.status, 409);
            const dupBody = await dupRes.json();
            assert.equal(dupBody.status, "error");

            mode = "fk";
            const fkRes = await fetch(`${base}/api/applications`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${TEST_JWT}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    service_id: "missing-service",
                    reference_no: "INC-2026-002",
                    submitted_at: "2026-12-20"
                })
            });
            assert.equal(fkRes.status, 400);
            const fkBody = await fkRes.json();
            assert.equal(fkBody.status, "error");
            assertNoServiceRoleSent();
        });
    });

    it("rejects client-supplied user_id, invalid stages, bad dates, and invalid fields", async () => {
        mockHandler = async (url) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ id: TEST_USER_ID });
            }
            throw new Error(`PostgREST must not be called for invalid input: ${url}`);
        };

        await withServer(async (base) => {
            const badPayloads = [
                {
                    user_id: "99999999-9999-4999-8999-999999999999",
                    service_id: "income-cert",
                    reference_no: "INC-1",
                    submitted_at: "2026-12-20"
                },
                {
                    service_id: "income-cert",
                    reference_no: "INC-1",
                    stage: "draft",
                    submitted_at: "2026-12-20"
                },
                {
                    service_id: "income-cert",
                    reference_no: "INC-1",
                    stage: "approved",
                    submitted_at: "2026-12-20"
                },
                {
                    service_id: "income-cert",
                    reference_no: "A".repeat(65),
                    submitted_at: "2026-12-20"
                },
                {
                    service_id: "income-cert",
                    reference_no: "INC-1",
                    submitted_at: "2026-02-31"
                },
                {
                    service_id: "income-cert",
                    reference_no: "INC-1",
                    submitted_at: "2026-12-20",
                    notes: "N".repeat(1001)
                },
                {
                    service_id: "income-cert",
                    reference_no: "INC-1",
                    submitted_at: "2026-12-20",
                    extra_field: "nope"
                }
            ];

            for (const payload of badPayloads) {
                const res = await fetch(`${base}/api/applications`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${TEST_JWT}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                });
                assert.equal(res.status, 400, `Expected 400 for ${JSON.stringify(payload)}`);
            }
            assertNoServiceRoleSent();
        });
    });

    it("updates allowlisted fields via PATCH and rejects invalid UUIDs or disallowed fields", async () => {
        let patchFound = true;
        mockHandler = async (url, init) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ id: TEST_USER_ID });
            }
            if (init.method === "PATCH") {
                const sent = JSON.parse(init.body);
                assert.equal(sent.stage, "approval");
                assert.equal(sent.notes, "Forwarded");
                assert.equal("user_id" in sent, false);
                assert.ok(typeof sent.last_update === "string");
                return jsonResponse(patchFound ? [sampleRow({ stage: "approval", notes: "Forwarded" })] : []);
            }
            throw new Error(`Unexpected call: ${init.method} ${url}`);
        };

        await withServer(async (base) => {
            const badUuid = await fetch(`${base}/api/applications/not-a-uuid`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${TEST_JWT}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ stage: "approval" })
            });
            assert.equal(badUuid.status, 400);

            for (const badPatch of [
                {},
                { user_id: TEST_USER_ID },
                { service_id: "pan" },
                { stage: "action_required" }
            ]) {
                const r = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${TEST_JWT}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(badPatch)
                });
                assert.equal(r.status, 400);
            }

            const okRes = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${TEST_JWT}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ stage: "approval", notes: "Forwarded" })
            });
            const okBody = await okRes.json();
            assert.equal(okRes.status, 200);
            assert.equal(okBody.data.stage, "approval");

            patchFound = false;
            const notFoundRes = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${TEST_JWT}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ stage: "approval", notes: "Forwarded" })
            });
            assert.equal(notFoundRes.status, 404);
            assertNoServiceRoleSent();
        });
    });

    it("deletes an application, rejects invalid UUID, and returns 404 when absent", async () => {
        let deleteFound = true;
        mockHandler = async (url, init) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ id: TEST_USER_ID });
            }
            if (init.method === "DELETE") {
                return jsonResponse(deleteFound ? [{ id: TEST_APP_ID }] : []);
            }
            throw new Error(`Unexpected call: ${init.method} ${url}`);
        };

        await withServer(async (base) => {
            const badUuid = await fetch(`${base}/api/applications/invalid`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            assert.equal(badUuid.status, 400);

            const okRes = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            const okBody = await okRes.json();
            assert.equal(okRes.status, 200);
            assert.deepEqual(okBody, {
                status: "success",
                data: { id: TEST_APP_ID, deleted: true }
            });

            deleteFound = false;
            const missingRes = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            assert.equal(missingRes.status, 404);
            assertNoServiceRoleSent();
        });
    });

    it("sanitizes upstream network errors (502) and request timeouts (504)", async () => {
        let mode = "net";
        process.env.SUPABASE_TIMEOUT_MS = "50";
        mockHandler = async (url, init) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ id: TEST_USER_ID });
            }
            if (mode === "net") {
                throw new TypeError(`connect ECONNREFUSED ${TEST_SERVICE_ROLE_KEY}`);
            }
            return new Promise((_resolve, reject) => {
                init.signal.addEventListener(
                    "abort",
                    () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })),
                    { once: true }
                );
            });
        };

        await withServer(async (base) => {
            const netRes = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            const netBody = await netRes.json();
            assert.equal(netRes.status, 502);
            assert.equal(netBody.status, "error");
            assert.ok(!JSON.stringify(netBody).includes(TEST_SERVICE_ROLE_KEY));

            mode = "timeout";
            const timeoutRes = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            const timeoutBody = await timeoutRes.json();
            assert.equal(timeoutRes.status, 504);
            assert.equal(timeoutBody.status, "error");
            assertNoServiceRoleSent();
        });
    });

    it("aborts stalled response body consumption after headers arrive and returns sanitized 504", async () => {
        process.env.SUPABASE_TIMEOUT_MS = "50";
        let aborted = false;

        mockHandler = async (url, init) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ id: TEST_USER_ID });
            }
            return {
                ok: true,
                status: 200,
                text: () =>
                    new Promise((_resolve, reject) => {
                        init.signal.addEventListener(
                            "abort",
                            () => {
                                aborted = true;
                                reject(Object.assign(new Error(`body stall ${TEST_SERVICE_ROLE_KEY}`), { name: "AbortError" }));
                            },
                            { once: true }
                        );
                    })
            };
        };

        await withServer(async (base) => {
            const res = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            const body = await res.json();
            assert.equal(res.status, 504);
            assert.equal(body.status, "error");
            assert.equal(body.message, "Database request timed out.");
            assert.equal(aborted, true);
            assert.ok(!JSON.stringify(body).includes(TEST_SERVICE_ROLE_KEY));
            assertNoServiceRoleSent();
        });
    });

    it("rejects empty, HTML, object, and malformed PostgREST 200 responses with 502 while allowing valid [] and 404 semantics", async () => {
        let restResponseFactory = () => new Response("", { status: 200 });
        mockHandler = async (url) => {
            if (url.endsWith("/auth/v1/user")) {
                return jsonResponse({ id: TEST_USER_ID });
            }
            return restResponseFactory();
        };

        await withServer(async (base) => {
            // GET empty body -> 502
            restResponseFactory = () => new Response("", { status: 200 });
            let res = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            assert.equal(res.status, 502);

            // GET HTML body -> 502
            restResponseFactory = () =>
                new Response("<html><body>Bad Gateway</body></html>", {
                    status: 200,
                    headers: { "Content-Type": "text/html" }
                });
            res = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            assert.equal(res.status, 502);

            // GET JSON object instead of array -> 502
            restResponseFactory = () => jsonResponse({ id: TEST_APP_ID });
            res = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            assert.equal(res.status, 502);

            // GET valid [] -> 200 success
            restResponseFactory = () => jsonResponse([]);
            res = await fetch(`${base}/api/applications`, {
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            let body = await res.json();
            assert.equal(res.status, 200);
            assert.deepEqual(body, { status: "success", data: [] });

            // POST malformed representation (object, empty, invalid row) -> 502
            for (const factory of [
                () => new Response("", { status: 200 }),
                () => jsonResponse(sampleRow()),
                () => jsonResponse([{ ok: true }])
            ]) {
                restResponseFactory = factory;
                res = await fetch(`${base}/api/applications`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${TEST_JWT}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        service_id: "income-cert",
                        reference_no: "INC-2026-900",
                        submitted_at: "2026-12-20"
                    })
                });
                assert.equal(res.status, 502);
            }

            // PATCH malformed representation -> 502, valid [] -> 404
            for (const factory of [
                () => new Response("<html>err</html>", { status: 200 }),
                () => jsonResponse({ ok: true }),
                () => jsonResponse([{ id: "not-a-uuid" }])
            ]) {
                restResponseFactory = factory;
                res = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${TEST_JWT}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ stage: "verification" })
                });
                assert.equal(res.status, 502);
            }
            restResponseFactory = () => jsonResponse([]);
            res = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${TEST_JWT}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ stage: "verification" })
            });
            assert.equal(res.status, 404);

            // DELETE malformed representation -> 502, valid [] -> 404, valid [{id}] -> 200
            for (const factory of [
                () => new Response("", { status: 200 }),
                () => jsonResponse({ id: TEST_APP_ID }),
                () => jsonResponse([{ id: "bad-id" }])
            ]) {
                restResponseFactory = factory;
                res = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                    method: "DELETE",
                    headers: { Authorization: `Bearer ${TEST_JWT}` }
                });
                assert.equal(res.status, 502);
            }
            restResponseFactory = () => jsonResponse([]);
            res = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            assert.equal(res.status, 404);

            restResponseFactory = () => jsonResponse([{ id: TEST_APP_ID }]);
            res = await fetch(`${base}/api/applications/${TEST_APP_ID}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${TEST_JWT}` }
            });
            body = await res.json();
            assert.equal(res.status, 200);
            assert.deepEqual(body, {
                status: "success",
                data: { id: TEST_APP_ID, deleted: true }
            });
            assertNoServiceRoleSent();
        });
    });
});
