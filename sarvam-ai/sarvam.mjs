import fs from "node:fs";
import { SarvamAIClient } from "sarvamai";

let client;
const sarvam = () =>
  (client ??= new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY }));
const mock = () => process.env.SARVAM_MOCK === "true";

// 1. Question -> answer
export async function chat(message) {
  if (mock()) return `Mock answer to: ${message}`;
  const res = await sarvam().chat.completionsV2({
    model: "sarvam-105b-conversations",
    messages: [{ role: "user", content: message }],
  });
  return res.choices[0].message.content;
}

// 2. Voice recording (file path) -> text
export async function transcribe(audioPath) {
  if (mock()) return "Mock transcript";
  const res = await sarvam().speechToText.transcribe({
    file: fs.createReadStream(audioPath),
    model: "saaras:v4",
    mode: "transcribe",
  });
  return res.transcript;
}

// 3. Text -> voice (WAV audio data)
export async function speak(text, language = "en-IN") {
  if (mock()) return Buffer.alloc(0);
  const res = await sarvam().textToSpeech.convert({
    text,
    language_code: language,
    model: "bulbul:v4-flash",
    speaker: "simran_en_customer",
  });
  return Buffer.from(res.audios.join(""), "base64");
}

// 4. English -> regional language
const cache = new Map(); // avoids paying twice for the same text

export async function translate(text, language) {
  if (language === "en-IN") return text;
  if (mock()) return `[${language}] ${text}`;
  const key = `${language}:${text}`;
  if (!cache.has(key)) {
    const res = await sarvam().text.translate({
      input: text,
      source_language_code: "en-IN",
      target_language_code: language,
    });
    cache.set(key, res.translated_text ?? res.translatedText);
  }
  return cache.get(key);
}

// Translates all UI labels, e.g. { ask: "Ask", title: "Welcome" }
export async function translateUI(labels, language) {
  const result = {};
  for (const [name, text] of Object.entries(labels)) {
    result[name] = await translate(text, language);
  }
  return result;
}