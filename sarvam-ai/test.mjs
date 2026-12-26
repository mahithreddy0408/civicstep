import fs from "node:fs";
import { chat, transcribe, speak, translateUI } from "./sarvam.mjs";

console.log("Chat:", await chat("Explain me the guide to apply for aadhar card in india"));

console.log("UI:", await translateUI({ ask: "Ask", title: "Welcome" }, "kn-IN"));

fs.writeFileSync("test.wav", await speak("Hello, how are you?"));
console.log("Speak: saved test.wav");

console.log("Transcript:", await transcribe("test.wav"));