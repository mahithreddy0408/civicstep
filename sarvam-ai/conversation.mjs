// Chat that remembers the conversation, so follow-up questions keep their topic.
import { SarvamAIClient } from "sarvamai";

const SYSTEM_PROMPT = `You are CivicStep, a helper for government services in India.

How to reply:
- Read the whole conversation. Answer the latest message about the SAME service being discussed, unless the user clearly starts a new one.
- A document mentioned by the user (for example Aadhaar or PAN) is part of the current topic. It does not change the topic.
- If the user says they do not have a document, or that it was not accepted, never suggest that document again. Offer other accepted options, or ask what documents they do have.
- Answer only what was asked, in a few short sentences. Ask one question if you need more detail.
- When the user asks how to apply or renew or asks about a document registration, Give the Summary, specify the document/certificate needed for that particular subject in the layout section later. such as 10th marksheet for DOB proof, Aadhar card for address proof if person is asking any other document instead of aadhar and use the layout:

Documents required:
1. Document/certificate 

Steps:
1. Step

- Give a link only when asked for one or when explaining how to apply.
- Plain text only, no Markdown. Under 500 words.
- If you are not sure about a rule, fee or document, say so and tell the user to check the official portal.

Official links:
Passport: https://www.passportindia.gov.in
Aadhaar: https://uidai.gov.in
Voter ID: https://voters.eci.gov.in
Scholarships: https://scholarships.gov.in
Karnataka certificates: https://nadakacheri.karnataka.gov.in
Anything else: https://services.india.gov.in
Never make up another link.`;

let client;

export async function chat(message, history = []) {
  if (process.env.SARVAM_MOCK === "true") return `Mock answer to: ${message}`;

  client ??= new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY });
  const res = await client.chat.completionsV2({
    model: "sarvam-105b-conversations",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      ...history,
      { role: "user", content: message },
    ],
  });
  return res.choices[0].message.content
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*|`/g, "")
    .trim();
}

const CHECKLIST_SYSTEM_PROMPT = `You generate practical document-application checklists for CivicStep, an Indian government-services helper.

Return ONLY one valid JSON object. Do not use Markdown or code fences. Use exactly this shape:
{
  "title": "document/service name",
  "category": "Identity & IDs | Certificates | Welfare & Benefits | Travel & Driving | Health | Education & Jobs | Housing & Land",
  "department": "responsible government department, or a cautious general label",
  "estimatedTime": "officially supported estimate, otherwise 'Varies by state / department'",
  "fee": "officially supported fee, otherwise 'Check the official portal'",
  "officialUrl": "an official HTTPS government URL; if unsure use https://services.india.gov.in",
  "summary": "brief description of what the document/service is for",
  "plainSummary": "same meaning in simple everyday English",
  "sourceNote": "one sentence explaining that exact requirements may vary and users should verify on the official portal",
  "items": [
    {
      "label": "clear checklist item",
      "plainLabel": "same item in simple everyday English",
      "required": true,
      "group": "Documents to carry | Before you go | At the counter",
      "note": "optional short condition or state-specific caveat"
    }
  ]
}

Rules:
- Generate 5 to 8 useful, distinct items specific to the named document/application.
- Do not mark items as completed. Completion is always handled by the user in the app.
- Use only the three exact group names shown above.
- Mark an item required only when it is generally required by an official central source; otherwise mark it optional and explain when it applies.
- Do not invent fees, processing times, department names, or government URLs. If uncertain, use the cautious fallback text in the schema.
- Do not pretend that requirements are identical across Indian states. Note when the issuing authority or state portal may vary.
- Include useful preparation steps, the application form / acknowledgement step where relevant, and a reminder to keep the receipt or application number.
- Do not ask the user questions. The only input is the document or service name.
- Never request Aadhaar number, bank details, OTPs, passwords, or other sensitive personal data as checklist text.`;

export async function generateChecklist(documentName) {
  if (process.env.SARVAM_MOCK === "true") {
    return {
      title: documentName,
      category: "Certificates",
      department: "Relevant government department",
      estimatedTime: "Varies by state / department",
      fee: "Check the official portal",
      officialUrl: "https://services.india.gov.in",
      summary: `A preparation checklist for ${documentName}.`,
      plainSummary: `A simple list to help you prepare for ${documentName}.`,
      sourceNote: "This is a demo checklist. Verify the exact requirements with the official issuing authority.",
      items: [
        { label: "Check the official application portal and current instructions", plainLabel: "Read the latest instructions on the official government website", required: true, group: "Before you go" },
        { label: "Keep a valid identity proof ready", plainLabel: "Keep an ID proof ready", required: true, group: "Documents to carry" },
        { label: "Keep the relevant address or eligibility proof ready", plainLabel: "Keep proof of your address or eligibility ready", required: false, group: "Documents to carry" },
        { label: "Complete the application form with matching details", plainLabel: "Fill in the form carefully and check your details", required: true, group: "Before you go" },
        { label: "Save the acknowledgement or application number", plainLabel: "Save the receipt or application number", required: true, group: "At the counter" }
      ]
    };
  }

  client ??= new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY });
  const res = await client.chat.completionsV2({
    model: "sarvam-105b-conversations",
    messages: [
      { role: "system", content: CHECKLIST_SYSTEM_PROMPT },
      { role: "user", content: `Create a checklist for: ${documentName}` }
    ]
  });

  const content = res.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Sarvam returned an empty checklist.");
  }

  const jsonText = content.trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const firstBrace = jsonText.indexOf("{");
  const lastBrace = jsonText.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error("Sarvam returned an invalid checklist format.");
  }
  return JSON.parse(jsonText.slice(firstBrace, lastBrace + 1));
}
