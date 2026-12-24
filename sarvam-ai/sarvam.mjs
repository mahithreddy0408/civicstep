import { SarvamAIClient } from "sarvamai";

let client;

export async function askSarvam(question) {
  if (typeof question !== "string" || !question.trim()) {
    throw new TypeError("question must be a non-empty string");
  }

  // Lets teammates work without a key or spending credits
  if (process.env.SARVAM_MOCK === "true") {
    return `Mock answer to: ${question}`;
  }

  // Created on first use, so a missing key won't crash the backend at startup
  client ??= new SarvamAIClient({
    apiSubscriptionKey: process.env.SARVAM_API_KEY,
  });

  const response = await client.chat.completionsV2({
    model: "sarvam-105b-conversations",
    messages: [{ role: "user", content: question.trim() }],
  });
  return response.choices[0].message.content;
}