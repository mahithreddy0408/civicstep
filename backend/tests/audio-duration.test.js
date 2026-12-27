const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");

const {
    getAudioDurationSeconds,
    getFfprobeBinary,
    AudioProbeTimeoutError,
    AudioProbeError
} = require("../audio-duration");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

function createFakeSpawn(handler) {
    const calls = [];
    const spawnFn = (binary, args, options) => {
        assert.equal(options.shell, false, "ffprobe must never run through a shell");
        const child = new EventEmitter();
        child.pid = 12345;
        child.stdout = new PassThrough();
        child.stderr = new PassThrough();
        child.killedSignals = [];

        const record = { binary, args, options, child, closed: false };
        calls.push(record);

        child.kill = (sig = "SIGTERM") => {
            child.killedSignals.push(sig);
            if (record.onKill) {
                record.onKill(sig);
            }
            return true;
        };

        const emitClose = (code) => {
            if (record.closed) return;
            record.closed = true;
            child.stdout.end();
            child.stderr.end();
            child.emit("close", code);
        };

        setImmediate(() => {
            handler({ binary, args, child, record, emitClose, callIndex: calls.length - 1 });
        });

        return child;
    };

    return { spawnFn, calls };
}

describe("getAudioDurationSeconds (FFprobe wrapper)", () => {
    it("reads valid duration metadata for WAV, MP3, MP4/M4A, Ogg and WebM", async () => {
        const cases = [
            { ext: "wav", mime: "audio/wav", duration: "12.345000", expected: 12.345 },
            { ext: "mp3", mime: "audio/mpeg", duration: "18.5", expected: 18.5 },
            { ext: "m4a", mime: "audio/mp4", duration: "24.125", expected: 24.125 },
            { ext: "ogg", mime: "audio/ogg", duration: "9.75", expected: 9.75 },
            { ext: "webm", mime: "audio/webm", duration: "29.99", expected: 29.99 }
        ];

        for (const tc of cases) {
            const { spawnFn, calls } = createFakeSpawn(({ child, emitClose }) => {
                child.stdout.write(
                    JSON.stringify({
                        streams: [{ codec_type: "audio", duration: tc.duration }],
                        format: { duration: tc.duration }
                    })
                );
                emitClose(0);
            });

            const result = await getAudioDurationSeconds(`/tmp/test.${tc.ext}`, tc.mime, {
                ffprobePath: "ffprobe",
                spawn: spawnFn
            });

            assert.equal(result, tc.expected);
            assert.equal(calls.length, 1);
            assert.equal(calls[0].binary, "ffprobe");
            assert.equal(calls[0].args.includes(`/tmp/test.${tc.ext}`), true);
        }
    });

    it("falls back to stream duration when format.duration is N/A", async () => {
        const { spawnFn } = createFakeSpawn(({ child, emitClose }) => {
            child.stdout.write(
                JSON.stringify({
                    streams: [{ codec_type: "audio", duration: "14.2" }],
                    format: { duration: "N/A" }
                })
            );
            emitClose(0);
        });

        const result = await getAudioDurationSeconds("/tmp/stream.m4a", "audio/mp4", {
            spawn: spawnFn
        });
        assert.equal(result, 14.2);
    });

    it("inspects packets for durationless WebM (<= 30s)", async () => {
        const { spawnFn, calls } = createFakeSpawn(({ child, emitClose, callIndex }) => {
            if (callIndex === 0) {
                child.stdout.write(
                    JSON.stringify({
                        streams: [{ index: 0, codec_type: "audio", duration: "N/A" }],
                        format: { duration: "N/A" }
                    })
                );
                emitClose(0);
                return;
            }
            // 3-column packet CSV fallback across all audio streams: includes negative preroll
            child.stdout.write("0,-0.007,0.020\n0,0.000,0.020\n0,5.000,0.020\n0,12.480,0.020\n");
            emitClose(0);
        });

        const result = await getAudioDurationSeconds("/tmp/mediarecorder.webm", "audio/webm", {
            maxSeconds: 30,
            spawn: spawnFn
        });
        assert.equal(calls.length, 2);
        const selIdx = calls[1].args.indexOf("-select_streams");
        assert.equal(calls[1].args[selIdx + 1], "a", "must inspect ALL audio streams, not only a:0");
        assert.ok(result !== null && Math.abs(result - 12.507) < 0.001, `got ${result}`);
    });

    it("stops packet scan early and kills ffprobe when durationless WebM exceeds 30s", async () => {
        const { spawnFn, calls } = createFakeSpawn(({ child, record, emitClose, callIndex }) => {
            if (callIndex === 0) {
                child.stdout.write(
                    JSON.stringify({
                        streams: [{ index: 0, codec_type: "audio", duration: "N/A" }],
                        format: { duration: "N/A" }
                    })
                );
                emitClose(0);
                return;
            }
            record.onKill = () => {
                setTimeout(() => emitClose(null), 20);
            };
            child.stdout.write("0,0.000,0.020\n0,31.500,0.020\n");
            // Intentionally keep process open until killed to verify early stop
        });

        const result = await getAudioDurationSeconds("/tmp/long.webm", "audio/webm", {
            maxSeconds: 30,
            timeoutMs: 2000,
            spawn: spawnFn
        });

        assert.ok(result !== null && result > 30, `expected > 30, got ${result}`);
        assert.equal(calls.length, 2);
        assert.ok(calls[1].child.killedSignals.length >= 1, "expected ffprobe to be killed early");
        assert.equal(calls[1].closed, true, "expected close before resolving");
    });

    it("returns null for missing PTS packet lines instead of coercing empty string to 0", async () => {
        const { spawnFn } = createFakeSpawn(({ child, emitClose, callIndex }) => {
            if (callIndex === 0) {
                child.stdout.write(
                    JSON.stringify({
                        streams: [{ index: 0, codec_type: "audio", duration: "N/A" }],
                        format: { duration: "N/A" }
                    })
                );
                emitClose(0);
                return;
            }
            child.stdout.write("0,,0.020\n0,N/A,0.020\n");
            emitClose(0);
        });

        const result = await getAudioDurationSeconds("/tmp/bad-packets.webm", "audio/webm", {
            spawn: spawnFn
        });
        assert.equal(result, null);
    });

    it("rejects incomplete final packet timing near 30s (never treats missing duration as 0)", async () => {
        const { spawnFn } = createFakeSpawn(({ child, emitClose, callIndex }) => {
            if (callIndex === 0) {
                child.stdout.write(
                    JSON.stringify({
                        streams: [{ index: 0, codec_type: "audio", duration: "N/A" }],
                        format: { duration: "N/A" }
                    })
                );
                emitClose(0);
                return;
            }
            // Preceding packets are valid, final packet at 29.950s has unknown duration N/A
            child.stdout.write("0,0.000,0.020\n0,15.000,0.020\n0,29.950,N/A\n");
            emitClose(0);
        });

        const result = await getAudioDurationSeconds("/tmp/incomplete-tail.webm", "audio/webm", {
            maxSeconds: 30,
            spawn: spawnFn
        });
        assert.equal(result, null, "incomplete final packet timing near 30s must be unverifiable");
    });

    it("rejects multi-stream audio when stream 0 is 10s and stream 1 is 60s", async () => {
        // Case A: declared in Stage 1 metadata (even if format.duration lies and says 10s)
        {
            const { spawnFn } = createFakeSpawn(({ child, emitClose }) => {
                child.stdout.write(
                    JSON.stringify({
                        streams: [
                            { index: 0, codec_type: "audio", duration: "10.0" },
                            { index: 1, codec_type: "audio", duration: "60.0" }
                        ],
                        format: { duration: "10.0" }
                    })
                );
                emitClose(0);
            });

            const result = await getAudioDurationSeconds("/tmp/multi-meta.m4a", "audio/mp4", {
                maxSeconds: 30,
                spawn: spawnFn
            });
            assert.equal(result, 60);
        }

        // Case B: durationless WebM with interleaved packets where stream 0 is 10s and stream 1 is 60s
        {
            const { spawnFn, calls } = createFakeSpawn(({ child, record, emitClose, callIndex }) => {
                if (callIndex === 0) {
                    child.stdout.write(
                        JSON.stringify({
                            streams: [
                                { index: 0, codec_type: "audio", duration: "N/A" },
                                { index: 1, codec_type: "audio", duration: "N/A" }
                            ],
                            format: { duration: "N/A" }
                        })
                    );
                    emitClose(0);
                    return;
                }
                record.onKill = () => setImmediate(() => emitClose(null));
                child.stdout.write(
                    "0,0.000,0.020\n1,0.000,0.020\n0,10.000,0.020\n1,60.000,0.020\n"
                );
            });

            const result = await getAudioDurationSeconds("/tmp/multi-interleaved.webm", "audio/webm", {
                maxSeconds: 30,
                spawn: spawnFn
            });
            assert.ok(result !== null && result > 30, `expected > 30 for secondary stream, got ${result}`);
            assert.equal(calls.length, 2);
        }
    });

    it("returns null when a secondary audio stream has missing or unverifiable timing", async () => {
        const { spawnFn } = createFakeSpawn(({ child, emitClose, callIndex }) => {
            if (callIndex === 0) {
                child.stdout.write(
                    JSON.stringify({
                        streams: [
                            { index: 0, codec_type: "audio", duration: "10.0" },
                            { index: 1, codec_type: "audio", duration: "N/A" }
                        ],
                        format: { duration: "10.0" }
                    })
                );
                emitClose(0);
                return;
            }
            // Packet pass only reports stream 0; stream 1 timing is missing
            child.stdout.write("0,0.000,0.020\n0,10.000,0.020\n");
            emitClose(0);
        });

        const result = await getAudioDurationSeconds("/tmp/multi-missing.webm", "audio/webm", {
            maxSeconds: 30,
            spawn: spawnFn
        });
        assert.equal(result, null, "missing secondary stream timing must fail closed");
    });

    it("returns null when no audio stream exists", async () => {
        const { spawnFn, calls } = createFakeSpawn(({ child, emitClose }) => {
            child.stdout.write(
                JSON.stringify({
                    streams: [{ codec_type: "video", duration: "10.0" }],
                    format: { duration: "10.0" }
                })
            );
            emitClose(0);
        });

        const result = await getAudioDurationSeconds("/tmp/video-only.mp4", "audio/mp4", {
            spawn: spawnFn
        });
        assert.equal(result, null);
        assert.equal(calls.length, 1, "must not run packet fallback without an audio stream");
    });

    it("returns null for corrupt files, non-zero exit, invalid JSON, or non-finite values", async () => {
        const badOutputs = [
            { code: 1, out: "" },
            { code: 0, out: "not-json" },
            { code: 0, out: JSON.stringify({ streams: [{ codec_type: "audio" }], format: { duration: "0" } }) },
            { code: 0, out: JSON.stringify({ streams: [{ codec_type: "audio" }], format: { duration: "-3" } }) },
            { code: 0, out: JSON.stringify({ streams: [{ codec_type: "audio" }], format: { duration: "Infinity" } }) }
        ];

        for (const tc of badOutputs) {
            const { spawnFn } = createFakeSpawn(({ child, emitClose, callIndex }) => {
                if (callIndex === 0) {
                    child.stdout.write(tc.out);
                }
                emitClose(tc.code);
            });

            const result = await getAudioDurationSeconds("/tmp/corrupt.wav", "audio/wav", {
                spawn: spawnFn
            });
            assert.equal(result, null);
        }
    });

    it("kills oversized metadata stdout and returns null safely", async () => {
        const { spawnFn, calls } = createFakeSpawn(({ child, record, emitClose }) => {
            record.onKill = () => setImmediate(() => emitClose(null));
            child.stdout.write("x".repeat(70 * 1024));
        });

        const result = await getAudioDurationSeconds("/tmp/huge-meta.mp3", "audio/mpeg", {
            spawn: spawnFn
        });
        assert.equal(result, null);
        assert.ok(calls[0].child.killedSignals.length >= 1);
        assert.equal(calls[0].closed, true);
    });

    it("kills ffprobe on timeout, waits for close, and throws AudioProbeTimeoutError", async () => {
        let closedAtResolve = false;
        const { spawnFn, calls } = createFakeSpawn(({ record, emitClose }) => {
            record.onKill = () => {
                setTimeout(() => {
                    closedAtResolve = true;
                    emitClose(null);
                }, 40);
            };
        });

        await assert.rejects(
            getAudioDurationSeconds("/tmp/hang.wav", "audio/wav", {
                timeoutMs: 80,
                spawn: spawnFn
            }),
            (err) => err instanceof AudioProbeTimeoutError && err.code === "AUDIO_PROBE_TIMEOUT"
        );

        assert.ok(calls[0].child.killedSignals.includes("SIGTERM"));
        assert.equal(closedAtResolve, true, "must wait for child close before rejecting");
    });

    it("kills ffprobe on AbortSignal cancellation and waits for close", async () => {
        const controller = new AbortController();
        const cancelReason = new Error("Client cancelled probe");
        cancelReason.name = "AbortError";
        cancelReason.code = "CLIENT_CANCELLED";
        let closedBeforeReject = false;

        const { spawnFn, calls } = createFakeSpawn(({ record, emitClose }) => {
            record.onKill = () => {
                setImmediate(() => {
                    closedBeforeReject = true;
                    emitClose(null);
                });
            };
            // Abort deterministically once the subprocess is running (no race with timeout)
            controller.abort(cancelReason);
        });

        await assert.rejects(
            getAudioDurationSeconds("/tmp/cancel.wav", "audio/wav", {
                timeoutMs: 60_000,
                abortSignal: controller.signal,
                spawn: spawnFn
            }),
            (err) => {
                assert.equal(err, cancelReason, "must reject with the exact abort reason, not timeout");
                assert.equal(err instanceof AudioProbeTimeoutError, false);
                return true;
            }
        );

        assert.ok(calls[0].child.killedSignals.includes("SIGTERM"));
        assert.equal(closedBeforeReject, true, "must wait for child close before rejecting");
    });

    it("preserves exact falsy AbortSignal reasons (false, 0, empty string, null) pre-aborted and mid-flight", async () => {
        const falsyReasons = [false, 0, "", null];

        for (const reason of falsyReasons) {
            // Case A: pre-aborted before runFfprobe starts
            const preController = new AbortController();
            preController.abort(reason);
            let preCaught;
            let preRejected = false;
            try {
                await getAudioDurationSeconds("/tmp/pre-falsy.wav", "audio/wav", {
                    timeoutMs: 60_000,
                    abortSignal: preController.signal,
                    spawn: createFakeSpawn(() => {
                        assert.fail("must not spawn when already aborted");
                    }).spawnFn
                });
            } catch (err) {
                preRejected = true;
                preCaught = err;
            }
            assert.equal(preRejected, true, `pre-aborted falsy reason ${String(reason)} must reject`);
            assert.equal(Object.is(preCaught, reason), true, `expected exact reason ${String(reason)}`);

            // Case B: aborted mid-flight after spawn
            const midController = new AbortController();
            let closedBeforeReject = false;
            const { spawnFn, calls } = createFakeSpawn(({ record, emitClose }) => {
                record.onKill = () => {
                    setImmediate(() => {
                        closedBeforeReject = true;
                        emitClose(null);
                    });
                };
                midController.abort(reason);
            });

            let midCaught;
            let midRejected = false;
            try {
                await getAudioDurationSeconds("/tmp/mid-falsy.wav", "audio/wav", {
                    timeoutMs: 60_000,
                    abortSignal: midController.signal,
                    spawn: spawnFn
                });
            } catch (err) {
                midRejected = true;
                midCaught = err;
            }
            assert.equal(midRejected, true, `mid-flight falsy reason ${String(reason)} must reject`);
            assert.equal(Object.is(midCaught, reason), true, `expected exact reason ${String(reason)}`);
            assert.ok(calls[0].child.killedSignals.includes("SIGTERM"));
            assert.equal(closedBeforeReject, true, "must wait for child close before rejecting");
        }
    });

    it("parses JSON metadata split across multiple chunks including inside JSON strings", async () => {
        const { spawnFn } = createFakeSpawn(({ child, emitClose }) => {
            const chunks = [
                '{"streams":[{"codec_type":"aud',
                'io","duration":"12.3',
                '45"}],"format":{"durat',
                'ion":"12.345"}}'
            ];
            for (const c of chunks) {
                child.stdout.write(c);
            }
            emitClose(0);
        });

        const result = await getAudioDurationSeconds("/tmp/chunked.m4a", "audio/mp4", {
            spawn: spawnFn
        });
        assert.equal(result, 12.345);
    });

    it("buffers incomplete packet lines across chunks and flushes final line without trailing newline", async () => {
        const { spawnFn } = createFakeSpawn(({ child, emitClose, callIndex }) => {
            if (callIndex === 0) {
                child.stdout.write(
                    JSON.stringify({
                        streams: [{ codec_type: "audio", duration: "N/A" }],
                        format: { duration: "N/A" }
                    })
                );
                emitClose(0);
                return;
            }
            // Split right inside numbers/lines and omit final newline
            child.stdout.write("0,0.0");
            child.stdout.write("00,0.020\n0,4.");
            child.stdout.write("500,0.0");
            child.stdout.write("20\r\n0,11.980,0.020");
            emitClose(0);
        });

        const result = await getAudioDurationSeconds("/tmp/split-packets.webm", "audio/webm", {
            maxSeconds: 30,
            spawn: spawnFn
        });
        assert.ok(result !== null && Math.abs(result - 12.0) < 0.001, `got ${result}`);
    });

    it("kills packet fallback when an incomplete line without newline exceeds MAX_PACKET_LINE_BYTES", async () => {
        const { spawnFn, calls } = createFakeSpawn(({ child, record, emitClose, callIndex }) => {
            if (callIndex === 0) {
                child.stdout.write(
                    JSON.stringify({
                        streams: [{ codec_type: "audio", duration: "N/A" }],
                        format: { duration: "N/A" }
                    })
                );
                emitClose(0);
                return;
            }
            record.onKill = () => setImmediate(() => emitClose(null));
            child.stdout.write("1".repeat(5 * 1024));
        });

        const result = await getAudioDurationSeconds("/tmp/no-newline-flood.webm", "audio/webm", {
            spawn: spawnFn
        });
        assert.equal(result, null);
        assert.ok(calls[1].child.killedSignals.length >= 1);
        assert.equal(calls[1].closed, true);
    });

    it("throws AudioProbeError when ffprobe executable is missing (ENOENT) and handles error + close ordering", async () => {
        const order = [];
        const { spawnFn, calls } = createFakeSpawn(({ child, record }) => {
            const err = new Error("spawn /secret/path/ffprobe ENOENT");
            err.code = "ENOENT";
            child.pid = undefined;
            child.on("error", () => order.push("error"));
            child.on("close", () => order.push("close"));
            child.emit("error", err);
            setImmediate(() => {
                if (record.closed) return;
                record.closed = true;
                child.stdout.destroy();
                child.stderr.destroy();
                child.emit("close", -1);
            });
        });

        await assert.rejects(
            getAudioDurationSeconds("/tmp/audio.wav", "audio/wav", {
                ffprobePath: "/secret/path/ffprobe",
                spawn: spawnFn
            }),
            (err) =>
                err instanceof AudioProbeError &&
                err.code === "AUDIO_PROBE_ERROR" &&
                err.causeCode === "ENOENT" &&
                !err.message.includes("/secret/path")
        );

        assert.deepEqual(order, ["error", "close"]);
        assert.equal(calls[0].closed, true);
        assert.equal(calls[0].child.stdout.destroyed, true);
        assert.equal(calls[0].child.stderr.destroyed, true);
    });

    it("prefers explicit FFPROBE_PATH override, then bundled ffprobe, then PATH fallback", () => {
        const origEnv = process.env.FFPROBE_PATH;
        try {
            process.env.FFPROBE_PATH = "/custom/ffprobe";
            assert.equal(getFfprobeBinary(undefined, () => "/bundled/ffprobe"), "/custom/ffprobe");
            assert.equal(getFfprobeBinary("/override/ffprobe", () => "/bundled/ffprobe"), "/override/ffprobe");

            delete process.env.FFPROBE_PATH;
            assert.equal(getFfprobeBinary(undefined, () => "/bundled/ffprobe"), "/bundled/ffprobe");
            assert.equal(getFfprobeBinary(undefined, () => null), "ffprobe");

            const resolvedDefault = getFfprobeBinary();
            assert.ok(fs.existsSync(resolvedDefault), `bundled ffprobe missing at ${resolvedDefault}`);
        } finally {
            if (origEnv === undefined) {
                delete process.env.FFPROBE_PATH;
            } else {
                process.env.FFPROBE_PATH = origEnv;
            }
        }
    });

    it("probes a real 1-second WAV using the bundled ffprobe binary", async () => {
        const origEnv = process.env.FFPROBE_PATH;
        const sampleRate = 16000;
        const dataSize = sampleRate * 2;
        const wav = Buffer.alloc(44 + dataSize);
        wav.write("RIFF", 0);
        wav.writeUInt32LE(36 + dataSize, 4);
        wav.write("WAVE", 8);
        wav.write("fmt ", 12);
        wav.writeUInt32LE(16, 16);
        wav.writeUInt16LE(1, 20);
        wav.writeUInt16LE(1, 22);
        wav.writeUInt32LE(sampleRate, 24);
        wav.writeUInt32LE(sampleRate * 2, 28);
        wav.writeUInt16LE(2, 32);
        wav.writeUInt16LE(16, 34);
        wav.write("data", 36);
        wav.writeUInt32LE(dataSize, 40);

        const tmpWav = path.join(os.tmpdir(), `civicstep-ffprobe-test-${Date.now()}.wav`);
        fs.writeFileSync(tmpWav, wav);
        delete process.env.FFPROBE_PATH;
        try {
            const duration = await getAudioDurationSeconds(tmpWav, "audio/wav");
            assert.equal(duration, 1);
        } finally {
            if (origEnv === undefined) {
                delete process.env.FFPROBE_PATH;
            } else {
                process.env.FFPROBE_PATH = origEnv;
            }
            if (fs.existsSync(tmpWav)) {
                fs.unlinkSync(tmpWav);
            }
        }
    });
});
