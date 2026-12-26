const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");
const { StringDecoder } = require("node:string_decoder");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");

const repoRoot = path.resolve(__dirname, "..", "..");
const serverEntryPath = path.join(repoRoot, "backend", "server.js");
const uploadDir = path.join(os.tmpdir(), "civicstep-audio");
const preloadPath = path.join(__dirname, "helpers", "mock-ffprobe-preload.js");

const WINDOWS_ABSOLUTE_PATH_RE = /(?:^|[\s"'=(:,;])[A-Za-z]:\\/;

function findWindowsAbsolutePath(value, seen = new Set()) {
    if (typeof value === "string") {
        return WINDOWS_ABSOLUTE_PATH_RE.test(value) ? value : null;
    }
    if (value && typeof value === "object") {
        if (seen.has(value)) return null;
        seen.add(value);
        for (const item of Object.values(value)) {
            const match = findWindowsAbsolutePath(item, seen);
            if (match !== null) return match;
        }
    }
    return null;
}

function assertNoWindowsAbsolutePath(payload, context = "API response") {
    const leaked = findWindowsAbsolutePath(payload);
    assert.equal(leaked, null, `Unexpected Windows absolute path leaked in ${context}: ${leaked}`);
}

async function assertFileRemoved(filePath) {
    await assert.rejects(
        fs.access(filePath),
        (err) => err && err.code === "ENOENT",
        `Expected uploaded file to be removed: ${filePath}`
    );
}

async function waitForServer(url, childState, childExit, timeoutMs = 5000) {
    const deadline = Date.now() + timeoutMs;
    while (true) {
        if (childState.spawnError) {
            throw new Error(`Server failed to spawn: ${childState.spawnError.code || childState.spawnError.message}`);
        }
        if (childState.exited) {
            throw new Error(
                `Server exited early before becoming ready (code=${childState.exitCode}, signal=${childState.signal})`
            );
        }

        const remainingMs = deadline - Date.now();
        if (remainingMs <= 0) {
            throw new Error("Server did not start in time");
        }

        const reqAbort = new AbortController();
        const timer = setTimeout(() => reqAbort.abort(), remainingMs);
        try {
            const outcome = await Promise.race([
                fetch(url, { signal: reqAbort.signal }).then(
                    (res) => ({ kind: "response", res }),
                    (err) => ({ kind: "error", err })
                ),
                childExit.then((info) => ({ kind: "exit", info }))
            ]);

            if (outcome.kind === "exit") {
                throw new Error(
                    `Server exited early before becoming ready (code=${outcome.info.exitCode}, signal=${outcome.info.signal})`
                );
            }
            if (outcome.kind === "response" && outcome.res.ok) {
                return;
            }
            if (childState.exited) {
                throw new Error(
                    `Server exited early before becoming ready (code=${childState.exitCode}, signal=${childState.signal})`
                );
            }
            if (Date.now() >= deadline) {
                throw new Error("Server did not start in time");
            }
        } finally {
            clearTimeout(timer);
            reqAbort.abort();
        }

        const sleepMs = Math.min(40, deadline - Date.now());
        if (sleepMs <= 0) {
            throw new Error("Server did not start in time");
        }
        await new Promise((r) => setTimeout(r, sleepMs));
    }
}

function createEventLineParser(onEvent) {
    const decoder = new StringDecoder("utf8");
    let pending = "";

    const handleLine = (rawLine) => {
        const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
        if (line.startsWith("PROBE_EVENT=")) {
            onEvent(JSON.parse(line.slice("PROBE_EVENT=".length)));
        }
    };

    return {
        push(chunk) {
            pending += decoder.write(chunk);
            let idx;
            while ((idx = pending.indexOf("\n")) !== -1) {
                const line = pending.slice(0, idx);
                pending = pending.slice(idx + 1);
                handleLine(line);
            }
        },
        flush() {
            pending += decoder.end();
            if (pending.length > 0) {
                const remainder = pending;
                pending = "";
                handleLine(remainder);
            }
        }
    };
}

function spawnTrackedServer({ port, probeMode, envExtra = {} }) {
    const startupToken = crypto.randomUUID();
    const env = {
        ...process.env,
        PORT: String(port),
        SARVAM_MOCK: "true",
        MOCK_FFPROBE_MODE: probeMode,
        FFPROBE_PATH: "C:\\mock\\secret\\ffprobe.exe",
        TEST_STARTUP_TOKEN: startupToken,
        ...envExtra
    };
    if (!Object.prototype.hasOwnProperty.call(envExtra, "SARVAM_API_KEY")) {
        delete env.SARVAM_API_KEY;
    }

    const child = spawn(process.execPath, ["-r", preloadPath, serverEntryPath], {
        cwd: repoRoot,
        env,
        stdio: ["ignore", "pipe", "pipe"]
    });

    const childState = {
        exited: false,
        exitCode: null,
        signal: null,
        spawnError: null
    };

    // Register error and close immediately after spawn so early exit can never race
    const childExit = new Promise((resolve) => {
        const settle = () => {
            childState.exited = true;
            resolve({ exitCode: childState.exitCode, signal: childState.signal, spawnError: childState.spawnError });
        };
        child.once("error", (err) => {
            childState.spawnError = err;
            if (child.pid == null) {
                settle();
            }
        });
        child.once("close", (code, signal) => {
            childState.exitCode = code;
            childState.signal = signal;
            settle();
        });
    });

    return { child, childState, childExit, startupToken };
}

async function withServer(
    {
        port,
        probeMode,
        envExtra = {},
        startupTimeoutMs = 5000,
        readyTimeoutMs = Math.max(startupTimeoutMs, 5000),
        cleanupTimeoutMs = 5000,
        onChildState
    },
    fn
) {
    const base = `http://127.0.0.1:${port}`;
    const { child, childState, childExit, startupToken } = spawnTrackedServer({ port, probeMode, envExtra });
    if (onChildState) {
        onChildState({ child, childState, childExit });
    }

    const events = [];
    const openedFiles = new Set();
    const unlinkedFiles = new Set();
    const waiters = [];
    let expectedUploadCount = 0;
    let stderr = "";

    const notify = () => {
        for (let i = waiters.length - 1; i >= 0; i -= 1) {
            const w = waiters[i];
            const match = events.find(w.predicate);
            if (match) {
                waiters.splice(i, 1);
                w.resolve(match);
            }
        }
    };

    const waitForEvent = (predicate, timeoutMs = 5000) => {
        const fnPred = typeof predicate === "string" ? (e) => e.event === predicate : predicate;
        const existing = events.find(fnPred);
        if (existing) return Promise.resolve(existing);
        return new Promise((resolve, reject) => {
            let settled = false;
            const cleanup = () => {
                clearTimeout(timer);
                const idx = waiters.indexOf(entry);
                if (idx !== -1) waiters.splice(idx, 1);
            };
            const timer = setTimeout(() => {
                if (settled) return;
                settled = true;
                cleanup();
                reject(new Error("Timed out waiting for probe event"));
            }, timeoutMs);
            const entry = {
                predicate: fnPred,
                resolve: (evt) => {
                    if (settled) return;
                    settled = true;
                    cleanup();
                    resolve(evt);
                },
                reject: (err) => {
                    if (settled) return;
                    settled = true;
                    cleanup();
                    reject(err);
                }
            };
            waiters.push(entry);
            childExit.then((info) => {
                if (settled) return;
                const foundAfterExit = events.find(fnPred);
                if (foundAfterExit) {
                    entry.resolve(foundAfterExit);
                    return;
                }
                entry.reject(
                    new Error(
                        `Server exited before expected event arrived (code=${info.exitCode}, signal=${info.signal})`
                    )
                );
            });
        });
    };

    const parser = createEventLineParser((evt) => {
        events.push(evt);
        if (evt.event === "file_opened" && evt.filePath) {
            openedFiles.add(evt.filePath);
        }
        if (evt.event === "probe_start" && evt.filePath) {
            openedFiles.add(evt.filePath);
        }
        if (evt.event === "file_unlinked" && evt.filePath && evt.existsAfter === false) {
            unlinkedFiles.add(evt.filePath);
        }
        notify();
    });

    child.stdout.on("data", (d) => parser.push(d));
    child.stdout.on("end", () => parser.flush());
    child.stderr.on("data", (d) => {
        stderr += d.toString();
    });

    let hasTestError = false;
    try {
        // Require PID + unique startup token handshake so an unrelated server on the same port cannot pass.
        // Keep the probe-event wait independent from startupTimeoutMs so process spawn time on Windows
        // does not expire before /api/health is polled against startupTimeoutMs.
        await waitForEvent(
            (e) =>
                e.event === "server_ready" &&
                e.pid === child.pid &&
                e.token === startupToken &&
                e.port === port,
            readyTimeoutMs
        );
        await waitForServer(`${base}/api/health`, childState, childExit, startupTimeoutMs);
        return await fn(base, {
            getEvents: () => events.slice(),
            getStderr: () => stderr,
            waitForEvent,
            getOpenedFiles: () => Array.from(openedFiles),
            recordOpenedFile: (filePath) => openedFiles.add(filePath),
            expectUploads: (count = 1) => {
                expectedUploadCount += count;
            },
            childState,
            childExit
        });
    } catch (err) {
        hasTestError = true;
        throw err;
    } finally {
        let cleanupError = null;
        try {
            if (expectedUploadCount > 0 && openedFiles.size < expectedUploadCount) {
                await waitForEvent(() => openedFiles.size >= expectedUploadCount, cleanupTimeoutMs);
            }
            // Always verify every tracked file, even if the server exited early
            for (const filePath of openedFiles) {
                if (!unlinkedFiles.has(filePath)) {
                    await waitForEvent(
                        (e) =>
                            e.event === "file_unlinked" &&
                            e.filePath === filePath &&
                            e.existsAfter === false,
                        cleanupTimeoutMs
                    );
                }
                await assertFileRemoved(filePath);
            }
        } catch (err) {
            cleanupError = err;
        } finally {
            if (!childState.exited) {
                try {
                    child.kill("SIGTERM");
                } catch {
                    // process may already have exited
                }
                const forceKill = setTimeout(() => {
                    if (!childState.exited) {
                        try {
                            child.kill("SIGKILL");
                        } catch {
                            // ignore
                        }
                    }
                }, 500);
                forceKill.unref?.();
                try {
                    await childExit;
                } finally {
                    clearTimeout(forceKill);
                }
            } else {
                await childExit;
            }
        }

        if (cleanupError && !hasTestError) {
            throw cleanupError;
        }
    }
}

function makeAudioForm(mime = "audio/wav", filename = "sample.wav", bytes = "fake-audio-data") {
    const form = new FormData();
    form.append("audio", new Blob([Buffer.from(bytes)], { type: mime }), filename);
    return form;
}

describe("CivicStep backend HTTP integration (mocked FFprobe & Sarvam)", () => {
    it("detects leaked escaped Windows absolute paths inside parsed JSON responses", () => {
        const safe = JSON.parse(JSON.stringify({ status: "error", message: "Audio inspection timed out." }));
        assertNoWindowsAbsolutePath(safe, "safe response");

        const leakedRaw = JSON.stringify({
            status: "error",
            nested: { detail: "spawn C:\\mock\\secret\\ffprobe.exe ENOENT" }
        });
        // Confirm why raw unescaped substring checks miss JSON-escaped backslashes
        assert.equal(leakedRaw.includes("C:\\mock"), false);
        assert.throws(
            () => assertNoWindowsAbsolutePath(JSON.parse(leakedRaw), "leaked response"),
            /Unexpected Windows absolute path leaked/
        );
    });

    it("parses split PROBE_EVENT JSON lines across chunk boundaries including inside strings", () => {
        const received = [];
        const parser = createEventLineParser((evt) => received.push(evt));
        const msg = 'PROBE_EVENT={"event":"probe_start","filePath":"/tmp/aud';
        const msg2 = 'io.wav","note":"ok"}\nPROBE_EVENT={"event":"final_no_nl"}';
        parser.push(Buffer.from(msg));
        assert.equal(received.length, 0, "must not parse incomplete line");
        parser.push(Buffer.from(msg2));
        assert.equal(received.length, 1);
        assert.equal(received[0].filePath, "/tmp/audio.wav");
        parser.flush();
        assert.equal(received.length, 2);
        assert.equal(received[1].event, "final_no_nl");
    });

    it("fails promptly when server exits early during startup and resolves childExit cleanly", async () => {
        let tracked = null;
        const start = Date.now();
        await assert.rejects(
            withServer(
                {
                    port: 3312,
                    probeMode: "valid_10s",
                    envExtra: { MOCK_EARLY_EXIT_CODE: "42" },
                    onChildState: (state) => {
                        tracked = state;
                    }
                },
                async () => {
                    assert.fail("fn must not execute when server exits early");
                }
            ),
            (err) => {
                assert.match(err.message, /exited (?:early )?before/i);
                assert.match(err.message, /code=42/);
                return true;
            }
        );
        const elapsedMs = Date.now() - start;
        assert.ok(elapsedMs < 2000, `expected early failure without waiting 5s timeout, got ${elapsedMs}ms`);
        assert.ok(tracked && tracked.childState.exited === true);
        const exitInfo = await tracked.childExit;
        assert.equal(exitInfo.exitCode, 42);
    });

    it("fails startup when another server already occupies the selected port", async () => {
        const occupiedPort = 3322;
        const impostor = http.createServer((req, res) => {
            if (req.url === "/api/health") {
                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ status: "success", message: "CivicStep backend is running!" }));
                return;
            }
            res.writeHead(404);
            res.end();
        });
        // Bind without host (matching app.listen(PORT)) so EADDRINUSE triggers reliably on Windows dual-stack
        await new Promise((resolve) => impostor.listen(occupiedPort, resolve));

        let tracked = null;
        try {
            await assert.rejects(
                withServer(
                    {
                        port: occupiedPort,
                        probeMode: "valid_10s",
                        startupTimeoutMs: 2000,
                        onChildState: (state) => {
                            tracked = state;
                        }
                    },
                    async () => {
                        assert.fail("must not accept health response from an unrelated server");
                    }
                ),
                /Server exited before expected event arrived/
            );
            assert.equal(tracked.childState.exited, true);
        } finally {
            await new Promise((resolve) => impostor.close(resolve));
        }
    });

    it("enforces startup deadline when /api/health hangs and still terminates child process", async () => {
        let tracked = null;
        const start = Date.now();
        await assert.rejects(
            withServer(
                {
                    port: 3320,
                    probeMode: "valid_10s",
                    startupTimeoutMs: 250,
                    envExtra: { MOCK_DELAY_HEALTH_MS: "60000" },
                    onChildState: (state) => {
                        tracked = state;
                    }
                },
                async () => {
                    assert.fail("fn must not execute when health check hangs past deadline");
                }
            ),
            /Server did not start in time/
        );
        const elapsedMs = Date.now() - start;
        assert.ok(elapsedMs < 2000, `expected bounded startup deadline, got ${elapsedMs}ms`);
        assert.equal(tracked.childState.exited, true, "child process must be terminated on health timeout");
    });

    it("fails cleanup verification when an expected upload never emits file_opened", async () => {
        let tracked = null;
        await assert.rejects(
            withServer(
                {
                    port: 3321,
                    probeMode: "valid_10s",
                    cleanupTimeoutMs: 120,
                    onChildState: (state) => {
                        tracked = state;
                    }
                },
                async (_base, ctx) => {
                    // Simulate missing stdout event after an upload request
                    ctx.expectUploads(1);
                }
            ),
            /Timed out waiting for probe event/
        );
        assert.equal(tracked.childState.exited, true, "child process must be killed when expected file_opened is missing");
    });

    it("always kills the server child even if cleanup verification fails, preserving original error", async () => {
        // Case A: test body throws AND cleanup verification times out -> original error preserved, child killed
        let trackedA = null;
        const originalError = new Error("original assertion failure");
        await assert.rejects(
            withServer(
                {
                    port: 3313,
                    probeMode: "valid_10s",
                    cleanupTimeoutMs: 120,
                    onChildState: (state) => {
                        trackedA = state;
                    }
                },
                async (_base, ctx) => {
                    ctx.recordOpenedFile(path.join(uploadDir, "never-unlinked-sentinel.wav"));
                    throw originalError;
                }
            ),
            (err) => err === originalError
        );
        assert.equal(trackedA.childState.exited, true, "child process must be terminated on test + cleanup failure");

        // Case B: test body succeeds AND cleanup verification times out -> cleanup error thrown, child killed
        let trackedB = null;
        await assert.rejects(
            withServer(
                {
                    port: 3314,
                    probeMode: "valid_10s",
                    cleanupTimeoutMs: 120,
                    onChildState: (state) => {
                        trackedB = state;
                    }
                },
                async (_base, ctx) => {
                    ctx.recordOpenedFile(path.join(uploadDir, "never-unlinked-sentinel-2.wav"));
                }
            ),
            /Timed out waiting for probe event/
        );
        assert.equal(trackedB.childState.exited, true, "child process must be terminated on cleanup failure");
    });

    it("requests owner-only permissions (0700 dir, wx 0600 file) for uploads", async () => {
        await withServer(
            { port: 3300, probeMode: "valid_10s", envExtra: { MOCK_SPLIT_EVENT_JSON: "true" } },
            async (base, ctx) => {
                const res = await fetch(`${base}/api/voice/transcribe`, {
                    method: "POST",
                    body: makeAudioForm("audio/wav", "secure.wav")
                });
                assert.equal(res.status, 200);

                const mkdirEvt = await ctx.waitForEvent("dir_mkdir");
                assert.equal(mkdirEvt.mode, 0o700);
                const openEvt = await ctx.waitForEvent("file_opened");
                assert.equal(openEvt.flags, "wx");
                assert.equal(openEvt.mode, 0o600);
            }
        );
    });

    it(
        "enforces 0700 directory and 0600 uploaded file mode on POSIX",
        { skip: process.platform === "win32" },
        async () => {
            await withServer({ port: 3311, probeMode: "valid_10s" }, async (base, ctx) => {
                const res = await fetch(`${base}/api/voice/transcribe`, {
                    method: "POST",
                    body: makeAudioForm("audio/wav", "posix.wav")
                });
                assert.equal(res.status, 200);

                const dirStat = await fs.stat(uploadDir);
                assert.equal(dirStat.mode & 0o777, 0o700);

                const probeEvt = await ctx.waitForEvent("probe_start");
                assert.equal(probeEvt.fileMode, 0o600);
            });
        }
    );

    it("returns sanitized 504 when Sarvam transcription never completes and cleans up after settlement", async () => {
        const dummyKey = "dummy-sarvam-key-never-leak-123";
        await withServer(
            {
                port: 3315,
                probeMode: "valid_10s",
                envExtra: {
                    SARVAM_MOCK: "false",
                    SARVAM_API_KEY: dummyKey,
                    MOCK_SARVAM_MODE: "hang",
                    SARVAM_TRANSCRIBE_TIMEOUT_MS: "250"
                }
            },
            async (base, ctx) => {
                const res = await fetch(`${base}/api/voice/transcribe`, {
                    method: "POST",
                    body: makeAudioForm("audio/wav", "hung-provider.wav")
                });
                const raw = await res.text();
                const body = JSON.parse(raw);

                assert.equal(res.status, 504);
                assert.equal(body.status, "error");
                assert.equal(body.message, "Transcription timed out.");
                assert.equal(raw.includes(dummyKey), false);
                assert.equal(raw.includes("api.sarvam.ai"), false);
                assert.equal(raw.includes("civicstep-audio"), false);
                assert.equal(ctx.getStderr().includes(dummyKey), false);

                const openEvt = await ctx.waitForEvent("file_opened");
                await ctx.waitForEvent(
                    (e) => e.event === "file_unlinked" && e.filePath === openEvt.filePath
                );
                const events = ctx.getEvents();
                const abortedIdx = events.findIndex((e) => e.event === "sarvam_aborted");
                const settlingIdx = events.findIndex((e) => e.event === "sarvam_settling");
                const unlinkIdx = events.findIndex(
                    (e) => e.event === "file_unlinked" && e.filePath === openEvt.filePath
                );

                assert.ok(abortedIdx !== -1, "Sarvam fetch AbortSignal must fire on timeout");
                assert.ok(settlingIdx > abortedIdx, "provider settlement must follow abort");
                assert.ok(unlinkIdx > settlingIdx, "temp file must remain until provider settles");
                await assertFileRemoved(openEvt.filePath);
            }
        );
    });

    it("bounds total Sarvam duration across retryable 503 Retry-After responses", async () => {
        const dummyKey = "dummy-sarvam-key-retry-456";
        await withServer(
            {
                port: 3316,
                probeMode: "valid_10s",
                envExtra: {
                    SARVAM_MOCK: "false",
                    SARVAM_API_KEY: dummyKey,
                    MOCK_SARVAM_MODE: "retry_503",
                    SARVAM_TRANSCRIBE_TIMEOUT_MS: "250"
                }
            },
            async (base, ctx) => {
                const start = Date.now();
                const res = await fetch(`${base}/api/voice/transcribe`, {
                    method: "POST",
                    body: makeAudioForm("audio/wav", "retry-503.wav")
                });
                const elapsedMs = Date.now() - start;
                const raw = await res.text();
                const body = JSON.parse(raw);

                assert.equal(res.status, 504);
                assert.equal(body.message, "Transcription timed out.");
                assert.equal(raw.includes(dummyKey), false);
                assert.equal(raw.includes("503"), false);
                assert.ok(elapsedMs < 3000, `expected retry sleep to abort at deadline, got ${elapsedMs}ms`);
                assert.equal(ctx.getStderr().includes(dummyKey), false);
            }
        );
    });

    it("normalizes supported locales and rejects unsupported languages with 400", async () => {
        await withServer({ port: 3317, probeMode: "valid_10s" }, async (base) => {
            // Whitespace + lowercase canonicalized to canonical locale (preserving od-IN)
            for (const [input, expected] of [
                ["  hi-in  ", "hi-IN"],
                [" od-IN ", "od-IN"],
                ["te-IN", "te-IN"]
            ]) {
                const res = await fetch(`${base}/api/assistant/translate-ui`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ labels: { hello: "Hello" }, language: input })
                });
                assert.equal(res.status, 200);
                const body = await res.json();
                assert.equal(body.data.hello, `[${expected}] Hello`);
            }

            // Invalid locales rejected on both translate-ui and speak
            for (const invalid of ["or-IN", "en-US", "fr-FR", "   ", 123]) {
                const tr = await fetch(`${base}/api/assistant/translate-ui`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ labels: { hello: "Hello" }, language: invalid })
                });
                assert.equal(tr.status, 400, `translate-ui should reject ${String(invalid)}`);

                const sp = await fetch(`${base}/api/voice/speak`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ text: "Hello", language: invalid })
                });
                assert.equal(sp.status, 400, `speak should reject ${String(invalid)}`);
            }

            const validSpeak = await fetch(`${base}/api/voice/speak`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: "Hello", language: "  OD-in  " })
            });
            assert.equal(validSpeak.status, 200);
        });
    });

    it("rate-limits paid endpoints and does not blindly trust spoofed X-Forwarded-For", async () => {
        await withServer(
            {
                port: 3318,
                probeMode: "valid_10s",
                envExtra: { RATE_LIMIT_WINDOW_MS: "60000", RATE_LIMIT_MAX_REQUESTS: "2" }
            },
            async (base) => {
                const r1 = await fetch(`${base}/api/assistant/chat`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Forwarded-For": "203.0.113.1"
                    },
                    body: JSON.stringify({ message: "one" })
                });
                assert.equal(r1.status, 200);
                assert.equal(r1.headers.get("x-ratelimit-limit"), "2");
                assert.equal(r1.headers.get("x-ratelimit-remaining"), "1");

                const r2 = await fetch(`${base}/api/assistant/chat`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Forwarded-For": "203.0.113.2"
                    },
                    body: JSON.stringify({ message: "two" })
                });
                assert.equal(r2.status, 200);

                // Spoofing a new X-Forwarded-For IP must NOT bypass limit when TRUST_PROXY is unset
                const r3 = await fetch(`${base}/api/assistant/chat`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Forwarded-For": "203.0.113.3"
                    },
                    body: JSON.stringify({ message: "three" })
                });
                assert.equal(r3.status, 429);
                assert.ok(Number(r3.headers.get("retry-after")) >= 1);

                // Health endpoint remains unthrottled
                const health = await fetch(`${base}/api/health`);
                assert.equal(health.status, 200);
            }
        );
    });

    it("aborts active Multer upload on client disconnect and removes the exact partial file", async () => {
        await withServer({ port: 3319, probeMode: "valid_10s" }, async (base, ctx) => {
            const boundary = "----MidUploadAbortBoundary";
            const req = http.request({
                hostname: "127.0.0.1",
                port: 3319,
                path: "/api/voice/transcribe",
                method: "POST",
                headers: {
                    "Content-Type": `multipart/form-data; boundary=${boundary}`
                }
            });
            req.on("error", () => {}); // expected on client destroy

            req.write(
                [
                    `--${boundary}`,
                    'Content-Disposition: form-data; name="audio"; filename="mid-upload.wav"',
                    "Content-Type: audio/wav",
                    "",
                    ""
                ].join("\r\n")
            );
            req.write(Buffer.alloc(16 * 1024, 0x41));

            const openEvt = await ctx.waitForEvent("file_opened");
            const activeFile = openEvt.filePath;

            // Abort mid-upload before closing multipart boundary
            req.destroy();

            const unlinkEvt = await ctx.waitForEvent(
                (e) => e.event === "file_unlinked" && e.filePath === activeFile && e.existsAfter === false
            );
            assert.equal(unlinkEvt.existsAfter, false);
            await assertFileRemoved(activeFile);

            // Server stays healthy for subsequent requests
            const afterRes = await fetch(`${base}/api/voice/transcribe`, {
                method: "POST",
                body: makeAudioForm("audio/wav", "after-cancel.wav")
            });
            assert.equal(afterRes.status, 200);
        });
    });

    it("serves health, chat, translate-ui (with prototype keys), speak, and transcribe", async () => {
        await withServer({ port: 3301, probeMode: "valid_10s" }, async (base) => {
            const health = await fetch(`${base}/api/health`);
            assert.equal(health.status, 200);

            const chat = await fetch(`${base}/api/assistant/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: "Hello" })
            });
            assert.equal(chat.status, 200);
            assert.equal((await chat.json()).data.reply, "Mock answer to: Hello");

            const translateRes = await fetch(`${base}/api/assistant/translate-ui`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: '{"labels":{"__proto__":"Home","constructor":"Build","toString":"Text"},"language":"hi-IN"}'
            });
            assert.equal(translateRes.status, 200);
            const parsedTranslate = JSON.parse(await translateRes.text());
            assert.equal(Object.hasOwn(parsedTranslate.data, "__proto__"), true);
            assert.equal(parsedTranslate.data["__proto__"], "[hi-IN] Home");
            assert.equal(parsedTranslate.data.constructor, "[hi-IN] Build");
            assert.equal(parsedTranslate.data.toString, "[hi-IN] Text");

            const speak = await fetch(`${base}/api/voice/speak`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: "Hi", language: "en-IN" })
            });
            assert.equal(speak.status, 200);
            assert.equal((await speak.json()).data.audioBase64, "");

            for (const [mime, file] of [
                ["audio/wav", "a.wav"],
                ["audio/mpeg", "a.mp3"],
                ["audio/mp4", "a.m4a"],
                ["audio/ogg", "a.ogg"],
                ["audio/webm", "a.webm"]
            ]) {
                const res = await fetch(`${base}/api/voice/transcribe`, {
                    method: "POST",
                    body: makeAudioForm(mime, file)
                });
                assert.equal(res.status, 200, `expected 200 for ${mime}`);
                assert.equal((await res.json()).data.transcript, "Mock transcript");
            }

            const badLabels = await fetch(`${base}/api/assistant/translate-ui`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ labels: { a: 42 }, language: "hi-IN" })
            });
            assert.equal(badLabels.status, 400);

            const badJson = await fetch(`${base}/api/assistant/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: "{ bad"
            });
            assert.equal(badJson.status, 400);

            const bigJson = await fetch(`${base}/api/assistant/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: "a".repeat(120 * 1024) })
            });
            assert.equal(bigJson.status, 413);

            const badCharset = await fetch(`${base}/api/assistant/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json; charset=iso-8859-1" },
                body: JSON.stringify({ message: "Hi" })
            });
            assert.equal(badCharset.status, 415);
        });
    });

    it("handles durationless WebM (<=30s -> 200, >30s -> 400) and removes exact temp files", async () => {
        await withServer({ port: 3302, probeMode: "webm_packets_12s" }, async (base, ctx) => {
            ctx.expectUploads(1);
            const res = await fetch(`${base}/api/voice/transcribe`, {
                method: "POST",
                body: makeAudioForm("audio/webm", "rec.webm")
            });
            assert.equal(res.status, 200);
        });
        await withServer({ port: 3303, probeMode: "webm_packets_35s" }, async (base, ctx) => {
            ctx.expectUploads(1);
            const res = await fetch(`${base}/api/voice/transcribe`, {
                method: "POST",
                body: makeAudioForm("audio/webm", "long.webm")
            });
            assert.equal(res.status, 400);
            assert.equal((await res.json()).message, "Audio duration exceeds the 30-second limit.");
        });
    });

    it("rejects missing audio stream, corrupt files, and unverifiable WebM with 422", async () => {
        for (const [port, mode] of [
            [3304, "no_audio_stream"],
            [3305, "corrupt"],
            [3306, "unverifiable_webm"]
        ]) {
            await withServer({ port, probeMode: mode }, async (base, ctx) => {
                ctx.expectUploads(1);
                const res = await fetch(`${base}/api/voice/transcribe`, {
                    method: "POST",
                    body: makeAudioForm("audio/webm", "bad.webm")
                });
                const body = await res.json();
                assert.equal(res.status, 422, `${mode} expected 422`);
                assert.equal(
                    body.message,
                    "Unable to verify audio duration. Please upload a supported audio format."
                );
            });
        }
    });

    it("rejects audio exceeding 30s with 400 and cleans exact temp file", async () => {
        await withServer({ port: 3307, probeMode: "over_30s" }, async (base, ctx) => {
            ctx.expectUploads(1);
            const res = await fetch(`${base}/api/voice/transcribe`, {
                method: "POST",
                body: makeAudioForm("audio/mp4", "long.m4a")
            });
            const raw = await res.text();
            const body = JSON.parse(raw);
            assert.equal(res.status, 400);
            assert.equal(body.message, "Audio duration exceeds the 30-second limit.");
            assert.equal(raw.includes("ffprobe"), false);
        });
    });

    it("returns 504 on FFprobe timeout, keeps active file until exit, then deletes that exact file", async () => {
        await withServer(
            { port: 3308, probeMode: "hang", envExtra: { FFPROBE_TIMEOUT_MS: "200" } },
            async (base, ctx) => {
                const res = await fetch(`${base}/api/voice/transcribe`, {
                    method: "POST",
                    body: makeAudioForm("audio/wav", "slow.wav")
                });
                const raw = await res.text();
                const body = JSON.parse(raw);
                assert.equal(res.status, 504);
                assert.equal(body.message, "Audio inspection timed out.");
                assert.equal(raw.includes("ffprobe"), false);
                assertNoWindowsAbsolutePath(body, "FFprobe timeout response");
                assert.equal(raw.includes("civicstep-audio"), false);

                const startEvt = await ctx.waitForEvent("probe_start");
                const beforeCloseEvt = await ctx.waitForEvent(
                    (e) => e.event === "before_close" && e.filePath === startEvt.filePath
                );
                assert.equal(beforeCloseEvt.fileExists, true, "active uploaded file must exist until ffprobe exits");

                const unlinkEvt = await ctx.waitForEvent(
                    (e) => e.event === "file_unlinked" && e.filePath === startEvt.filePath
                );
                assert.equal(unlinkEvt.existsAfter, false);
                await assertFileRemoved(startEvt.filePath);
            }
        );
    });

    it("kills FFprobe on client cancellation, waits for exit, and deletes that exact active file", async () => {
        await withServer(
            { port: 3309, probeMode: "hang", envExtra: { FFPROBE_TIMEOUT_MS: "60000" } },
            async (base, ctx) => {
                const clientAbort = new AbortController();
                const reqPromise = fetch(`${base}/api/voice/transcribe`, {
                    method: "POST",
                    body: makeAudioForm("audio/wav", "cancel.wav"),
                    signal: clientAbort.signal
                });

                const startEvt = await ctx.waitForEvent("probe_start");
                assert.equal(startEvt.fileExists, true);
                const activeFile = startEvt.filePath;

                clientAbort.abort();
                await assert.rejects(reqPromise);

                const killedEvt = await ctx.waitForEvent(
                    (e) => e.event === "probe_killed" && e.filePath === activeFile
                );
                assert.equal(killedEvt.sig, "SIGTERM");

                const beforeCloseEvt = await ctx.waitForEvent(
                    (e) => e.event === "before_close" && e.filePath === activeFile
                );
                assert.equal(beforeCloseEvt.fileExists, true, "active file must still exist before ffprobe closes");

                const unlinkEvt = await ctx.waitForEvent(
                    (e) => e.event === "file_unlinked" && e.filePath === activeFile
                );
                assert.equal(unlinkEvt.existsAfter, false);
                await assertFileRemoved(activeFile);
            }
        );
    });

    it("returns 500 when FFprobe executable is missing without leaking local paths", async () => {
        await withServer({ port: 3310, probeMode: "enoent" }, async (base, ctx) => {
            ctx.expectUploads(1);
            const res = await fetch(`${base}/api/voice/transcribe`, {
                method: "POST",
                body: makeAudioForm("audio/wav", "a.wav")
            });
            const raw = await res.text();
            const body = JSON.parse(raw);
            assert.equal(res.status, 500);
            assert.equal(body.message, "Audio validation failed.");
            assertNoWindowsAbsolutePath(body, "missing FFprobe response");
            assert.equal(raw.includes("mock"), false);
            assert.equal(raw.includes("ffprobe"), false);
            assert.equal(raw.includes("ENOENT"), false);

            const errEvt = await ctx.waitForEvent("probe_error");
            const closeEvt = await ctx.waitForEvent(
                (e) => e.event === "before_close" && e.filePath === errEvt.filePath
            );
            const unlinkEvt = await ctx.waitForEvent(
                (e) => e.event === "file_unlinked" && e.filePath === errEvt.filePath
            );
            const events = ctx.getEvents();
            const errIdx = events.indexOf(errEvt);
            const closeIdx = events.indexOf(closeEvt);
            const unlinkIdx = events.indexOf(unlinkEvt);

            assert.equal(errEvt.code, "ENOENT");
            assert.ok(closeIdx > errIdx, "close event must follow spawn error event");
            assert.equal(closeEvt.fileExists, true, "active file must remain until close fires");
            assert.ok(unlinkIdx > closeIdx, "temp file must be unlinked after close");
            await assertFileRemoved(errEvt.filePath);
        });
    });

    it("enforces exact-origin CORS allowlist, OPTIONS preflight, and preserves API routes", async () => {
        await withServer(
            {
                port: 3321,
                probeMode: "valid_10s",
                envExtra: {
                    SARVAM_MOCK: "true",
                    CORS_ALLOWED_ORIGINS: "https://preview-civicstep.vercel.app/, *"
                }
            },
            async (base) => {
                // Allowed default origin (localhost:5173)
                const localRes = await fetch(`${base}/api/health`, {
                    headers: { Origin: "http://localhost:5173" }
                });
                assert.equal(localRes.status, 200);
                assert.equal(localRes.headers.get("access-control-allow-origin"), "http://localhost:5173");
                assert.equal(localRes.headers.get("vary"), "Origin");

                // Allowed default origin (production Vercel) and env preview origin (trailing slash trimmed)
                for (const origin of [
                    "https://civicstep-v1.vercel.app",
                    "https://preview-civicstep.vercel.app"
                ]) {
                    const res = await fetch(`${base}/api/health`, { headers: { Origin: origin } });
                    assert.equal(res.status, 200);
                    assert.equal(res.headers.get("access-control-allow-origin"), origin);
                    assert.equal(res.headers.get("vary"), "Origin");
                }

                // Disallowed origin and wildcard entry are never echoed
                for (const badOrigin of ["https://evil.example", "*"]) {
                    const res = await fetch(`${base}/api/health`, { headers: { Origin: badOrigin } });
                    assert.equal(res.status, 200);
                    assert.equal(res.headers.get("access-control-allow-origin"), null);
                }

                // Allowed OPTIONS preflight
                const preflightOk = await fetch(`${base}/api/assistant/chat`, {
                    method: "OPTIONS",
                    headers: {
                        Origin: "http://localhost:5173",
                        "Access-Control-Request-Method": "POST",
                        "Access-Control-Request-Headers": "Content-Type, Authorization"
                    }
                });
                assert.equal(preflightOk.status, 204);
                assert.equal(preflightOk.headers.get("access-control-allow-origin"), "http://localhost:5173");
                assert.match(preflightOk.headers.get("access-control-allow-headers") || "", /Content-Type/i);
                assert.match(preflightOk.headers.get("access-control-allow-headers") || "", /Authorization/i);
                assert.match(preflightOk.headers.get("access-control-allow-methods") || "", /POST/i);

                // Disallowed OPTIONS preflight
                const preflightBad = await fetch(`${base}/api/assistant/chat`, {
                    method: "OPTIONS",
                    headers: {
                        Origin: "https://evil.example",
                        "Access-Control-Request-Method": "POST"
                    }
                });
                assert.equal(preflightBad.status, 403);
                assert.equal(preflightBad.headers.get("access-control-allow-origin"), null);

                // Existing API routes remain functional with allowed Origin
                const chatRes = await fetch(`${base}/api/assistant/chat`, {
                    method: "POST",
                    headers: {
                        Origin: "http://localhost:5173",
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ message: "Hello" })
                });
                const chatBody = await chatRes.json();
                assert.equal(chatRes.status, 200);
                assert.equal(chatRes.headers.get("access-control-allow-origin"), "http://localhost:5173");
                assert.equal(chatBody.status, "success");
                assert.equal(chatBody.data.reply, "Mock answer to: Hello");

                const speakRes = await fetch(`${base}/api/voice/speak`, {
                    method: "POST",
                    headers: {
                        Origin: "http://localhost:5173",
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ text: "Namaste", language: "hi-IN" })
                });
                const speakBody = await speakRes.json();
                assert.equal(speakRes.status, 200);
                assert.equal(speakRes.headers.get("access-control-allow-origin"), "http://localhost:5173");
                assert.equal(speakBody.status, "success");
                assert.equal(typeof speakBody.data.audioBase64, "string");

                // Eligibility check endpoint (valid, partial/insufficient_info, invalid)
                const eligRes = await fetch(`${base}/api/eligibility/check`, {
                    method: "POST",
                    headers: {
                        Origin: "http://localhost:5173",
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ role: "student", income: "low_income", area: "rural" })
                });
                const eligBody = await eligRes.json();
                assert.equal(eligRes.status, 200);
                assert.equal(eligRes.headers.get("access-control-allow-origin"), "http://localhost:5173");
                assert.equal(eligBody.status, "success");
                assert.equal(eligBody.data.isDemoEstimate, true);
                assert.match(eligBody.data.disclaimer, /official portal/i);
                assert.equal(eligBody.data.results.find((r) => r.id === "sch-nsp").status, "likely_match");

                const eligPartial = await fetch(`${base}/api/eligibility/check`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ role: "student" })
                });
                const eligPartialBody = await eligPartial.json();
                assert.equal(eligPartial.status, 200);
                assert.equal(eligPartialBody.data.results.find((r) => r.id === "sch-nsp").status, "insufficient_info");

                const eligBad = await fetch(`${base}/api/eligibility/check`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ role: "invalid_role", extra: true })
                });
                const eligBadBody = await eligBad.json();
                assert.equal(eligBad.status, 400);
                assert.equal(eligBadBody.status, "error");

                // Rejects audio uploads exceeding the 4 MB serverless-safe limit
                const oversized = Buffer.alloc(4 * 1024 * 1024 + 1, 0);
                const oversizedForm = new FormData();
                oversizedForm.append(
                    "audio",
                    new Blob([oversized], { type: "audio/wav" }),
                    "too-large.wav"
                );
                const bigRes = await fetch(`${base}/api/voice/transcribe`, {
                    method: "POST",
                    body: oversizedForm
                });
                const bigBody = await bigRes.json();
                assert.equal(bigRes.status, 413);
                assert.equal(bigBody.status, "error");
                assert.equal(bigBody.message, "Audio file exceeds the 4 MB limit.");
            }
        );
    });
});
