const express = require("express");
const multer = require("multer");
const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const { pipeline } = require("node:stream");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const {
    getAudioDurationSeconds,
    AudioProbeTimeoutError,
    AudioProbeError
} = require("./audio-duration");
const { evaluateEligibility } = require("./eligibility");
const {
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
} = require("./supabase");

const MAX_AUDIO_DURATION_SECONDS = 30;
const MAX_AUDIO_FILE_BYTES = 4 * 1024 * 1024;
const MAX_CHAT_MESSAGE_LENGTH = 2000;
const MAX_DOCUMENT_NAME_LENGTH = 100;
const MAX_TRANSLATION_LABELS = 50;
const MAX_TRANSLATION_LABEL_LENGTH = 500;

const SUPPORTED_LANGUAGES = Object.freeze([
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

const LOWER_TO_CANONICAL_LANGUAGE = new Map(
    SUPPORTED_LANGUAGES.map((code) => [code.toLowerCase(), code])
);

function normalizeLanguage(language) {
    if (typeof language !== "string") return null;
    const trimmed = language.trim();
    if (!trimmed) return null;
    return LOWER_TO_CANONICAL_LANGUAGE.get(trimmed.toLowerCase()) ?? null;
}

function parsePositiveInt(raw, fallback) {
    const num = Number(raw);
    return Number.isInteger(num) && num > 0 ? num : fallback;
}

function parseTrustProxySetting(raw) {
    if (raw == null || raw === "") return false;
    const trimmed = String(raw).trim().toLowerCase();
    if (trimmed === "" || trimmed === "false" || trimmed === "0") return false;
    // Fail closed: never allow TRUST_PROXY=true or non-integer strings to trust the entire X-Forwarded-For chain.
    if (!/^\d+$/.test(trimmed)) return false;
    const hops = Number(trimmed);
    return Number.isSafeInteger(hops) && hops > 0 ? hops : false;
}

// In-memory fixed-window rate limiter (per-instance MVP safeguard; use Redis/API gateway in multi-instance deployments).
function createRateLimiter({
    windowMs = parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
    maxRequests = parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 30),
    maxKeys = parsePositiveInt(process.env.RATE_LIMIT_MAX_KEYS, 10_000),
    nowFn = Date.now
} = {}) {
    const buckets = new Map();

    const pruneExpired = (now) => {
        for (const [key, entry] of buckets.entries()) {
            if (now >= entry.resetAt) {
                buckets.delete(key);
            }
        }
    };

    const cleanupTimer = setInterval(() => pruneExpired(nowFn()), windowMs);
    cleanupTimer.unref?.();

    return (req, res, next) => {
        const now = nowFn();
        // Relies on Express's explicitly configured trust proxy setting; never blindly trusts X-Forwarded-For.
        const key = req.ip || req.socket?.remoteAddress || "unknown";

        let entry = buckets.get(key);
        if (!entry || now >= entry.resetAt) {
            if (buckets.size >= maxKeys) {
                pruneExpired(now);
            }
            if (buckets.size >= maxKeys) {
                const oldestKey = buckets.keys().next().value;
                if (oldestKey !== undefined) {
                    buckets.delete(oldestKey);
                }
            }
            entry = { count: 0, resetAt: now + windowMs };
            buckets.set(key, entry);
        }

        entry.count += 1;
        const remaining = Math.max(0, maxRequests - entry.count);
        res.set("X-RateLimit-Limit", String(maxRequests));
        res.set("X-RateLimit-Remaining", String(remaining));

        if (entry.count > maxRequests) {
            const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
            res.set("Retry-After", String(retryAfterSeconds));
            return res.status(429).json({
                status: "error",
                message: "Too many requests. Please try again later."
            });
        }

        next();
    };
}

const app = express();
const PORT = process.env.PORT || 3000;
app.set("trust proxy", parseTrustProxySetting(process.env.TRUST_PROXY));

const providerRateLimiter = createRateLimiter();

// Audio upload configuration
const audioUploadDir = path.join(os.tmpdir(), "civicstep-audio");

const audioExtensions = {
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/mpeg": ".mp3",
    "audio/mp4": ".m4a",
    "audio/webm": ".webm",
    "audio/ogg": ".ogg",
    "audio/aac": ".aac"
};

const openWriteStreams = new WeakMap();
const requestAbortSignals = new WeakMap();

async function ensureSecureUploadDir() {
    await fs.mkdir(audioUploadDir, { recursive: true, mode: 0o700 });
    if (process.platform !== "win32") {
        const stat = await fs.lstat(audioUploadDir);
        if (stat.isSymbolicLink() || !stat.isDirectory()) {
            const err = new Error("Unsafe audio upload directory.");
            err.code = "UNSAFE_UPLOAD_DIR";
            throw err;
        }
        await fs.chmod(audioUploadDir, 0o700);
    }
}

function closeAndUnlinkPartial(file, targetPath, callback) {
    const finishUnlink = () => {
        fsSync.unlink(targetPath, (unlinkErr) => {
            if (unlinkErr && unlinkErr.code !== "ENOENT") {
                console.error(
                    "Failed to remove partial audio file:",
                    unlinkErr.code || unlinkErr.message
                );
            }
            callback();
        });
    };

    const outStream = openWriteStreams.get(file);
    if (!outStream || outStream.closed) {
        return finishUnlink();
    }

    const onReleased = () => {
        outStream.removeListener("close", onReleased);
        outStream.removeListener("error", onReleased);
        finishUnlink();
    };
    outStream.once("close", onReleased);
    outStream.once("error", onReleased);
    outStream.destroy();
}

function makeAbortError(signal) {
    return (
        signal?.reason ??
        Object.assign(new Error("Upload aborted by client."), {
            name: "AbortError",
            code: "CLIENT_ABORTED"
        })
    );
}

// Create upload dir with 0700 and open each file exclusively with 0600 on POSIX
// (no 0644 window while writing, no process-wide umask change, reliable partial cleanup & abort).
const audioStorage = {
    _handleFile(req, file, callback) {
        const type = file.mimetype.split(";")[0].toLowerCase();
        const ext = audioExtensions[type];
        const filename = `${crypto.randomUUID()}${ext}`;
        const finalPath = path.join(audioUploadDir, filename);
        const abortSignal = requestAbortSignals.get(req);

        ensureSecureUploadDir()
            .then(() => {
                if (abortSignal?.aborted) {
                    throw makeAbortError(abortSignal);
                }
                if (file.stream.destroyed) {
                    throw new multer.MulterError("STREAM_DESTROYED");
                }
                return fs.open(finalPath, "wx", 0o600);
            })
            .then((fileHandle) => {
                if (abortSignal?.aborted) {
                    return fileHandle
                        .close()
                        .catch(() => {})
                        .then(() => fs.unlink(finalPath).catch(() => {}))
                        .then(() => {
                            throw makeAbortError(abortSignal);
                        });
                }

                const outStream = fileHandle.createWriteStream({ autoClose: true });
                file.path = finalPath;
                openWriteStreams.set(file, outStream);
                outStream.once("close", () => {
                    openWriteStreams.delete(file);
                });

                const onAbort = () => {
                    const abortErr = makeAbortError(abortSignal);
                    if (!file.stream.destroyed) {
                        file.stream.destroy(abortErr);
                    }
                    if (!outStream.destroyed) {
                        outStream.destroy(abortErr);
                    }
                };

                if (abortSignal) {
                    abortSignal.addEventListener("abort", onAbort, { once: true });
                }

                pipeline(file.stream, outStream, (err) => {
                    if (abortSignal) {
                        abortSignal.removeEventListener("abort", onAbort);
                    }
                    if (err) {
                        return closeAndUnlinkPartial(file, finalPath, () => {
                            delete file.path;
                            callback(err);
                        });
                    }

                    callback(null, {
                        destination: audioUploadDir,
                        filename,
                        path: finalPath,
                        size: outStream.bytesWritten
                    });
                });
            })
            .catch(callback);
    },
    _removeFile(req, file, callback) {
        const targetPath = file.path;
        delete file.destination;
        delete file.filename;
        delete file.path;

        if (!targetPath) {
            return callback(null);
        }

        const outStream = openWriteStreams.get(file);
        if (!outStream || outStream.closed) {
            return fsSync.unlink(targetPath, callback);
        }

        const onReleased = () => {
            outStream.removeListener("close", onReleased);
            outStream.removeListener("error", onReleased);
            fsSync.unlink(targetPath, callback);
        };
        outStream.once("close", onReleased);
        outStream.once("error", onReleased);
        outStream.destroy();
    }
};

const upload = multer({
    storage: audioStorage,
    limits: {
        files: 1,
        fields: 2,
        parts: 3,
        fieldSize: 8 * 1024,
        fileSize: MAX_AUDIO_FILE_BYTES
    },
    fileFilter: (req, file, callback) => {
        const type = file.mimetype.split(";")[0].toLowerCase();

        if (!audioExtensions[type]) {
            const error = new Error("Unsupported audio format");
            error.code = "UNSUPPORTED_AUDIO_FORMAT";
            return callback(error);
        }

        callback(null, true);
    }
});

const DEFAULT_CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "https://civicstep-v1.vercel.app"
];

function parseAllowedOrigins(raw) {
    const origins = new Set(DEFAULT_CORS_ALLOWED_ORIGINS);
    if (typeof raw === "string") {
        for (const entry of raw.split(",")) {
            const trimmed = entry.trim().replace(/\/+$/, "");
            if (trimmed && trimmed !== "*") {
                origins.add(trimmed);
            }
        }
    }
    return origins;
}

const allowedCorsOrigins = parseAllowedOrigins(process.env.CORS_ALLOWED_ORIGINS);

app.use((req, res, next) => {
    const origin = req.headers.origin;
    const isAllowed = typeof origin === "string" && allowedCorsOrigins.has(origin);

    if (origin) {
        res.vary("Origin");
    }
    if (isAllowed) {
        res.set("Access-Control-Allow-Origin", origin);
    }

    if (req.method === "OPTIONS") {
        if (!isAllowed) {
            return res.status(origin ? 403 : 204).end();
        }
        res.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
        res.set("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept");
        return res.status(204).end();
    }

    next();
});

app.use(express.json());

app.use("/api/auth", createRateLimiter(), require("./auth"));

// Sarvam AI Chat API
app.post("/api/assistant/chat", providerRateLimiter, async (req, res) => {
    try {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                status: "error",
                message: "Please provide a valid JSON request body."
            });
        }

        const { message } = req.body;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                status: "error",
                message: "Please provide a valid message."
            });
        }

        const trimmedMessage = message.trim();
        if (trimmedMessage.length > MAX_CHAT_MESSAGE_LENGTH) {
            return res.status(400).json({
                status: "error",
                message: `Message exceeds the ${MAX_CHAT_MESSAGE_LENGTH}-character limit.`
            });
        }

        // Earlier turns of the conversation (optional): the last 6, shortened
        const history = (Array.isArray(req.body.history) ? req.body.history : [])
            .filter((turn) => ["user", "assistant"].includes(turn?.role) && typeof turn.content === "string" && turn.content.trim())
            .slice(-6)
            .map((turn) => ({ role: turn.role, content: turn.content.slice(0, 800) }));

        const { chat } = await import("../sarvam-ai/conversation.mjs");

        const reply = await chat(trimmedMessage, history);

        res.json({
            status: "success",
            data: { reply }
        });

    } catch (error) {
        console.error("Sarvam chat failed:", error.message);

        res.status(502).json({
            status: "error",
            message: "Sarvam AI request failed."
        });
    }
});

// Generate a document-specific checklist with Sarvam AI.
app.post("/api/checklists/generate", providerRateLimiter, async (req, res) => {
    try {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({ status: "error", message: "Please provide a valid JSON request body." });
        }

        const documentName = typeof req.body.documentName === "string" ? req.body.documentName.trim() : "";
        if (documentName.length < 2 || documentName.length > MAX_DOCUMENT_NAME_LENGTH) {
            return res.status(400).json({
                status: "error",
                message: `Document name must be between 2 and ${MAX_DOCUMENT_NAME_LENGTH} characters.`
            });
        }

        const { generateChecklist } = await import("../sarvam-ai/conversation.mjs");
        const generated = await generateChecklist(documentName);
        const allowedCategories = new Set([
            "Identity & IDs", "Certificates", "Welfare & Benefits", "Travel & Driving",
            "Health", "Education & Jobs", "Housing & Land"
        ]);
        const allowedGroups = new Set(["Documents to carry", "Before you go", "At the counter"]);
        const items = Array.isArray(generated?.items)
            ? generated.items.slice(0, 10).filter((item) =>
                item && typeof item.label === "string" && item.label.trim() &&
                typeof item.required === "boolean" && allowedGroups.has(item.group)
            ).map((item, index) => ({
                id: `generated-${index + 1}`,
                label: item.label.trim().slice(0, 180),
                plainLabel: (typeof item.plainLabel === "string" && item.plainLabel.trim()
                    ? item.plainLabel.trim() : item.label.trim()).slice(0, 180),
                required: item.required,
                group: item.group,
                ...(typeof item.note === "string" && item.note.trim()
                    ? { note: item.note.trim().slice(0, 240) } : {})
            }))
            : [];

        if (items.length < 3) {
            throw new Error("Generated checklist did not contain enough valid items.");
        }

        let officialUrl = "https://services.india.gov.in";
        if (typeof generated.officialUrl === "string") {
            try {
                const candidate = new URL(generated.officialUrl);
                if (candidate.protocol === "https:" &&
                    (candidate.hostname.endsWith(".gov.in") || candidate.hostname.endsWith(".nic.in"))) {
                    officialUrl = candidate.toString();
                }
            } catch {
                // Keep the known Government Services Portal fallback.
            }
        }

        const data = {
            title: (typeof generated.title === "string" && generated.title.trim() ? generated.title.trim() : documentName).slice(0, 120),
            category: allowedCategories.has(generated.category) ? generated.category : "Certificates",
            department: (typeof generated.department === "string" && generated.department.trim()
                ? generated.department.trim() : "Relevant government department").slice(0, 120),
            estimatedTime: (typeof generated.estimatedTime === "string" && generated.estimatedTime.trim()
                ? generated.estimatedTime.trim() : "Varies by state / department").slice(0, 100),
            fee: (typeof generated.fee === "string" && generated.fee.trim()
                ? generated.fee.trim() : "Check the official portal").slice(0, 80),
            officialUrl,
            summary: (typeof generated.summary === "string" && generated.summary.trim()
                ? generated.summary.trim() : `Preparation checklist for ${documentName}.`).slice(0, 500),
            plainSummary: (typeof generated.plainSummary === "string" && generated.plainSummary.trim()
                ? generated.plainSummary.trim() : `A simple checklist to prepare for ${documentName}.`).slice(0, 500),
            sourceNote: (typeof generated.sourceNote === "string" && generated.sourceNote.trim()
                ? generated.sourceNote.trim()
                : "Requirements can vary by state and issuing authority. Check the official portal before applying.").slice(0, 320),
            items
        };

        res.json({ status: "success", data });
    } catch (error) {
        console.error("Sarvam checklist generation failed:", error.message);
        res.status(502).json({ status: "error", message: "Could not generate the checklist. Please try again or use a default document checklist." });
    }
});

// Sarvam UI Translation API
app.post("/api/assistant/translate-ui", providerRateLimiter, async (req, res) => {
    try {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                status: "error",
                message: "Please provide a valid JSON request body."
            });
        }

        const { labels, language } = req.body;

        if (!labels || typeof labels !== "object" ||
            Array.isArray(labels) || typeof language !== "string" ||
            !language.trim()) {
            return res.status(400).json({
                status: "error",
                message: "Please provide valid labels and language."
            });
        }

        const normalizedLanguage = normalizeLanguage(language);
        if (!normalizedLanguage) {
            return res.status(400).json({
                status: "error",
                message: "Unsupported language."
            });
        }

        const labelEntries = Object.entries(labels);
        if (labelEntries.length > MAX_TRANSLATION_LABELS) {
            return res.status(400).json({
                status: "error",
                message: `Too many labels (maximum ${MAX_TRANSLATION_LABELS}).`
            });
        }

        const safeLabels = Object.create(null);
        for (const [name, value] of labelEntries) {
            if (typeof value !== "string") {
                return res.status(400).json({
                    status: "error",
                    message: "All label values must be strings."
                });
            }
            if (value.length > MAX_TRANSLATION_LABEL_LENGTH) {
                return res.status(400).json({
                    status: "error",
                    message: `Label text exceeds the ${MAX_TRANSLATION_LABEL_LENGTH}-character limit.`
                });
            }
            safeLabels[name] = value;
        }

        const { translateUI } = await import("../sarvam-ai/sarvam.mjs");

        const translatedLabels = await translateUI(safeLabels, normalizedLanguage);

        res.json({
            status: "success",
            data: translatedLabels
        });

    } catch (error) {
        console.error("Translation failed:", error.message);

        res.status(502).json({
            status: "error",
            message: "Translation failed."
        });
    }
});

// Sarvam Text-to-Speech API
app.post("/api/voice/speak", providerRateLimiter, async (req, res) => {
    try {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                status: "error",
                message: "Please provide a valid JSON request body."
            });
        }

        const { text, language = "en-IN" } = req.body;

        if (
            typeof text !== "string" ||
            !text.trim() ||
            text.length > 2500 ||
            typeof language !== "string" ||
            !language.trim()
        ) {
            return res.status(400).json({
                status: "error",
                message: "Please provide valid text and language."
            });
        }

        const normalizedLanguage = normalizeLanguage(language);
        if (!normalizedLanguage) {
            return res.status(400).json({
                status: "error",
                message: "Unsupported language."
            });
        }

        const { speak } = await import("../sarvam-ai/sarvam.mjs");

        const audio = await speak(text.trim(), normalizedLanguage);

        res.json({
            status: "success",
            data: {
                audioBase64: audio.toString("base64")
            }
        });

    } catch (error) {
        console.error("Speech generation failed:", error.message);

        res.status(502).json({
            status: "error",
            message: "Speech generation failed."
        });
    }
});

const storageErrorCodes = new Set([
    "EACCES",
    "EPERM",
    "EROFS",
    "ENOENT",
    "EIO",
    "EMFILE",
    "ENFILE",
    "ENAMETOOLONG",
    "ENOTDIR",
    "EISDIR",
    "EEXIST",
    "ENOSPC",
    "EDQUOT"
]);

const multerLimitMessages = {
    LIMIT_FILE_SIZE: { status: 413, message: "Audio file exceeds the 4 MB limit." },
    LIMIT_FILE_COUNT: { status: 400, message: "Only one audio file is allowed." },
    LIMIT_FIELD_COUNT: { status: 400, message: "Too many form fields." },
    LIMIT_PART_COUNT: { status: 400, message: "Too many multipart parts." },
    LIMIT_FIELD_VALUE: { status: 400, message: "Form field exceeds the 8 KB limit." },
    LIMIT_UNEXPECTED_FILE: {
        status: 400,
        message: 'Please upload the audio file using the "audio" field.'
    }
};

// Sarvam Speech-to-Text API
app.post("/api/voice/transcribe", providerRateLimiter, (req, res) => {
    const requestAbortController = new AbortController();
    requestAbortSignals.set(req, requestAbortController.signal);
    const onClientClose = () => {
        if (!res.writableEnded && !requestAbortController.signal.aborted) {
            requestAbortController.abort();
        }
    };
    res.on("close", onClientClose);

    upload.single("audio")(req, res, async (uploadError) => {
        const audioPath = req.file?.path;
        const cleanupAudio = async () => {
            if (!audioPath) return;
            await fs.unlink(audioPath).catch((cleanupError) => {
                if (cleanupError.code !== "ENOENT") {
                    console.error("Failed to remove temporary audio file:", cleanupError.message);
                }
            });
        };

        try {
            if (res.writableEnded || requestAbortController.signal.aborted) {
                return;
            }

            if (uploadError) {
                if (uploadError instanceof multer.MulterError) {
                    const mapped = multerLimitMessages[uploadError.code];

                    return res.status(mapped?.status ?? 400).json({
                        status: "error",
                        message: mapped?.message ?? uploadError.message
                    });
                }

                if (
                    uploadError.code === "UNSUPPORTED_AUDIO_FORMAT" ||
                    uploadError.message === "Unsupported audio format"
                ) {
                    return res.status(400).json({
                        status: "error",
                        message: "Unsupported audio format."
                    });
                }

                if (
                    typeof uploadError.message === "string" &&
                    (uploadError.message.startsWith("Multipart:") ||
                        uploadError.message === "Unexpected end of form" ||
                        uploadError.message === "Malformed part header")
                ) {
                    return res.status(400).json({
                        status: "error",
                        message: "Invalid multipart request."
                    });
                }

                if (uploadError.code === "ENOSPC" || uploadError.code === "EDQUOT") {
                    console.error("Audio storage full:", uploadError.code);

                    return res.status(507).json({
                        status: "error",
                        message: "Insufficient storage to process the audio file."
                    });
                }

                if (uploadError.syscall || storageErrorCodes.has(uploadError.code)) {
                    console.error("Audio storage failed:", uploadError.code || uploadError.syscall);

                    return res.status(500).json({
                        status: "error",
                        message: "Failed to store uploaded audio file."
                    });
                }

                console.error("Audio upload failed:", uploadError.message);

                return res.status(500).json({
                    status: "error",
                    message: "Audio upload failed."
                });
            }

            if (!audioPath) {
                return res.status(400).json({
                    status: "error",
                    message: 'Please provide an audio file in the "audio" field.'
                });
            }

            const durationSeconds = await getAudioDurationSeconds(audioPath, req.file.mimetype, {
                maxSeconds: MAX_AUDIO_DURATION_SECONDS,
                abortSignal: requestAbortController.signal
            });
            if (durationSeconds === null) {
                return res.status(422).json({
                    status: "error",
                    message: "Unable to verify audio duration. Please upload a supported audio format."
                });
            }
            if (durationSeconds > MAX_AUDIO_DURATION_SECONDS) {
                return res.status(400).json({
                    status: "error",
                    message: "Audio duration exceeds the 30-second limit."
                });
            }

            if (res.writableEnded || requestAbortController.signal.aborted) {
                return;
            }

            const { transcribe } = await import("../sarvam-ai/sarvam.mjs");

            const transcript = await transcribe(audioPath, {
                abortSignal: requestAbortController.signal
            });

            if (res.writableEnded || requestAbortController.signal.aborted) {
                return;
            }

            res.json({
                status: "success",
                data: { transcript }
            });
        } catch (error) {
            if (res.writableEnded || requestAbortController.signal.aborted) {
                return;
            }

            if (error instanceof AudioProbeTimeoutError || error?.code === "AUDIO_PROBE_TIMEOUT") {
                console.error("Audio inspection timed out.");

                return res.status(504).json({
                    status: "error",
                    message: "Audio inspection timed out."
                });
            }

            if (error instanceof AudioProbeError || error?.code === "AUDIO_PROBE_ERROR") {
                console.error("Audio inspection failed:", error.causeCode || error.code);

                return res.status(500).json({
                    status: "error",
                    message: "Audio validation failed."
                });
            }

            if (
                error?.code === "TRANSCRIPTION_TIMEOUT" ||
                error?.name === "SarvamAITimeoutError"
            ) {
                console.error("Transcription timed out.");

                return res.status(504).json({
                    status: "error",
                    message: "Transcription timed out."
                });
            }

            console.error("Transcription failed:", error?.message || error);

            res.status(502).json({
                status: "error",
                message: "Transcription failed."
            });
        } finally {
            res.off("close", onClientClose);
            requestAbortSignals.delete(req);
            await cleanupAudio();
        }
    });
});

// MVP Eligibility Check (pure demo estimate; zero paid provider calls)
app.post("/api/eligibility/check", (req, res) => {
    const outcome = evaluateEligibility(req.body);
    if (!outcome.ok) {
        return res.status(400).json({
            status: "error",
            message: outcome.error
        });
    }

    res.json({
        status: "success",
        data: outcome.data
    });
});

// MVP Application Tracker Persistence (Supabase PostgREST + RLS, zero service_role)
function sendSupabaseError(res, error) {
    if (
        error instanceof SupabaseConfigError ||
        error instanceof SupabaseAuthError ||
        error instanceof SupabaseValidationError ||
        error instanceof SupabaseRequestError
    ) {
        return res.status(error.statusCode).json({
            status: "error",
            message: error.message
        });
    }

    console.error("Application storage error:", error?.code || error?.name || "UNKNOWN_ERROR");
    return res.status(500).json({
        status: "error",
        message: "Internal server error."
    });
}

async function authenticateApplicationRequest(req) {
    getSupabaseConfig();
    const accessToken = extractBearerToken(req.headers.authorization);
    if (!accessToken) {
        throw new SupabaseAuthError("Authentication required.");
    }
    const user = await getAuthenticatedUser(accessToken);
    return { accessToken, user };
}

app.get("/api/applications", async (req, res) => {
    try {
        const { accessToken } = await authenticateApplicationRequest(req);
        const stage = validateStageFilter(req.query?.stage);
        const query = {
            select: APPLICATION_SELECT,
            order: "last_update.desc"
        };
        if (stage) {
            query.stage = `eq.${stage}`;
        }

        const rows = await supabaseRest("applications", {
            accessToken,
            method: "GET",
            query
        });

        if (!rows.every(isValidApplicationRow)) {
            throw new SupabaseRequestError("Database request failed.", 502, "SUPABASE_INVALID_RESPONSE");
        }

        res.json({
            status: "success",
            data: rows.map(mapApplicationRow)
        });
    } catch (error) {
        sendSupabaseError(res, error);
    }
});

app.post("/api/applications", async (req, res) => {
    try {
        const { accessToken, user } = await authenticateApplicationRequest(req);
        const payload = validateCreateApplication(req.body);
        const rows = await supabaseRest("applications", {
            accessToken,
            method: "POST",
            query: { select: APPLICATION_SELECT },
            prefer: "return=representation",
            body: {
                ...payload,
                user_id: user.id
            }
        });

        const created = rows[0];
        if (!isValidApplicationRow(created)) {
            throw new SupabaseRequestError("Database request failed.", 502, "SUPABASE_INVALID_RESPONSE");
        }

        res.status(201).json({
            status: "success",
            data: mapApplicationRow(created)
        });
    } catch (error) {
        sendSupabaseError(res, error);
    }
});

app.patch("/api/applications/:id", async (req, res) => {
    try {
        const { accessToken } = await authenticateApplicationRequest(req);
        const { id } = req.params;
        if (!isUuid(id)) {
            throw new SupabaseValidationError("Invalid application ID.");
        }

        const patch = validateUpdateApplication(req.body);
        const rows = await supabaseRest("applications", {
            accessToken,
            method: "PATCH",
            query: {
                id: `eq.${id}`,
                select: APPLICATION_SELECT
            },
            prefer: "return=representation",
            body: patch
        });

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Application not found."
            });
        }
        const updated = rows[0];
        if (!isValidApplicationRow(updated)) {
            throw new SupabaseRequestError("Database request failed.", 502, "SUPABASE_INVALID_RESPONSE");
        }

        res.json({
            status: "success",
            data: mapApplicationRow(updated)
        });
    } catch (error) {
        sendSupabaseError(res, error);
    }
});

app.delete("/api/applications/:id", async (req, res) => {
    try {
        const { accessToken } = await authenticateApplicationRequest(req);
        const { id } = req.params;
        if (!isUuid(id)) {
            throw new SupabaseValidationError("Invalid application ID.");
        }

        const rows = await supabaseRest("applications", {
            accessToken,
            method: "DELETE",
            query: {
                id: `eq.${id}`,
                select: "id"
            },
            prefer: "return=representation"
        });

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Application not found."
            });
        }
        const deleted = rows[0];
        if (!isValidDeletedRow(deleted)) {
            throw new SupabaseRequestError("Database request failed.", 502, "SUPABASE_INVALID_RESPONSE");
        }

        res.json({
            status: "success",
            data: { id: deleted.id, deleted: true }
        });
    } catch (error) {
        sendSupabaseError(res, error);
    }
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "CivicStep backend is running!"
    });
});

const bodyParserErrors = {
    "entity.parse.failed": { status: 400, message: "Invalid JSON payload." },
    "entity.too.large": { status: 413, message: "Request body is too large." },
    "charset.unsupported": { status: 415, message: "Unsupported charset." },
    "encoding.unsupported": { status: 415, message: "Unsupported content encoding." }
};

// Error-handling middleware for body-parser and unexpected errors
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    const mappedBodyError = bodyParserErrors[err?.type];
    if (mappedBodyError) {
        return res.status(mappedBodyError.status).json({
            status: "error",
            message: mappedBodyError.message
        });
    }

    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            status: "error",
            message: "Invalid JSON payload."
        });
    }

    console.error("Unhandled server error:", err?.message || err);

    res.status(500).json({
        status: "error",
        message: "Internal server error."
    });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`CivicStep backend running on port ${PORT}`);
    });
}

app.MAX_CHAT_MESSAGE_LENGTH = MAX_CHAT_MESSAGE_LENGTH;
app.parseTrustProxySetting = parseTrustProxySetting;
app.createRateLimiter = createRateLimiter;

module.exports = app;
