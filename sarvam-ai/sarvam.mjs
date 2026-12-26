import fs from "node:fs";
import { SarvamAIClient } from "sarvamai";

const SYSTEM_PROMPT = `You are CivicStep, a helper for government services in India.

Format every reply in plain text, with no Markdown symbols such as ** or #.
For a question about a service, use this layout and put each item on its own line:

Facts about Aadhaar: first-time enrolment is done only in person at an enrolment centre and is free.
Do not mention a fee or an online option unless you are sure it applies to this exact service.

While explaining the documents, be specific about it. for example, for date of birth proof, be specific as 10th class Marksheet. same for other all certificates/documents. consider the user as toddler and explain briefly.
Documents needed:
- item

while giving steps, give the referral links (if any), nearby location/venues according to user location etc.
Steps:
1. step


Where to apply: office or official online portal.
Note: ask the user to verify details on the official portal.

Keep it under 150 words. Reply in the user's language.
For greetings, answer in one or two sentences without the layout.
If you are not sure of a fee, date, rule or website, say so instead of guessing.
For questions unrelated to government services, politely say what you can help with.`;

export const SUPPORTED_LANGUAGES = Object.freeze([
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

const LOWER_TO_CANONICAL_LANGUAGE = new Map(
  SUPPORTED_LANGUAGES.map((code) => [code.toLowerCase(), code])
);

export function normalizeLanguage(language) {
  if (typeof language !== "string") return null;
  const trimmed = language.trim();
  if (!trimmed) return null;
  return LOWER_TO_CANONICAL_LANGUAGE.get(trimmed.toLowerCase()) ?? null;
}

let client;
const sarvam = () =>
  (client ??= new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY }));
const mock = () => process.env.SARVAM_MOCK === "true";

const stripMarkdown = (text) =>
  text
    .replace(/^#{1,6}\s+/gm, "") // headings
    .replace(/\*\*/g, "") // bold
    .replace(/^\s*-{3,}\s*$/gm, "") // divider lines
    .replace(/`/g, "")
    .replace(/\n{3,}/g, "\n\n") // extra blank lines
    .trim();

// 1. Question -> answer
export async function chat(message) {
  if (mock()) return `Mock answer to: ${message}`;
  const res = await sarvam().chat.completionsV2({
    model: "sarvam-105b-conversations",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: message },
    ],
  });
  return stripMarkdown(res.choices[0].message.content);
}

const DEFAULT_TRANSCRIBE_TIMEOUT_MS = 30_000;
const TRANSCRIBE_MAX_RETRIES = 1;

export class TranscriptionTimeoutError extends Error {
  constructor(message = "Transcription timed out.") {
    super(message);
    this.name = "TranscriptionTimeoutError";
    this.code = "TRANSCRIPTION_TIMEOUT";
    this.statusCode = 504;
  }
}

function getTranscribeTimeoutMs(override) {
  const value = override ?? Number(process.env.SARVAM_TRANSCRIBE_TIMEOUT_MS);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_TRANSCRIBE_TIMEOUT_MS;
}

// 2. Voice recording (file path) -> text
export async function transcribe(audioPath, options = {}) {
  if (mock()) return "Mock transcript";

  const externalSignal = options?.abortSignal;
  if (externalSignal?.aborted) {
    throw externalSignal.reason ?? Object.assign(new Error("Transcription aborted."), { name: "AbortError" });
  }

  const timeoutMs = getTranscribeTimeoutMs(options?.timeoutMs);
  const deadline = Date.now() + timeoutMs;
  const createStream = options?.createReadStream ?? fs.createReadStream;
  const sttFn = options?.transcribeFn ?? ((req, opts) => sarvam().speechToText.transcribe(req, opts));
  const combinedController = new AbortController();
  let timedOut = false;
  let intentionalDestroy = false;
  let unrelatedStreamError = null;
  let fileStream;

  const destroyFileStream = (reason) => {
    if (fileStream && !fileStream.destroyed) {
      intentionalDestroy = true;
      fileStream.destroy(reason);
    }
  };

  const onStreamError = (err) => {
    // Prevent unhandled EventEmitter errors when destroying without an attached consumer.
    // Preserve unrelated read errors so they are not silently swallowed.
    if (!intentionalDestroy && !unrelatedStreamError) {
      unrelatedStreamError = err;
    }
  };

  const onExternalAbort = () => {
    const reason =
      externalSignal.reason ?? Object.assign(new Error("Transcription aborted."), { name: "AbortError" });
    if (!combinedController.signal.aborted) {
      combinedController.abort(reason);
    }
    destroyFileStream(reason);
  };

  if (externalSignal) {
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    const timeoutError = new TranscriptionTimeoutError();
    if (!combinedController.signal.aborted) {
      combinedController.abort(timeoutError);
    }
    destroyFileStream(timeoutError);
  }, timeoutMs);

  try {
    fileStream = createStream(audioPath);
    fileStream.on("error", onStreamError);

    const res = await sttFn(
      {
        file: fileStream,
        model: "saaras:v4",
        mode: "transcribe",
      },
      {
        timeoutInSeconds: timeoutMs / 1000,
        maxRetries: TRANSCRIBE_MAX_RETRIES,
        abortSignal: combinedController.signal,
      }
    );

    if (externalSignal?.aborted) {
      throw (
        externalSignal.reason ??
        Object.assign(new Error("Transcription aborted."), { name: "AbortError" })
      );
    }

    if (timedOut || Date.now() >= deadline) {
      throw new TranscriptionTimeoutError();
    }

    if (unrelatedStreamError) {
      throw unrelatedStreamError;
    }

    return res.transcript;
  } catch (error) {
    if (externalSignal?.aborted) {
      throw externalSignal.reason ?? error;
    }
    if (timedOut || error?.name === "SarvamAITimeoutError") {
      throw new TranscriptionTimeoutError();
    }
    if (unrelatedStreamError && !error) {
      throw unrelatedStreamError;
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
    if (fileStream && !fileStream.destroyed) {
      intentionalDestroy = true;
      fileStream.destroy();
    }
    // Keep onStreamError attached until close so async post-destroy errors cannot crash the process.
    if (fileStream && !fileStream.closed) {
      fileStream.once("close", () => {
        fileStream.removeListener("error", onStreamError);
      });
    } else if (fileStream) {
      fileStream.removeListener("error", onStreamError);
    }
  }
}

// 3. Text -> voice (WAV audio data)
export async function speak(text, language = "en-IN") {
  const normalizedLanguage = normalizeLanguage(language);
  if (!normalizedLanguage) {
    throw new Error("Unsupported language.");
  }
  if (mock()) return Buffer.alloc(0);
  const res = await sarvam().textToSpeech.convert({
    text,
    language_code: normalizedLanguage,
    model: "bulbul:v4-flash",
    speaker: "simran_en_customer",
  });
  return Buffer.from(res.audios.join(""), "base64");
}

// 4. English -> regional language (bounded LRU + TTL cache with in-flight deduplication)
const DEFAULT_TRANSLATE_CACHE_MAX = 500;
const DEFAULT_TRANSLATE_CACHE_TTL_MS = 60 * 60 * 1000;

function getPositiveInt(raw, fallback) {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const cache = new Map();
const pendingTranslations = new Map();
let cacheEpoch = 0;

export function clearTranslationCache() {
  cacheEpoch += 1;
  cache.clear();
  pendingTranslations.clear();
}

export function getTranslationCacheStats() {
  return {
    size: cache.size,
    pending: pendingTranslations.size,
  };
}

function getCachedTranslation(key, now) {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (now >= entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  // Refresh insertion order for LRU eviction
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function setCachedTranslation(key, value, now, maxEntries, ttlMs) {
  if (cache.has(key)) {
    cache.delete(key);
  }
  cache.set(key, { value, expiresAt: now + ttlMs });
  while (cache.size > maxEntries) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
}

export async function translate(text, language, options = {}) {
  const normalizedLanguage = normalizeLanguage(language);
  if (!normalizedLanguage) {
    throw new Error("Unsupported language.");
  }
  if (normalizedLanguage === "en-IN") return text;
  if (mock()) return `[${normalizedLanguage}] ${text}`;

  const nowFn = options.now ?? Date.now;
  const maxEntries = getPositiveInt(
    options.maxEntries ?? process.env.SARVAM_TRANSLATE_CACHE_MAX,
    DEFAULT_TRANSLATE_CACHE_MAX
  );
  const ttlMs = getPositiveInt(
    options.ttlMs ?? process.env.SARVAM_TRANSLATE_CACHE_TTL_MS,
    DEFAULT_TRANSLATE_CACHE_TTL_MS
  );
  const translateFn = options.translateFn ?? ((req) => sarvam().text.translate(req));

  const key = JSON.stringify([normalizedLanguage, text]);
  const cached = getCachedTranslation(key, nowFn());
  if (cached !== undefined) {
    return cached;
  }

  const inFlight = pendingTranslations.get(key);
  if (inFlight) {
    return inFlight;
  }

  const requestEpoch = cacheEpoch;
  let promise;
  promise = (async () => {
    const res = await translateFn({
      input: text,
      source_language_code: "en-IN",
      target_language_code: normalizedLanguage,
    });
    const translated = res.translated_text ?? res.translatedText;
    if (requestEpoch === cacheEpoch) {
      setCachedTranslation(key, translated, nowFn(), maxEntries, ttlMs);
    }
    return translated;
  })().finally(() => {
    if (pendingTranslations.get(key) === promise) {
      pendingTranslations.delete(key);
    }
  });

  pendingTranslations.set(key, promise);
  return promise;
}

// Translates all UI labels, e.g. { ask: "Ask", title: "Welcome" }
export async function translateUI(labels, language, options = {}) {
  const normalizedLanguage = normalizeLanguage(language);
  if (!normalizedLanguage) {
    throw new Error("Unsupported language.");
  }
  const result = Object.create(null);
  for (const [name, text] of Object.entries(labels)) {
    result[name] = await translate(text, normalizedLanguage, options);
  }
  return result;
}
