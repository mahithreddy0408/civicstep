const { spawn: defaultSpawn } = require("node:child_process");
const { StringDecoder } = require("node:string_decoder");

const DEFAULT_MAX_SECONDS = 30;
const DEFAULT_PROBE_TIMEOUT_MS = 5_000;
const MAX_JSON_STDOUT_BYTES = 64 * 1024;
const MAX_STDERR_BYTES = 4 * 1024;
const MAX_PACKET_LINE_BYTES = 4 * 1024;
const MAX_PACKET_LINES = 200_000;
const MAX_AUDIO_STREAMS = 16;
const KILL_GRACE_MS = 250;

class AudioProbeTimeoutError extends Error {
    constructor(message = "Audio inspection timed out.") {
        super(message);
        this.name = "AudioProbeTimeoutError";
        this.code = "AUDIO_PROBE_TIMEOUT";
        this.statusCode = 504;
    }
}

class AudioProbeError extends Error {
    constructor(message = "Audio validation failed.", causeCode) {
        super(message);
        this.name = "AudioProbeError";
        this.code = "AUDIO_PROBE_ERROR";
        this.statusCode = 500;
        if (causeCode) {
            this.causeCode = causeCode;
        }
    }
}

function getProbeTimeoutMs(override) {
    const value = override ?? Number(process.env.FFPROBE_TIMEOUT_MS);
    return Number.isFinite(value) && value > 0 ? value : DEFAULT_PROBE_TIMEOUT_MS;
}

function getBundledFfprobePath() {
    try {
        const bundled = require("@ffprobe-installer/ffprobe");
        if (bundled && typeof bundled.path === "string" && bundled.path.trim()) {
            return bundled.path.trim();
        }
    } catch {
        // Fall back to system PATH ffprobe when the bundled platform binary is unavailable.
    }
    return null;
}

function getFfprobeBinary(override, bundledLoader = getBundledFfprobePath) {
    const configured = override ?? process.env.FFPROBE_PATH;
    if (typeof configured === "string" && configured.trim()) {
        return configured.trim();
    }
    const bundled = bundledLoader();
    if (typeof bundled === "string" && bundled.trim()) {
        return bundled.trim();
    }
    return "ffprobe";
}

function parseFinitePositiveSeconds(raw) {
    if (typeof raw !== "number" && typeof raw !== "string") return null;
    if (typeof raw === "string") {
        const trimmed = raw.trim();
        if (!trimmed || trimmed === "N/A") return null;
        const num = Number(trimmed);
        return Number.isFinite(num) && num > 0 ? num : null;
    }
    return Number.isFinite(raw) && raw > 0 ? raw : null;
}

function parseFiniteSeconds(raw) {
    if (typeof raw !== "number" && typeof raw !== "string") return null;
    if (typeof raw === "string") {
        const trimmed = raw.trim();
        if (!trimmed || trimmed === "N/A") return null;
        const num = Number(trimmed);
        return Number.isFinite(num) ? num : null;
    }
    return Number.isFinite(raw) ? raw : null;
}

function parseStreamIndex(raw) {
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const num = Number(trimmed);
    return Number.isSafeInteger(num) ? num : null;
}

function killProcess(child, state) {
    if (!child || state.closed) return;
    if (!state.killRequested) {
        state.killRequested = true;
        try {
            child.kill("SIGTERM");
        } catch {
            // process may already have exited
        }
        state.forceKillTimer = setTimeout(() => {
            if (!state.closed) {
                try {
                    child.kill("SIGKILL");
                } catch {
                    // ignore
                }
            }
        }, KILL_GRACE_MS);
        state.forceKillTimer.unref?.();
    }
}

function getAbortReason(abortSignal) {
    if (abortSignal && abortSignal.reason !== undefined) {
        return abortSignal.reason;
    }
    return Object.assign(new Error("Audio inspection aborted."), { name: "AbortError" });
}

function runFfprobe({ binary, args, timeoutMs, abortSignal, spawnFn, onStdout, maxStdoutBytes }) {
    return new Promise((resolve, reject) => {
        if (abortSignal?.aborted) {
            return reject(getAbortReason(abortSignal));
        }

        const state = {
            closed: false,
            killRequested: false,
            forceKillTimer: null,
            timedOut: false,
            aborted: false,
            stdoutOverflow: false,
            settled: false
        };

        let child;
        try {
            child = spawnFn(binary, args, {
                shell: false,
                stdio: ["ignore", "pipe", "pipe"],
                windowsHide: true
            });
        } catch (err) {
            return reject(new AudioProbeError("Audio validation failed.", err?.code));
        }

        const stdoutChunks = [];
        let stdoutBytes = 0;
        let stderrBytes = 0;
        let spawnError = null;
        let spawnErrorCloseFallback = null;
        let stopEarly = false;

        const clearTimersAndListeners = () => {
            clearTimeout(timeoutTimer);
            if (spawnErrorCloseFallback) {
                clearTimeout(spawnErrorCloseFallback);
                spawnErrorCloseFallback = null;
            }
            if (state.forceKillTimer) {
                clearTimeout(state.forceKillTimer);
                state.forceKillTimer = null;
            }
            if (abortSignal) {
                abortSignal.removeEventListener("abort", onAbort);
            }
        };

        const finish = (outcome) => {
            if (state.settled) return;
            state.settled = true;
            clearTimersAndListeners();
            if (outcome.hasError) {
                reject(outcome.error);
            } else {
                resolve(outcome.value);
            }
        };

        const onAbort = () => {
            state.aborted = true;
            killProcess(child, state);
        };

        if (abortSignal) {
            abortSignal.addEventListener("abort", onAbort, { once: true });
        }

        const timeoutTimer = setTimeout(() => {
            state.timedOut = true;
            killProcess(child, state);
        }, timeoutMs);

        child.on("error", (err) => {
            spawnError = err;
            // Real Node.js ChildProcess emits 'close' after 'error'; wait for it with a bounded fallback.
            if (child.pid == null && !state.closed && !spawnErrorCloseFallback) {
                if (child.stdout && !child.stdout.destroyed) child.stdout.destroy();
                if (child.stderr && !child.stderr.destroyed) child.stderr.destroy();
                spawnErrorCloseFallback = setTimeout(() => {
                    if (!state.closed) {
                        state.closed = true;
                        finish({
                            hasError: true,
                            error: new AudioProbeError("Audio validation failed.", err?.code)
                        });
                    }
                }, KILL_GRACE_MS);
                spawnErrorCloseFallback.unref?.();
            }
        });

        // Always drain stderr up to a small cap so ffprobe never blocks on a full pipe
        if (child.stderr) {
            child.stderr.on("error", () => {});
            child.stderr.on("data", (chunk) => {
                stderrBytes += chunk.length;
                if (stderrBytes > MAX_STDERR_BYTES) {
                    stderrBytes = MAX_STDERR_BYTES;
                }
            });
        }

        if (child.stdout) {
            child.stdout.on("error", () => {});
        }

        const cleanupStdoutReader = onStdout
            ? onStdout(child.stdout, () => {
                  stopEarly = true;
                  killProcess(child, state);
              })
            : null;

        if (!onStdout && child.stdout) {
            child.stdout.on("data", (chunk) => {
                if (state.stdoutOverflow) return;
                stdoutBytes += chunk.length;
                if (stdoutBytes > maxStdoutBytes) {
                    state.stdoutOverflow = true;
                    killProcess(child, state);
                    return;
                }
                stdoutChunks.push(chunk);
            });
        }

        child.on("close", (code) => {
            state.closed = true;
            if (cleanupStdoutReader) cleanupStdoutReader();

            if (spawnError) {
                return finish({
                    hasError: true,
                    error: new AudioProbeError("Audio validation failed.", spawnError?.code)
                });
            }
            if (state.aborted) {
                return finish({
                    hasError: true,
                    error: getAbortReason(abortSignal)
                });
            }
            if (state.timedOut) {
                return finish({ hasError: true, error: new AudioProbeTimeoutError() });
            }
            if (stopEarly) {
                return finish({ value: { exitCode: code, stdout: "", stoppedEarly: true, stdoutOverflow: false } });
            }
            if (state.stdoutOverflow) {
                return finish({ value: { exitCode: code, stdout: "", stoppedEarly: false, stdoutOverflow: true } });
            }
            return finish({
                value: {
                    exitCode: code,
                    stdout: onStdout ? "" : Buffer.concat(stdoutChunks).toString("utf8"),
                    stoppedEarly: false,
                    stdoutOverflow: false
                }
            });
        });
    });
}

async function probeMetadata({ binary, filePath, maxSeconds, timeoutMs, abortSignal, spawnFn }) {
    const args = [
        "-v",
        "error",
        "-show_entries",
        "format=duration:stream=index,codec_type,duration",
        "-of",
        "json",
        "-analyzeduration",
        "5M",
        "-probesize",
        "10M",
        filePath
    ];

    const result = await runFfprobe({
        binary,
        args,
        timeoutMs,
        abortSignal,
        spawnFn,
        maxStdoutBytes: MAX_JSON_STDOUT_BYTES
    });

    if (result.stdoutOverflow || result.exitCode !== 0 || !result.stdout.trim()) {
        return { hasAudioStream: false, durationSeconds: null, audioStreamCount: 0, audioStreamIndices: [] };
    }

    let parsed;
    try {
        parsed = JSON.parse(result.stdout);
    } catch {
        return { hasAudioStream: false, durationSeconds: null, audioStreamCount: 0, audioStreamIndices: [] };
    }

    if (!parsed || typeof parsed !== "object") {
        return { hasAudioStream: false, durationSeconds: null, audioStreamCount: 0, audioStreamIndices: [] };
    }

    const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
    const audioStreams = streams.filter((s) => s && s.codec_type === "audio");
    if (audioStreams.length === 0 || audioStreams.length > MAX_AUDIO_STREAMS) {
        return { hasAudioStream: false, durationSeconds: null, audioStreamCount: 0, audioStreamIndices: [] };
    }

    const audioStreamIndices = [];
    for (const stream of audioStreams) {
        if (Number.isInteger(stream.index) && stream.index >= 0) {
            audioStreamIndices.push(stream.index);
        }
    }

    const formatDuration = parseFinitePositiveSeconds(parsed.format?.duration);
    let maxStreamDuration = null;
    let allStreamsHaveDuration = true;

    for (const stream of audioStreams) {
        const streamDuration = parseFinitePositiveSeconds(stream.duration);
        if (streamDuration === null) {
            allStreamsHaveDuration = false;
        } else if (maxStreamDuration === null || streamDuration > maxStreamDuration) {
            maxStreamDuration = streamDuration;
        }
    }

    // Fail fast if any stream or container header already exceeds maxSeconds
    const highestKnown = Math.max(formatDuration ?? 0, maxStreamDuration ?? 0);
    if (maxSeconds != null && highestKnown > maxSeconds) {
        return {
            hasAudioStream: true,
            durationSeconds: highestKnown,
            audioStreamCount: audioStreams.length,
            audioStreamIndices
        };
    }

    // Single audio stream: container format duration or stream duration is sufficient
    if (audioStreams.length === 1) {
        const duration = highestKnown > 0 ? highestKnown : null;
        return {
            hasAudioStream: true,
            durationSeconds: duration,
            audioStreamCount: 1,
            audioStreamIndices
        };
    }

    // Multiple audio streams: every audio stream must have a verified duration;
    // otherwise fall through to Stage 2 packet inspection across ALL audio streams.
    if (allStreamsHaveDuration && highestKnown > 0) {
        return {
            hasAudioStream: true,
            durationSeconds: highestKnown,
            audioStreamCount: audioStreams.length,
            audioStreamIndices
        };
    }

    return {
        hasAudioStream: true,
        durationSeconds: null,
        audioStreamCount: audioStreams.length,
        audioStreamIndices
    };
}

async function probePacketsDuration({
    binary,
    filePath,
    audioStreamCount,
    audioStreamIndices,
    maxSeconds,
    timeoutMs,
    abortSignal,
    spawnFn
}) {
    const args = [
        "-v",
        "error",
        "-select_streams",
        "a",
        "-show_entries",
        "packet=stream_index,pts_time,duration_time",
        "-of",
        "csv=p=0",
        filePath
    ];

    const streamStates = new Map();
    const expectedIndices = new Set(audioStreamIndices);
    let lineCount = 0;
    let exceeded = false;
    let exceededDuration = null;
    let invalidPacket = false;
    let lineLimitHit = false;
    let pending = "";
    const decoder = new StringDecoder("utf8");

    const processLine = (rawLine, requestStop) => {
        if (exceeded || lineLimitHit || invalidPacket) return;
        const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
        if (line.length > MAX_PACKET_LINE_BYTES) {
            lineLimitHit = true;
            requestStop();
            return;
        }
        lineCount += 1;
        if (lineCount > MAX_PACKET_LINES) {
            lineLimitHit = true;
            requestStop();
            return;
        }

        const trimmed = line.trim();
        if (!trimmed) return;

        const parts = trimmed.split(",");
        if (parts.length < 2) {
            invalidPacket = true;
            requestStop();
            return;
        }

        const streamIdx = parseStreamIndex(parts[0]);
        const pts = parseFiniteSeconds(parts[1]);
        const dur = parts.length >= 3 ? parseFinitePositiveSeconds(parts[2]) : null;
        if (streamIdx === null || pts === null) {
            invalidPacket = true;
            requestStop();
            return;
        }

        let s = streamStates.get(streamIdx);
        if (!s) {
            if (streamStates.size >= MAX_AUDIO_STREAMS) {
                invalidPacket = true;
                requestStop();
                return;
            }
            s = {
                minPts: null,
                maxPts: null,
                maxEnd: null,
                lastAtMaxPtsHasDur: false
            };
            streamStates.set(streamIdx, s);
        }

        if (s.minPts === null || pts < s.minPts) {
            s.minPts = pts;
        }

        // Valid PTS alone establishes a lower bound that can immediately reject over-limit streams
        const ptsElapsed = pts - s.minPts;
        if (maxSeconds != null && ptsElapsed > maxSeconds) {
            exceeded = true;
            exceededDuration = ptsElapsed;
            requestStop();
            return;
        }

        if (dur !== null) {
            const end = pts + dur;
            if (s.maxEnd === null || end > s.maxEnd) {
                s.maxEnd = end;
            }
            const endElapsed = end - s.minPts;
            if (maxSeconds != null && endElapsed > maxSeconds) {
                exceeded = true;
                exceededDuration = endElapsed;
                requestStop();
                return;
            }
        }

        if (s.maxPts === null || pts > s.maxPts) {
            s.maxPts = pts;
            s.lastAtMaxPtsHasDur = dur !== null;
        } else if (pts === s.maxPts && dur !== null) {
            s.lastAtMaxPtsHasDur = true;
        }
    };

    let flushPending = () => {};

    const result = await runFfprobe({
        binary,
        args,
        timeoutMs,
        abortSignal,
        spawnFn,
        maxStdoutBytes: 0,
        onStdout: (stdout, requestStop) => {
            if (!stdout) return null;

            let flushed = false;
            const onData = (chunk) => {
                if (exceeded || lineLimitHit || invalidPacket) return;
                pending += decoder.write(chunk);

                let newlineIdx;
                while ((newlineIdx = pending.indexOf("\n")) !== -1) {
                    const completeLine = pending.slice(0, newlineIdx);
                    pending = pending.slice(newlineIdx + 1);
                    processLine(completeLine, requestStop);
                    if (exceeded || lineLimitHit || invalidPacket) {
                        pending = "";
                        return;
                    }
                }

                // Bound pending incomplete line memory even without a trailing newline
                if (pending.length > MAX_PACKET_LINE_BYTES) {
                    pending = "";
                    lineLimitHit = true;
                    requestStop();
                }
            };

            const onEnd = () => {
                if (flushed) return;
                flushed = true;
                pending += decoder.end();
                if (!exceeded && !lineLimitHit && !invalidPacket && pending.length > 0) {
                    const remainder = pending;
                    pending = "";
                    processLine(remainder, requestStop);
                } else {
                    pending = "";
                }
            };

            flushPending = onEnd;
            stdout.on("data", onData);
            stdout.on("end", onEnd);

            return () => {
                onEnd();
                stdout.removeListener("data", onData);
                stdout.removeListener("end", onEnd);
            };
        }
    });

    flushPending();

    if (exceeded && exceededDuration !== null) {
        return exceededDuration;
    }
    if (lineLimitHit || invalidPacket || result.exitCode !== 0 || streamStates.size === 0) {
        return null;
    }

    // Require every audio stream reported in metadata to have verified packet timing
    if (expectedIndices.size > 0) {
        for (const idx of expectedIndices) {
            if (!streamStates.has(idx)) {
                return null;
            }
        }
    } else if (audioStreamCount > 0 && streamStates.size < audioStreamCount) {
        return null;
    }

    let overallMaxDuration = null;
    for (const s of streamStates.values()) {
        // Never accept incomplete final packet timing (missing/unknown duration)
        if (!s.lastAtMaxPtsHasDur || s.minPts === null || s.maxEnd === null) {
            return null;
        }
        const streamDuration = s.maxEnd - s.minPts;
        if (!Number.isFinite(streamDuration) || streamDuration <= 0) {
            return null;
        }
        if (overallMaxDuration === null || streamDuration > overallMaxDuration) {
            overallMaxDuration = streamDuration;
        }
    }

    return overallMaxDuration;
}

/**
 * Probes audio duration in seconds using FFprobe without a shell.
 * Returns null if no audio stream exists, the file is corrupt, or duration cannot be verified.
 * Throws AudioProbeTimeoutError on deadline expiry or AudioProbeError if FFprobe cannot execute.
 */
async function getAudioDurationSeconds(filePath, _mimeType, options = {}) {
    if (typeof filePath !== "string" || !filePath.trim()) {
        return null;
    }

    const binary = getFfprobeBinary(options.ffprobePath);
    const spawnFn = options.spawn ?? defaultSpawn;
    const maxSeconds = options.maxSeconds ?? DEFAULT_MAX_SECONDS;
    const totalTimeoutMs = getProbeTimeoutMs(options.timeoutMs);
    const deadline = Date.now() + totalTimeoutMs;
    const abortSignal = options.abortSignal;

    const meta = await probeMetadata({
        binary,
        filePath,
        maxSeconds,
        timeoutMs: Math.max(1, deadline - Date.now()),
        abortSignal,
        spawnFn
    });

    if (!meta.hasAudioStream) {
        return null;
    }
    if (meta.durationSeconds !== null) {
        return meta.durationSeconds;
    }

    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
        throw new AudioProbeTimeoutError();
    }

    // Fallback for durationless containers (e.g., MediaRecorder WebM) across ALL audio streams
    return probePacketsDuration({
        binary,
        filePath,
        audioStreamCount: meta.audioStreamCount,
        audioStreamIndices: meta.audioStreamIndices,
        maxSeconds,
        timeoutMs: remainingMs,
        abortSignal,
        spawnFn
    });
}

module.exports = {
    getAudioDurationSeconds,
    getFfprobeBinary,
    AudioProbeTimeoutError,
    AudioProbeError
};
