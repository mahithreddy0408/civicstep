const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { PassThrough } = require("node:stream");

async function loadSarvam() {
    return import("../../sarvam-ai/sarvam.mjs");
}

describe("sarvam-ai/sarvam.mjs unit tests", () => {
    beforeEach(async () => {
        const mod = await loadSarvam();
        mod.clearTranslationCache();
        process.env.SARVAM_MOCK = "false";
    });

    it("normalizes and validates the 11 supported locales (preserving od-IN)", async () => {
        const { SUPPORTED_LANGUAGES, normalizeLanguage } = await loadSarvam();
        assert.deepEqual(SUPPORTED_LANGUAGES, [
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
            "te-IN"
        ]);

        for (const code of SUPPORTED_LANGUAGES) {
            assert.equal(normalizeLanguage(code), code);
            assert.equal(normalizeLanguage(`  ${code}  `), code);
            assert.equal(normalizeLanguage(` ${code.toLowerCase()} `), code);
        }

        assert.equal(normalizeLanguage("or-IN"), null);
        assert.equal(normalizeLanguage("en-US"), null);
        assert.equal(normalizeLanguage("   "), null);
        assert.equal(normalizeLanguage(""), null);
        assert.equal(normalizeLanguage(null), null);
        assert.equal(normalizeLanguage(123), null);
    });

    it("evicts least-recently-used entries when translation cache exceeds maxEntries", async () => {
        const { translate, getTranslationCacheStats } = await loadSarvam();
        const calls = [];
        const translateFn = async ({ input, target_language_code }) => {
            calls.push(`${target_language_code}:${input}`);
            return { translated_text: `[${target_language_code}] ${input}` };
        };
        const opts = { maxEntries: 2, ttlMs: 60_000, now: () => 1_000, translateFn };

        await translate("one", "hi-IN", opts);
        await translate("two", "hi-IN", opts);
        // Touch "one" so "two" becomes the LRU entry
        await translate("one", "hi-IN", opts);
        assert.equal(calls.length, 2);

        await translate("three", "hi-IN", opts);
        assert.equal(getTranslationCacheStats().size, 2);

        // "one" should still be cached
        await translate("one", "hi-IN", opts);
        assert.equal(calls.length, 3);

        // "two" was evicted and must call provider again
        await translate("two", "hi-IN", opts);
        assert.equal(calls.length, 4);
    });

    it("expires cached translations after ttlMs", async () => {
        const { translate } = await loadSarvam();
        let currentTime = 1_000;
        let callCount = 0;
        const translateFn = async ({ input }) => {
            callCount += 1;
            return { translated_text: `tx-${callCount}-${input}` };
        };
        const opts = { maxEntries: 10, ttlMs: 500, now: () => currentTime, translateFn };

        assert.equal(await translate("hello", "ta-IN", opts), "tx-1-hello");
        currentTime = 1_499;
        assert.equal(await translate("hello", "ta-IN", opts), "tx-1-hello");
        assert.equal(callCount, 1);

        currentTime = 1_500;
        assert.equal(await translate("hello", "ta-IN", opts), "tx-2-hello");
        assert.equal(callCount, 2);
    });

    it("deduplicates concurrent requests and clears pending entries after success", async () => {
        const { translate, getTranslationCacheStats } = await loadSarvam();
        let callCount = 0;
        let resolveProvider;
        const translateFn = () =>
            new Promise((resolve) => {
                callCount += 1;
                resolveProvider = () => resolve({ translated_text: "namaste" });
            });
        const opts = { maxEntries: 10, ttlMs: 60_000, translateFn };

        const p1 = translate("hello", "hi-IN", opts);
        const p2 = translate("hello", "hi-IN", opts);
        const p3 = translate("hello", "hi-IN", opts);

        assert.equal(callCount, 1);
        assert.equal(getTranslationCacheStats().pending, 1);

        resolveProvider();
        const results = await Promise.all([p1, p2, p3]);
        assert.deepEqual(results, ["namaste", "namaste", "namaste"]);
        assert.equal(getTranslationCacheStats().pending, 0);
        assert.equal(getTranslationCacheStats().size, 1);
    });

    it("does not cache failed translations and removes pending entries so retries succeed", async () => {
        const { translate, getTranslationCacheStats } = await loadSarvam();
        let attempt = 0;
        const translateFn = async () => {
            attempt += 1;
            if (attempt === 1) {
                throw new Error("temporary provider failure");
            }
            return { translated_text: "recovered" };
        };
        const opts = { maxEntries: 10, ttlMs: 60_000, translateFn };

        await assert.rejects(translate("retry-me", "bn-IN", opts), /temporary provider failure/);
        assert.equal(getTranslationCacheStats().pending, 0);
        assert.equal(getTranslationCacheStats().size, 0);

        const second = await translate("retry-me", "bn-IN", opts);
        assert.equal(second, "recovered");
        assert.equal(attempt, 2);
    });

    it("handles prototype property names and colon-containing keys safely in translateUI", async () => {
        const { translateUI } = await loadSarvam();
        const translateFn = async ({ input, target_language_code }) => ({
            translated_text: `[${target_language_code}] ${input}`
        });
        const input = Object.create(null);
        input.__proto__ = "a:b";
        input.constructor = "build";
        input.toString = "text";

        const out = await translateUI(input, "  od-IN  ", { maxEntries: 10, ttlMs: 60_000, translateFn });
        assert.equal(Object.getPrototypeOf(out), null);
        assert.equal(out.__proto__, "[od-IN] a:b");
        assert.equal(out.constructor, "[od-IN] build");
        assert.equal(out.toString, "[od-IN] text");
    });

    it("destroys unconsumed fileStream safely on timeout without uncaught EventEmitter errors", async () => {
        const { transcribe, TranscriptionTimeoutError } = await loadSarvam();
        let uncaught = null;
        const onUncaught = (err) => {
            uncaught = err;
        };
        process.once("uncaughtException", onUncaught);

        try {
            const fakeStream = new PassThrough();
            await assert.rejects(
                transcribe("/tmp/unused.wav", {
                    timeoutMs: 40,
                    createReadStream: () => fakeStream,
                    transcribeFn: (_req, opts) =>
                        new Promise((_resolve, reject) => {
                            // Never attaches a consumer to fakeStream
                            opts.abortSignal.addEventListener(
                                "abort",
                                () => reject(opts.abortSignal.reason),
                                { once: true }
                            );
                        })
                }),
                (err) => err instanceof TranscriptionTimeoutError && err.code === "TRANSCRIPTION_TIMEOUT"
            );

            await new Promise((r) => setImmediate(r));
            assert.equal(uncaught, null, "destroying unconsumed stream must not throw uncaughtException");
            assert.equal(fakeStream.destroyed, true);
        } finally {
            process.removeListener("uncaughtException", onUncaught);
        }
    });

    it("destroys unconsumed fileStream safely on external cancellation and preserves exact reason", async () => {
        const { transcribe, TranscriptionTimeoutError } = await loadSarvam();
        const cancelReason = new Error("Client hung up");
        cancelReason.name = "AbortError";
        const controller = new AbortController();
        let uncaught = null;
        const onUncaught = (err) => {
            uncaught = err;
        };
        process.once("uncaughtException", onUncaught);

        try {
            const fakeStream = new PassThrough();
            await assert.rejects(
                transcribe("/tmp/unused.wav", {
                    timeoutMs: 60_000,
                    abortSignal: controller.signal,
                    createReadStream: () => fakeStream,
                    transcribeFn: (_req, opts) =>
                        new Promise((_resolve, reject) => {
                            opts.abortSignal.addEventListener(
                                "abort",
                                () => reject(opts.abortSignal.reason),
                                { once: true }
                            );
                            setImmediate(() => controller.abort(cancelReason));
                        })
                }),
                (err) => {
                    assert.equal(err, cancelReason);
                    assert.equal(err instanceof TranscriptionTimeoutError, false);
                    return true;
                }
            );

            await new Promise((r) => setImmediate(r));
            assert.equal(uncaught, null, "external abort must not trigger uncaughtException");
            assert.equal(fakeStream.destroyed, true);
        } finally {
            process.removeListener("uncaughtException", onUncaught);
        }
    });

    it("surfaces unrelated fileStream errors instead of swallowing them", async () => {
        const { transcribe } = await loadSarvam();
        const fakeStream = new PassThrough();
        const diskErr = Object.assign(new Error("Simulated disk read error"), { code: "EIO" });

        await assert.rejects(
            transcribe("/tmp/bad.wav", {
                timeoutMs: 5000,
                createReadStream: () => fakeStream,
                transcribeFn: async () => {
                    fakeStream.emit("error", diskErr);
                    return { transcript: "should not succeed" };
                }
            }),
            (err) => err === diskErr
        );
    });

    it("rejects late transcription result arriving after the overall deadline", async () => {
        const { transcribe, TranscriptionTimeoutError } = await loadSarvam();
        const fakeStream = new PassThrough();

        await assert.rejects(
            transcribe("/tmp/late-timeout.wav", {
                timeoutMs: 30,
                createReadStream: () => fakeStream,
                transcribeFn: (_req, opts) =>
                    new Promise((resolve) => {
                        opts.abortSignal.addEventListener(
                            "abort",
                            () => {
                                // Ignore abort and resolve successfully anyway after deadline
                                resolve({ transcript: "LATE_SHOULD_BE_REJECTED" });
                            },
                            { once: true }
                        );
                    })
            }),
            (err) => err instanceof TranscriptionTimeoutError && err.code === "TRANSCRIPTION_TIMEOUT"
        );

        assert.equal(fakeStream.destroyed, true);
    });

    it("rejects late transcription result when external AbortSignal fired before resolution", async () => {
        const { transcribe, TranscriptionTimeoutError } = await loadSarvam();
        const fakeStream = new PassThrough();
        const controller = new AbortController();
        const cancelReason = new Error("Client disconnected before result");
        cancelReason.name = "AbortError";

        await assert.rejects(
            transcribe("/tmp/late-cancel.wav", {
                timeoutMs: 60_000,
                abortSignal: controller.signal,
                createReadStream: () => fakeStream,
                transcribeFn: (_req, opts) =>
                    new Promise((resolve) => {
                        opts.abortSignal.addEventListener(
                            "abort",
                            () => {
                                // Resolve successfully after external cancellation
                                resolve({ transcript: "CANCELLED_SHOULD_BE_REJECTED" });
                            },
                            { once: true }
                        );
                        setImmediate(() => controller.abort(cancelReason));
                    })
            }),
            (err) => {
                assert.equal(err, cancelReason);
                assert.equal(err instanceof TranscriptionTimeoutError, false);
                return true;
            }
        );

        assert.equal(fakeStream.destroyed, true);
    });

    it("returns normal transcription result when provider settles before deadline", async () => {
        const { transcribe } = await loadSarvam();
        const fakeStream = new PassThrough();

        const result = await transcribe("/tmp/on-time.wav", {
            timeoutMs: 5000,
            createReadStream: () => fakeStream,
            transcribeFn: async () => ({ transcript: "On time transcript" })
        });

        assert.equal(result, "On time transcript");
        assert.equal(fakeStream.destroyed, true);
    });

    it("replays complete identical audio bytes on sarvamai@1.1.25 HTTP 503 -> 200 retry", async () => {
        const { transcribe } = await loadSarvam();
        const origFetch = globalThis.fetch;
        const origKey = process.env.SARVAM_API_KEY;
        const tmpFile = path.join(os.tmpdir(), `civicstep-retry-replay-${Date.now()}.wav`);

        // Non-uniform 64 KB binary payload so any truncation/corruption changes the SHA-256 hash
        const originalBytes = Buffer.alloc(64 * 1024);
        for (let i = 0; i < originalBytes.length; i += 1) {
            originalBytes[i] = (i * 31 + 17) & 0xff;
        }
        const originalHash = crypto.createHash("sha256").update(originalBytes).digest("hex");
        await fs.writeFile(tmpFile, originalBytes);

        const attempts = [];
        process.env.SARVAM_API_KEY = "dummy-key-no-credits";

        globalThis.fetch = async (url, init = {}) => {
            assert.ok(String(url).includes("/speech-to-text"));
            // Fully serialize and re-parse multipart FormData via Request/Response like Undici does
            const reqClone = new Request(url, {
                method: init.method,
                headers: init.headers,
                body: init.body,
                duplex: init.duplex
            });
            const form = await reqClone.formData();
            const file = form.get("file");
            assert.ok(file, "multipart request must contain file field");
            const consumedBytes = Buffer.from(await file.arrayBuffer());
            const hash = crypto.createHash("sha256").update(consumedBytes).digest("hex");
            attempts.push({
                attempt: attempts.length + 1,
                filename: file.name,
                byteLength: consumedBytes.length,
                hash,
                model: form.get("model"),
                mode: form.get("mode")
            });

            if (attempts.length === 1) {
                return new Response(JSON.stringify({ error: "temporary unavailable" }), {
                    status: 503,
                    headers: { "Content-Type": "application/json" }
                });
            }

            return new Response(JSON.stringify({ transcript: "Retry replay verified" }), {
                status: 200,
                headers: { "Content-Type": "application/json" }
            });
        };

        try {
            const transcript = await transcribe(tmpFile, { timeoutMs: 5000 });
            assert.equal(transcript, "Retry replay verified");
            assert.equal(attempts.length, 2);

            for (const a of attempts) {
                assert.equal(a.byteLength, originalBytes.length);
                assert.equal(a.hash, originalHash);
                assert.equal(a.model, "saaras:v4");
                assert.equal(a.mode, "transcribe");
                assert.equal(a.filename, path.basename(tmpFile));
            }
            assert.equal(attempts[0].hash, attempts[1].hash);
        } finally {
            globalThis.fetch = origFetch;
            if (origKey === undefined) {
                delete process.env.SARVAM_API_KEY;
            } else {
                process.env.SARVAM_API_KEY = origKey;
            }
            await fs.unlink(tmpFile).catch(() => {});
        }
    });

    it("protects pending translation entry ownership across cache reset and overlapping requests", async () => {
        const { translate, clearTranslationCache, getTranslationCacheStats } = await loadSarvam();
        const resolvers = [];
        let callCount = 0;

        const translateFn = () =>
            new Promise((resolve, reject) => {
                callCount += 1;
                resolvers.push({ resolve, reject, attempt: callCount });
            });
        const opts = { maxEntries: 10, ttlMs: 60_000, translateFn };

        // Start request A
        const reqA = translate("overlap", "hi-IN", opts);
        assert.equal(callCount, 1);
        assert.equal(getTranslationCacheStats().pending, 1);

        // Reset cache & start request B for the same key
        clearTranslationCache();
        assert.equal(getTranslationCacheStats().pending, 0);

        const reqB = translate("overlap", "hi-IN", opts);
        assert.equal(callCount, 2);
        assert.equal(getTranslationCacheStats().pending, 1);

        // Request A completes (stale) — must NOT delete B's pending entry or pollute cache
        resolvers[0].resolve({ translated_text: "stale-A" });
        assert.equal(await reqA, "stale-A");
        assert.equal(getTranslationCacheStats().pending, 1, "stale request A must not delete B's pending entry");
        assert.equal(getTranslationCacheStats().size, 0, "stale request A must not repopulate reset cache");

        // Request C arrives while B is still pending — must deduplicate onto B
        const reqC = translate("overlap", "hi-IN", opts);
        assert.equal(callCount, 2, "request C must reuse B's pending promise");

        resolvers[1].resolve({ translated_text: "fresh-B" });
        assert.deepEqual(await Promise.all([reqB, reqC]), ["fresh-B", "fresh-B"]);
        assert.equal(getTranslationCacheStats().pending, 0);
        assert.equal(getTranslationCacheStats().size, 1);

        // Failure variant: stale request A failing must NOT delete newer request B's pending entry
        clearTranslationCache();
        resolvers.length = 0;
        const failA = translate("overlap-fail", "ta-IN", opts);
        clearTranslationCache();
        const okB = translate("overlap-fail", "ta-IN", opts);
        resolvers[0].reject(new Error("stale failure"));
        await assert.rejects(failA, /stale failure/);
        assert.equal(getTranslationCacheStats().pending, 1);
        resolvers[1].resolve({ translated_text: "ok-B" });
        assert.equal(await okB, "ok-B");
        assert.equal(getTranslationCacheStats().pending, 0);
    });

    it("cancels cleanly during upload preparation without calling fetch", async () => {
        const { transcribe, TranscriptionTimeoutError } = await loadSarvam();
        const origFetch = globalThis.fetch;
        const origKey = process.env.SARVAM_API_KEY;
        let fetchCalled = false;
        const controller = new AbortController();
        const cancelReason = Object.assign(new Error("Cancelled during upload prep"), {
            name: "AbortError"
        });
        const slowStream = new PassThrough();

        process.env.SARVAM_API_KEY = "dummy-key-no-credits";
        globalThis.fetch = async () => {
            fetchCalled = true;
            throw new Error("fetch must not be called");
        };

        try {
            const p = transcribe("/tmp/slow-prep.wav", {
                timeoutMs: 60_000,
                abortSignal: controller.signal,
                createReadStream: () => slowStream
            });
            setImmediate(() => controller.abort(cancelReason));

            await assert.rejects(p, (err) => {
                assert.equal(err, cancelReason);
                assert.equal(err instanceof TranscriptionTimeoutError, false);
                return true;
            });
            assert.equal(fetchCalled, false);
            assert.equal(slowStream.destroyed, true);
        } finally {
            globalThis.fetch = origFetch;
            if (origKey === undefined) delete process.env.SARVAM_API_KEY;
            else process.env.SARVAM_API_KEY = origKey;
        }
    });

    it("cancels cleanly during provider fetch and cleans up stream", async () => {
        const { transcribe, TranscriptionTimeoutError } = await loadSarvam();
        const origFetch = globalThis.fetch;
        const origKey = process.env.SARVAM_API_KEY;
        const controller = new AbortController();
        const cancelReason = Object.assign(new Error("Cancelled during fetch"), {
            name: "AbortError"
        });
        const stream = new PassThrough();
        stream.end(Buffer.from("RIFF-audio"));
        let sdkSignalAborted = false;

        process.env.SARVAM_API_KEY = "dummy-key-no-credits";
        globalThis.fetch = async (_url, init = {}) =>
            new Promise((_resolve, reject) => {
                const onAbort = () => {
                    sdkSignalAborted = true;
                    reject(init.signal.reason || new DOMException("Aborted", "AbortError"));
                };
                if (init.signal?.aborted) return onAbort();
                init.signal?.addEventListener("abort", onAbort, { once: true });
                setImmediate(() => controller.abort(cancelReason));
            });

        try {
            await assert.rejects(
                transcribe("/tmp/mid-fetch.wav", {
                    timeoutMs: 60_000,
                    abortSignal: controller.signal,
                    createReadStream: () => stream
                }),
                (err) => {
                    assert.equal(err, cancelReason);
                    assert.equal(err instanceof TranscriptionTimeoutError, false);
                    return true;
                }
            );
            assert.equal(sdkSignalAborted, true);
            assert.equal(stream.destroyed, true);
        } finally {
            globalThis.fetch = origFetch;
            if (origKey === undefined) delete process.env.SARVAM_API_KEY;
            else process.env.SARVAM_API_KEY = origKey;
        }
    });

    it("cancels cleanly during retry backoff sleep without running attempt 2", async () => {
        const { transcribe, TranscriptionTimeoutError } = await loadSarvam();
        const origFetch = globalThis.fetch;
        const origKey = process.env.SARVAM_API_KEY;
        const controller = new AbortController();
        const cancelReason = Object.assign(new Error("Cancelled during backoff"), {
            name: "AbortError"
        });
        const stream = new PassThrough();
        stream.end(Buffer.from("RIFF-audio"));
        let attempts = 0;

        process.env.SARVAM_API_KEY = "dummy-key-no-credits";
        globalThis.fetch = async () => {
            attempts += 1;
            // Trigger abort right after 503 enters requestWithRetries backoff sleep (30s Retry-After)
            setTimeout(() => controller.abort(cancelReason), 25);
            return new Response(JSON.stringify({ error: "retry later" }), {
                status: 503,
                headers: { "Content-Type": "application/json", "Retry-After": "30" }
            });
        };

        try {
            const start = Date.now();
            await assert.rejects(
                transcribe("/tmp/backoff.wav", {
                    timeoutMs: 60_000,
                    abortSignal: controller.signal,
                    createReadStream: () => stream
                }),
                (err) => {
                    assert.equal(err, cancelReason);
                    assert.equal(err instanceof TranscriptionTimeoutError, false);
                    return true;
                }
            );
            const elapsedMs = Date.now() - start;
            assert.equal(attempts, 1, "attempt 2 must not execute after cancel during backoff");
            assert.ok(elapsedMs < 2000, `backoff sleep must abort promptly, got ${elapsedMs}ms`);
            assert.equal(stream.destroyed, true);
        } finally {
            globalThis.fetch = origFetch;
            if (origKey === undefined) delete process.env.SARVAM_API_KEY;
            else process.env.SARVAM_API_KEY = origKey;
        }
    });

    it("times out during Retry-After: 30 backoff without external cancellation or attempt 2", async () => {
        const { transcribe, TranscriptionTimeoutError } = await loadSarvam();
        const origFetch = globalThis.fetch;
        const origKey = process.env.SARVAM_API_KEY;
        const stream = new PassThrough();
        stream.end(Buffer.from("RIFF-audio"));
        let attempts = 0;

        process.env.SARVAM_API_KEY = "dummy-key-no-credits";
        globalThis.fetch = async () => {
            attempts += 1;
            return new Response(JSON.stringify({ error: "service unavailable" }), {
                status: 503,
                headers: { "Content-Type": "application/json", "Retry-After": "30" }
            });
        };

        try {
            const start = Date.now();
            await assert.rejects(
                transcribe("/tmp/backoff-timeout.wav", {
                    timeoutMs: 80,
                    createReadStream: () => stream
                }),
                (err) => {
                    assert.ok(err instanceof TranscriptionTimeoutError);
                    assert.equal(err.code, "TRANSCRIPTION_TIMEOUT");
                    assert.equal(err.statusCode, 504);
                    return true;
                }
            );
            const elapsedMs = Date.now() - start;
            assert.equal(attempts, 1, "must not issue a second provider request after timeout");
            assert.ok(elapsedMs < 2000, `overall deadline must abort Retry-After: 30 sleep, got ${elapsedMs}ms`);
            assert.equal(stream.destroyed, true, "audio stream must be cleaned up on timeout");
        } finally {
            globalThis.fetch = origFetch;
            if (origKey === undefined) delete process.env.SARVAM_API_KEY;
            else process.env.SARVAM_API_KEY = origKey;
        }
    });
});
