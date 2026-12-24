import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ExternalLink,
  MapPin,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { SCHEMES, SERVICES, SERVICES_BY_ID, t } from '../../data';
import { useApp } from '../../context/AppContext';
import type { GovService, Language } from '../../types/civic';
import { getSpeechLocale } from '../../utils/storage';
import { AudioButton, Badge, Button, Card } from '../ui';

/* -------------------------------------------------------------------------- */
/* Minimal Web Speech Recognition types                                        */
/* -------------------------------------------------------------------------- */

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/* -------------------------------------------------------------------------- */
/* Multilingual Copy & Quick Prompt Chips                                      */
/* -------------------------------------------------------------------------- */

const COPY = {
  title: {
    en: 'Sahaya Voice Assist',
    kn: 'ಸಹಾಯ ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ',
    hi: 'सहाय वॉइस सहायक',
  },
  subtitle: {
    en: 'Speak or type in English, ಕನ್ನಡ, or हिन्दी. Ask about any document, scheme, or nearby office.',
    kn: 'English, ಕನ್ನಡ ಅಥವಾ हिन्दी ಯಲ್ಲಿ ಮಾತನಾಡಿ ಅಥವಾ ಬರೆಯಿರಿ. ದಾಖಲೆ, ಯೋಜನೆ ಅಥವಾ ಕಚೇರಿ ಬಗ್ಗೆ ಕೇಳಿ.',
    hi: 'English, ಕನ್ನಡ या हिन्दी में बोलें या लिखें। किसी भी दस्तावेज़, योजना या नज़दीकी दफ़्तर के बारे में पूछें।',
  },
  tapToSpeak: {
    en: 'Tap to speak',
    kn: 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ',
    hi: 'बोलने के लिए टैप करें',
  },
  listening: {
    en: 'Listening… speak clearly',
    kn: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ… ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ',
    hi: 'सुन रहा हूँ… साफ़ बोलें',
  },
  micUnavailable: {
    en: 'Voice input isn’t supported in this browser — tap any quick prompt or type below.',
    kn: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮೈಕ್ ಬೆಂಬಲವಿಲ್ಲ — ಕೆಳಗಿನ ಪ್ರಶ್ನೆಗಳನ್ನು ಒತ್ತಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    hi: 'इस ब्राउज़र में माइक उपलब्ध नहीं है — नीचे कोई त्वरित प्रश्न चुनें या टाइप करें।',
  },
  quickPrompts: {
    en: 'Try asking',
    kn: 'ಇದನ್ನು ಕೇಳಿ ನೋಡಿ',
    hi: 'यह पूछकर देखें',
  },
  inputPlaceholder: {
    en: 'Type your question in any language…',
    kn: 'ಯಾವುದೇ ಭಾಷೆಯಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಬರೆಯಿರಿ…',
    hi: 'अपना सवाल किसी भी भाषा में लिखें…',
  },
  send: { en: 'Ask', kn: 'ಕೇಳಿ', hi: 'पूछें' },
  openChecklist: { en: 'Open checklist', kn: 'ಪಟ್ಟಿ ತೆರೆಯಿರಿ', hi: 'सूची खोलें' },
  openMatcher: { en: 'Open Scheme Matcher', kn: 'ಯೋಜನೆ ಹೊಂದಾಣಿಕೆ ತೆರೆಯಿರಿ', hi: 'योजना मैचर खोलें' },
  openOfficeReady: { en: 'Open Office-Ready', kn: 'ಕಚೇರಿ ಸಿದ್ಧತೆ ತೆರೆಯಿರಿ', hi: 'ऑफिस-रेडी खोलें' },
  readinessLabel: { en: 'Readiness', kn: 'ಸಿದ್ಧತೆ', hi: 'तैयारी' },
  docsReady: { en: 'docs ready', kn: 'ದಾಖಲೆಗಳು ಸಿದ್ಧ', hi: 'दस्तावेज़ तैयार' },
  directions: { en: 'Directions', kn: 'ದಿಕ್ಕುಗಳು', hi: 'रास्ता' },
  you: { en: 'You', kn: 'ನೀವು', hi: 'आप' },
  sahaya: { en: 'Sahaya', kn: 'ಸಹಾಯ', hi: 'सहाय' },
  onDeviceNote: {
    en: 'Local assistant · works smoothly even on slow connections',
    kn: 'ಸ್ಥಳೀಯ ಸಹಾಯಕ · ನಿಧಾನ ಇಂಟರ್ನೆಟ್‌ನಲ್ಲೂ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
    hi: 'स्थानीय सहायक · धीमे इंटरनेट पर भी आसानी से चलता है',
  },
} as const;

const QUICK_PROMPTS: { text: string; lang: Language }[] = [
  { text: 'I need an income certificate', lang: 'en' },
  { text: 'ನನಗೆ ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ ಬೇಕು', lang: 'kn' },
  { text: 'आधार कार्ड का पता बदलना है', lang: 'hi' },
  { text: 'What schemes can I get?', lang: 'en' },
  { text: 'Show missing documents', lang: 'en' },
  { text: 'Nearest office directions', lang: 'en' },
];

type AssistantAction =
  | { type: 'service'; service: GovService }
  | { type: 'schemes'; count: number }
  | { type: 'missing'; service: GovService; missingNames: string[] }
  | { type: 'office'; service: GovService };

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  replyLang: Language;
  action?: AssistantAction;
};

/* -------------------------------------------------------------------------- */
/* Local Intent Matcher                                                        */
/* -------------------------------------------------------------------------- */

function matchIntent(
  query: string,
  lang: Language,
  activeServiceId: string,
  getDocStatus: (serviceId: string, docId: string) => string
): { text: string; replyLang: Language; action?: AssistantAction } {
  const q = query.toLowerCase();

  // Detect spoken script for respectful language matching
  const hasKannada = /[\u0C80-\u0CFF]/.test(query);
  const hasHindi = /[\u0900-\u097F]/.test(query);
  const replyLang: Language = hasKannada ? 'kn' : hasHindi ? 'hi' : lang;

  // Missing docs query
  if (
    q.includes('missing') ||
    q.includes('pending') ||
    q.includes('checklist') ||
    q.includes('ಬಾಕಿ') ||
    q.includes('बाकी') ||
    q.includes('कमी')
  ) {
    const svc = SERVICES_BY_ID[activeServiceId] ?? SERVICES[0];
    const missingDocs = svc.documents
      .filter((d) => d.required && getDocStatus(svc.id, d.id) !== 'have')
      .map((d) => t(d.name, replyLang));

    const text =
      missingDocs.length === 0
        ? replyLang === 'kn'
          ? `${t(svc.shortName, replyLang)} ಗಾಗಿ ನಿಮ್ಮ ಎಲ್ಲಾ ಕಡ್ಡಾಯ ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗಿವೆ.`
          : replyLang === 'hi'
            ? `${t(svc.shortName, replyLang)} के लिए आपके सभी ज़रूरी दस्तावेज़ तैयार हैं।`
            : `All required documents for ${t(svc.shortName, replyLang)} are marked ready.`
        : replyLang === 'kn'
          ? `${t(svc.shortName, replyLang)} ಗಾಗಿ ಬಾಕಿ ಇರುವ ದಾಖಲೆಗಳು: ${missingDocs.join(', ')}.`
          : replyLang === 'hi'
            ? `${t(svc.shortName, replyLang)} के लिए बाकी दस्तावेज़: ${missingDocs.join(', ')}।`
            : `For ${t(svc.shortName, replyLang)}, you still need: ${missingDocs.join(', ')}.`;

    return {
      text,
      replyLang,
      action: { type: 'missing', service: svc, missingNames: missingDocs },
    };
  }

  // Office / directions query
  if (
    q.includes('office') ||
    q.includes('direction') ||
    q.includes('near') ||
    q.includes('where') ||
    q.includes('ಕಚೇರಿ') ||
    q.includes('दफ़्तर') ||
    q.includes('केंद्र')
  ) {
    const svc = SERVICES_BY_ID[activeServiceId] ?? SERVICES[0];
    const office = svc.offices[0];
    const text =
      replyLang === 'kn'
        ? `ಹತ್ತಿರದ ಕಚೇರಿ: ${t(office.name, replyLang)} (${office.distanceKm} km). ಉತ್ತಮ ಸಮಯ: ${t(office.bestTime, replyLang)}.`
        : replyLang === 'hi'
          ? `नज़दीकी दफ़्तर: ${t(office.name, replyLang)} (${office.distanceKm} km)। उत्तम समय: ${t(office.bestTime, replyLang)}।`
          : `Nearest counter: ${t(office.name, replyLang)} (${office.distanceKm} km away). Best time to visit: ${t(office.bestTime, replyLang)}.`;

    return { text, replyLang, action: { type: 'office', service: svc } };
  }

  // Scheme matcher query
  if (
    q.includes('scheme') ||
    q.includes('benefit') ||
    q.includes('gruha') ||
    q.includes('pension') ||
    q.includes('ಯೋಜನೆ') ||
    q.includes('योजना')
  ) {
    const text =
      replyLang === 'kn'
        ? `ನಮ್ಮ ಬಳಿ ${SCHEMES.length} ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಯೋಜನೆಗಳಿವೆ. 3 ಸರಳ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ ನಿಮಗೆ ಅರ್ಹವಾದ ಯೋಜನೆಗಳನ್ನು ನೋಡಿ.`
        : replyLang === 'hi'
          ? `हमारे पास ${SCHEMES.length} कर्नाटक और केंद्रीय योजनाएँ हैं। 3 आसान सवालों के जवाब देकर अपनी पात्र योजनाएँ देखें।`
          : `We have ${SCHEMES.length} Karnataka & Central schemes indexed. Answer 3 quick questions in Scheme Matcher to see which ones fit you.`;

    return { text, replyLang, action: { type: 'schemes', count: SCHEMES.length } };
  }

  // Specific Service matching
  const keywords: { id: string; terms: string[] }[] = [
    { id: 'income-cert', terms: ['income', 'salary', 'ಆದಾಯ', 'आय'] },
    { id: 'aadhaar', terms: ['aadhaar', 'aadhar', 'address', 'mobile', 'ಆಧಾರ್', 'ವಿಳಾಸ', 'आधार', 'पता'] },
    { id: 'pan', terms: ['pan', 'tax', 'ಪ್ಯಾನ್', 'पैन'] },
    { id: 'ration-card', terms: ['ration', 'bpl', 'apl', 'ರೇಷನ್', 'राशन'] },
    { id: 'passport', terms: ['passport', 'travel', 'ಪಾಸ್‌ಪೋರ್ಟ್', 'पासपोर्ट'] },
    { id: 'caste-cert', terms: ['caste', 'ಜಾತಿ', 'जाति'] },
    { id: 'driving-license', terms: ['driving', 'license', 'licence', 'dl', 'ಡ್ರೈವಿಂಗ್', 'लाइसेंस'] },
    { id: 'voter-id', terms: ['voter', 'epic', 'election', 'ಮತದಾರ', 'वोटर'] },
    { id: 'scholarship', terms: ['scholarship', 'ssp', 'student', 'ವಿದ್ಯಾರ್ಥಿವೇತನ', 'छात्रवृत्ति'] },
  ];

  for (const entry of keywords) {
    if (entry.terms.some((term) => q.includes(term))) {
      const svc = SERVICES_BY_ID[entry.id];
      if (svc) {
        const text = `${t(svc.name, replyLang)}: ${t(svc.plainSummary, replyLang)}`;
        return { text, replyLang, action: { type: 'service', service: svc } };
      }
    }
  }

  // Fallback friendly guidance
  const fallback =
    replyLang === 'kn'
      ? `ನಾನು ನಿಮಗೆ ಆಧಾರ್, ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ, ರೇಷನ್ ಕಾರ್ಡ್, ಯೋಜನೆಗಳು ಮತ್ತು ಹತ್ತಿರದ ಕಚೇರಿಗಳ ಬಗ್ಗೆ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ. ಕೆಳಗಿನ ಯಾವುದೇ ಆಯ್ಕೆಯನ್ನು ಒತ್ತಿರಿ.`
      : replyLang === 'hi'
        ? `मैं आपकी आधार, आय प्रमाण पत्र, राशन कार्ड, योजनाओं और नज़दीकी दफ़्तरों में मदद कर सकता हूँ। कृपया नीचे कोई विकल्प चुनें या सेवा का नाम लिखें।`
        : `I can help with Aadhaar, Income Certificate, PAN, Ration Card, Passport, schemes, missing documents, or nearby office directions. Try tapping a prompt below!`;

  return {
    text: fallback,
    replyLang,
    action: { type: 'schemes', count: SCHEMES.length },
  };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                   */
/* -------------------------------------------------------------------------- */

export const VoiceAssist: React.FC = () => {
  const { lang, simpleMode, activeServiceId, openService, navigate, getDocStatus } = useApp();

  const speechCtor = useMemo(() => getSpeechRecognitionCtor(), []);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [listening, setListening] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      replyLang: lang,
      text:
        lang === 'kn'
          ? 'ನಮಸ್ಕಾರ! ನಾನು ಸಹಾಯ. ನಿಮಗೆ ಯಾವ ಸರ್ಕಾರಿ ಸೇವೆ ಅಥವಾ ದಾಖಲೆ ಸಹಾಯ ಬೇಕು?'
          : lang === 'hi'
            ? 'नमस्ते! मैं सहाय हूँ। आज आपको किस सरकारी सेवा या दस्तावेज़ में मदद चाहिए?'
            : 'Hello! I am Sahaya. Tell me which document, scheme, or office you need help with.',
    },
  ]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const submitQuery = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: cleaned,
        replyLang: lang,
      };

      const reply = matchIntent(cleaned, lang, activeServiceId, getDocStatus);
      const botMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: reply.text,
        replyLang: reply.replyLang,
        action: reply.action,
      };

      setMessages((prev) => [...prev, userMsg, botMsg]);
      setInput('');
    },
    [lang, activeServiceId, getDocStatus]
  );

  const toggleListening = () => {
    if (!speechCtor) return;

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop error
      }
      setListening(false);
      return;
    }

    try {
      const recognition = new speechCtor();
      recognition.lang = getSpeechLocale(lang);
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        if (transcript.trim()) {
          submitQuery(transcript);
        }
      };

      recognition.onerror = () => {
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const getServiceProgress = (service: GovService) => {
    const req = service.documents.filter((d) => d.required);
    const have = req.filter((d) => getDocStatus(service.id, d.id) === 'have').length;
    const total = req.length || 1;
    return { have, total, percent: Math.round((have / total) * 100) };
  };

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F0] border border-[#B7DDD3] px-3 py-1 text-xs font-bold text-[#1E6B5C]">
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{COPY.onDeviceNote[lang]}</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0E2A47]">
          {COPY.title[lang]}
        </h1>
        <p className="text-sm sm:text-base text-[#43566A] max-w-xl mx-auto leading-relaxed">
          {COPY.subtitle[lang]}
        </p>
      </div>

      {/* Calm Tactile Microphone Hub */}
      <Card padding="lg" tint="teal" className="flex flex-col items-center gap-4 text-center">
        <div className="relative flex items-center justify-center h-36 w-36">
          <AnimatePresence>
            {listening && (
              <>
                <motion.span
                  initial={{ scale: 0.75, opacity: 0.55 }}
                  animate={{ scale: 1.45, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                  className="absolute inset-4 rounded-full bg-[#0D9488]/30"
                />
                <motion.span
                  initial={{ scale: 0.85, opacity: 0.45 }}
                  animate={{ scale: 1.25, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.8, delay: 0.6, repeat: Infinity, ease: 'easeOut' }}
                  className="absolute inset-4 rounded-full bg-[#1E6B5C]/30"
                />
              </>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={toggleListening}
            disabled={!speechCtor}
            aria-pressed={listening}
            aria-label={listening ? COPY.listening[lang] : COPY.tapToSpeak[lang]}
            className={[
              'relative z-10 flex h-24 w-24 items-center justify-center rounded-full shadow-lg transition-all cursor-pointer',
              'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0E2A47]',
              'disabled:opacity-60 disabled:cursor-not-allowed',
              listening
                ? 'bg-[#B91C1C] text-white scale-105'
                : 'bg-[#0E2A47] text-white hover:bg-[#1E6B5C]',
            ].join(' ')}
          >
            {listening ? (
              <MicOff className="h-9 w-9" aria-hidden="true" />
            ) : (
              <Mic className="h-9 w-9" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="space-y-1">
          <div className="font-display text-base sm:text-lg font-bold text-[#0E2A47]">
            {listening ? COPY.listening[lang] : COPY.tapToSpeak[lang]}
          </div>
          {!speechCtor && (
            <p className="text-xs sm:text-sm text-[#43566A] max-w-md">
              {COPY.micUnavailable[lang]}
            </p>
          )}
        </div>

        {/* Quick Voice Prompt Chips in EN/KN/HI */}
        <div className="w-full space-y-2 pt-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1E6B5C]">
            {COPY.quickPrompts[lang]}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {QUICK_PROMPTS.map((chip) => (
              <button
                key={chip.text}
                type="button"
                onClick={() => submitQuery(chip.text)}
                className="civic-touch rounded-full bg-white border border-[#B7DDD3] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0E2A47] hover:bg-[#0E2A47] hover:text-white hover:border-[#0E2A47] transition-all cursor-pointer shadow-xs"
              >
                {chip.text}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Conversation Feed */}
      <div className="space-y-3">
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={[
                'max-w-[92%] sm:max-w-[80%] space-y-3 rounded-[18px] border p-4 shadow-xs',
                msg.role === 'user'
                  ? 'bg-[#0E2A47] text-white border-[#0E2A47]'
                  : 'bg-white text-[#0E2033] border-[#E2E8E5]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={[
                    'text-[11px] font-bold uppercase tracking-wider',
                    msg.role === 'user' ? 'text-white/75' : 'text-[#1E6B5C]',
                  ].join(' ')}
                >
                  {msg.role === 'user' ? COPY.you[lang] : COPY.sahaya[lang]}
                </span>
                {msg.role === 'assistant' && (
                  <AudioButton text={msg.text} lang={msg.replyLang} size="sm" />
                )}
              </div>

              <p className="text-sm sm:text-base leading-relaxed">{msg.text}</p>

              {/* Structured Action Card */}
              {msg.action?.type === 'service' && (() => {
                const service = msg.action.service;
                const prog = getServiceProgress(service);
                return (
                  <div className="rounded-[14px] bg-[#F6F8F7] border border-[#DCE8E4] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-display text-sm font-bold text-[#0E2A47]">
                        {t(service.name, msg.replyLang)}
                      </div>
                      <Badge variant="teal" size="sm">
                        {prog.have}/{prog.total} {COPY.docsReady[msg.replyLang]}
                      </Badge>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCE8E4]">
                      <div
                        className="h-full rounded-full bg-[#0D9488]"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => openService(service.id)}
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        {COPY.openChecklist[lang]}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate('office-ready', service.id)}
                        leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                      >
                        {COPY.openOfficeReady[lang]}
                      </Button>
                    </div>
                  </div>
                );
              })()}

              {msg.action?.type === 'missing' && (() => {
                const missingAction = msg.action;
                return (
                  <div className="rounded-[14px] bg-[#FEF3E2]/70 border border-[#F2D199] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {missingAction.missingNames.map((name, i) => (
                        <Badge key={i} variant="amber" size="sm">
                          {name}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => openService(missingAction.service.id)}
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        {COPY.openChecklist[lang]}
                      </Button>
                    </div>
                  </div>
                );
              })()}

              {msg.action?.type === 'schemes' && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="teal"
                    size="sm"
                    onClick={() => navigate('schemes')}
                    leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                  >
                    {COPY.openMatcher[lang]} ({msg.action.count})
                  </Button>
                </div>
              )}

              {msg.action?.type === 'office' && (() => {
                const office = msg.action.service.offices[0];
                return (
                  <div className="rounded-[14px] bg-[#F6F8F7] border border-[#DCE8E4] p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-[#1E6B5C] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <div className="font-display text-sm font-bold text-[#0E2A47]">
                            {t(office.name, msg.replyLang)}
                          </div>
                          <div className="text-xs text-[#43566A]">{t(office.hours, msg.replyLang)}</div>
                        </div>
                      </div>
                      <Badge variant="teal" size="sm">
                        {office.distanceKm} km
                      </Badge>
                    </div>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(office.mapsQuery)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E2A47] hover:text-[#1E6B5C] underline underline-offset-2"
                    >
                      {COPY.directions[lang]}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                );
              })()}
            </div>
          </motion.div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Text Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuery(input);
        }}
        className="flex items-center gap-2 rounded-[16px] bg-white p-2 border border-[#CBD5D1] shadow-sm"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={COPY.inputPlaceholder[lang]}
          aria-label={COPY.inputPlaceholder[lang]}
          className={[
            'flex-1 bg-transparent px-3 text-sm sm:text-base text-[#0E2033] placeholder:text-[#64748B] focus:outline-none',
            simpleMode ? 'min-h-[48px]' : 'min-h-[42px]',
          ].join(' ')}
        />
        <Button
          type="submit"
          variant="primary"
          size={simpleMode ? 'lg' : 'md'}
          disabled={!input.trim()}
          rightIcon={<Send className="h-4 w-4" />}
        >
          {COPY.send[lang]}
        </Button>
      </form>
    </div>
  );
};

export default VoiceAssist;
