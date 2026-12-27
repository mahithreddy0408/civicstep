const cp = require("node:child_process");
const fs = require("node:fs");
const fsPromises = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");

const uploadDir = path.join(os.tmpdir(), "civicstep-audio");
const origSpawn = cp.spawn;
const origUnlinkPromise = fsPromises.unlink;
const origUnlinkSync = fs.unlink;
const origMkdirPromise = fsPromises.mkdir;
const origOpenPromise = fsPromises.open;
const mode = process.env.MOCK_FFPROBE_MODE;
const sarvamMode = process.env.MOCK_SARVAM_MODE;
const earlyExitCode = process.env.MOCK_EARLY_EXIT_CODE;
const delayHealthMs = Number(process.env.MOCK_DELAY_HEALTH_MS || "0");
const startupToken = process.env.TEST_STARTUP_TOKEN;

if (earlyExitCode !== undefined) {
    process.exit(Number(earlyExitCode) || 1);
}

if (startupToken) {
    const http = require("node:http");
    const origListen = http.Server.prototype.listen;
    http.Server.prototype.listen = function patchedListen(...args) {
        this.once("listening", () => {
            const addr = this.address();
            const port = typeof addr === "object" && addr ? addr.port : null;
            // Write readiness handshake atomically so it never interleaves with server startup console.log
            process.stdout.write(
                `PROBE_EVENT=${JSON.stringify({
                    event: "server_ready",
                    pid: process.pid,
                    token: startupToken,
                    port
                })}\n`
            );
        });
        return origListen.apply(this, args);
    };
}

if (Number.isFinite(delayHealthMs) && delayHealthMs > 0) {
    const http = require("node:http");
    const origEmit = http.Server.prototype.emit;
    http.Server.prototype.emit = function patchedEmit(event, req, res, ...rest) {
        if (event === "request" && req?.url === "/api/health") {
            const timer = setTimeout(() => {
                if (!res.destroyed && !res.writableEnded) {
                    origEmit.call(this, event, req, res, ...rest);
                }
            }, delayHealthMs);
            timer.unref?.();
            res.once("close", () => clearTimeout(timer));
            return true;
        }
        return origEmit.call(this, event, req, res, ...rest);
    };
}

function isInsideUploadDir(targetPath) {
    if (typeof targetPath !== "string") return false;
    const resolved = path.resolve(targetPath);
    const resolvedDir = path.resolve(uploadDir);
    return resolved === resolvedDir || resolved.startsWith(resolvedDir + path.sep);
}

const splitQueue = [];
let flushingSplitQueue = false;

function flushSplitQueue() {
    if (flushingSplitQueue) return;
    flushingSplitQueue = true;

    const next = () => {
        if (splitQueue.length === 0) {
            flushingSplitQueue = false;
            return;
        }
        const line = splitQueue.shift();
        const mid = Math.floor(line.length / 2);
        process.stdout.write(line.slice(0, mid));
        setImmediate(() => {
            process.stdout.write(line.slice(mid));
            setImmediate(next);
        });
    };

    next();
}

function logEvent(obj) {
    const line = `PROBE_EVENT=${JSON.stringify(obj)}\n`;
    if (process.env.MOCK_SPLIT_EVENT_JSON === "true" && line.length > 24) {
        // Queue split chunks sequentially so lines stay split across data events without interleaving
        splitQueue.push(line);
        flushSplitQueue();
        return;
    }
    process.stdout.write(line);
}

if (mode) {
    fsPromises.mkdir = async function patchedMkdir(targetPath, options) {
        const res = await origMkdirPromise.call(this, targetPath, options);
        if (isInsideUploadDir(targetPath)) {
            logEvent({
                event: "dir_mkdir",
                dirPath: path.resolve(targetPath),
                mode: typeof options === "object" && options ? options.mode : null
            });
        }
        return res;
    };

    fsPromises.open = async function patchedOpen(targetPath, flags, fileMode) {
        const handle = await origOpenPromise.call(this, targetPath, flags, fileMode);
        if (isInsideUploadDir(targetPath)) {
            logEvent({
                event: "file_opened",
                filePath: path.resolve(targetPath),
                flags,
                mode: fileMode ?? null
            });
        }
        return handle;
    };

    fsPromises.unlink = async function patchedUnlink(targetPath) {
        const resolved = typeof targetPath === "string" ? path.resolve(targetPath) : targetPath;
        try {
            return await origUnlinkPromise.call(this, targetPath);
        } finally {
            if (isInsideUploadDir(resolved)) {
                logEvent({
                    event: "file_unlinked",
                    filePath: resolved,
                    existsAfter: fs.existsSync(resolved)
                });
            }
        }
    };

    fs.unlink = function patchedCallbackUnlink(targetPath, cb) {
        const resolved = typeof targetPath === "string" ? path.resolve(targetPath) : targetPath;
        return origUnlinkSync.call(this, targetPath, (err) => {
            if (isInsideUploadDir(resolved)) {
                logEvent({
                    event: "file_unlinked",
                    filePath: resolved,
                    existsAfter: fs.existsSync(resolved)
                });
            }
            cb(err);
        });
    };

    cp.spawn = function patchedSpawn(binary, args, options) {
        const isFfprobe =
            typeof binary === "string" && binary.toLowerCase().includes("ffprobe");
        if (!isFfprobe) {
            return origSpawn.call(this, binary, args, options);
        }

        const isPacketPass = Array.isArray(args) && args.includes("packet=stream_index,pts_time,duration_time");
        const filePath = Array.isArray(args) && args.length > 0 ? path.resolve(args[args.length - 1]) : null;
        const child = new EventEmitter();
        child.pid = 54321;
        child.stdout = new PassThrough();
        child.stderr = new PassThrough();
        let closed = false;

        const close = (code) => {
            if (closed) return;
            closed = true;
            logEvent({
                event: "before_close",
                mode,
                filePath,
                fileExists: filePath ? fs.existsSync(filePath) : false
            });
            child.stdout.end();
            child.stderr.end();
            child.emit("close", code);
        };

        child.kill = (sig) => {
            logEvent({ event: "probe_killed", mode, sig, filePath });
            setTimeout(() => close(null), 40);
            return true;
        };

        setImmediate(() => {
            let fileMode = null;
            if (filePath && fs.existsSync(filePath)) {
                fileMode = fs.statSync(filePath).mode & 0o777;
            }
            logEvent({
                event: "probe_start",
                mode,
                isPacketPass,
                filePath,
                fileExists: filePath ? fs.existsSync(filePath) : false,
                fileMode
            });

            if (mode === "enoent") {
                child.pid = undefined;
                const err = new Error(`spawn ${binary} ENOENT`);
                err.code = "ENOENT";
                logEvent({ event: "probe_error", mode, code: err.code, filePath });
                child.emit("error", err);
                setImmediate(() => {
                    if (closed) return;
                    closed = true;
                    logEvent({
                        event: "before_close",
                        mode,
                        filePath,
                        fileExists: filePath ? fs.existsSync(filePath) : false
                    });
                    if (!child.stdout.destroyed) child.stdout.destroy();
                    if (!child.stderr.destroyed) child.stderr.destroy();
                    child.emit("close", -1);
                });
                return;
            }
            if (mode === "hang") {
                return;
            }
            if (mode === "corrupt") {
                child.stderr.write("Invalid data found when processing input\n");
                return close(1);
            }
            if (mode === "no_audio_stream") {
                child.stdout.write(
                    JSON.stringify({ streams: [{ codec_type: "video", duration: "5.0" }], format: { duration: "5.0" } })
                );
                return close(0);
            }
            if (mode === "over_30s") {
                child.stdout.write(
                    JSON.stringify({ streams: [{ codec_type: "audio", duration: "42.5" }], format: { duration: "42.5" } })
                );
                return close(0);
            }
            if (mode === "valid_10s") {
                child.stdout.write(
                    JSON.stringify({ streams: [{ codec_type: "audio", duration: "10.0" }], format: { duration: "10.0" } })
                );
                return close(0);
            }
            if (mode === "webm_packets_12s") {
                if (!isPacketPass) {
                    child.stdout.write(
                        JSON.stringify({ streams: [{ index: 0, codec_type: "audio", duration: "N/A" }], format: { duration: "N/A" } })
                    );
                } else {
                    child.stdout.write("0,0.000,0.020\n0,6.000,0.020\n0,12.000,0.020\n");
                }
                return close(0);
            }
            if (mode === "webm_packets_35s") {
                if (!isPacketPass) {
                    child.stdout.write(
                        JSON.stringify({ streams: [{ index: 0, codec_type: "audio", duration: "N/A" }], format: { duration: "N/A" } })
                    );
                } else {
                    child.stdout.write("0,0.000,0.020\n0,35.000,0.020\n");
                }
                return close(0);
            }
            if (mode === "unverifiable_webm") {
                if (!isPacketPass) {
                    child.stdout.write(
                        JSON.stringify({ streams: [{ index: 0, codec_type: "audio", duration: "N/A" }], format: { duration: "N/A" } })
                    );
                } else {
                    child.stdout.write("0,N/A,N/A\n");
                }
                return close(0);
            }
            close(1);
        });

        return child;
    };
}

if (sarvamMode) {
    const origFetch = globalThis.fetch;
    globalThis.fetch = async function patchedFetch(url, init = {}) {
        const urlStr = String(url);
        if (!urlStr.includes("api.sarvam.ai")) {
            return origFetch.call(this, url, init);
        }

        const signal = init.signal;
        if (sarvamMode === "hang") {
            logEvent({ event: "sarvam_fetch_start", mode: sarvamMode, hasSignal: Boolean(signal) });
            return await new Promise((_resolve, reject) => {
                const onAbort = () => {
                    logEvent({ event: "sarvam_aborted", mode: sarvamMode });
                    // Delay rejection slightly so tests can assert the uploaded file stays until settlement
                    setTimeout(() => {
                        logEvent({ event: "sarvam_settling", mode: sarvamMode });
                        reject(signal.reason || new DOMException("Aborted", "AbortError"));
                    }, 40);
                };
                if (signal?.aborted) {
                    onAbort();
                    return;
                }
                signal?.addEventListener("abort", onAbort, { once: true });
            });
        }

        if (sarvamMode === "retry_503") {
            logEvent({ event: "sarvam_fetch_start", mode: sarvamMode, hasSignal: Boolean(signal) });
            return new Response(JSON.stringify({ error: "temporary overload" }), {
                status: 503,
                headers: {
                    "Content-Type": "application/json",
                    "Retry-After": "30"
                }
            });
        }

        return origFetch.call(this, url, init);
    };
}
