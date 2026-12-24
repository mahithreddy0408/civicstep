import type { Language } from '../types/civic';

const STORAGE_PREFIX = 'civicstep';

/**
 * Safely read and JSON-parse a value from localStorage.
 */
export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Safely JSON-stringify and persist a value to localStorage.
 */
export function writeStorage<T>(key: string, value: T): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely remove a single key from localStorage.
 */
export function removeStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors (private browsing / quota)
  }
}

/**
 * Clear all CivicStep localStorage entries matching the given prefix.
 */
export function clearCivicStorage(prefix: string = STORAGE_PREFIX): number {
  if (typeof window === 'undefined') return 0;
  let removed = 0;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k === prefix || k.startsWith(`${prefix}:`) || k.startsWith(`${prefix}_`) || k.startsWith(`${prefix}-`))) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
      removed += 1;
    }
  } catch {
    // Ignore storage errors
  }
  return removed;
}

/* -------------------------------------------------------------------------- */
/* Web Speech API (Text-to-Speech) wrapper                                    */
/* -------------------------------------------------------------------------- */

const LANG_TO_BCP47: Record<Language, string> = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
};

type SpeakOptions = {
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
};

let activeSpeechId = 0;
const stopListeners = new Set<() => void>();

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getSpeechLocale(lang: Language): string {
  return LANG_TO_BCP47[lang] ?? 'en-IN';
}

export function subscribeSpeechStop(listener: () => void): () => void {
  stopListeners.add(listener);
  return () => {
    stopListeners.delete(listener);
  };
}

function notifyStopListeners(): void {
  stopListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore listener errors
    }
  });
}

export function stopSpeaking(): void {
  activeSpeechId += 1;
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }
  notifyStopListeners();
}

/**
 * Speak text aloud in EN/KN/HI via Web Speech API.
 * Cancels any ongoing utterance first. Returns false if unavailable or empty.
 */
export function speakText(
  text: string,
  lang: Language = 'en',
  options: SpeakOptions = {}
): boolean {
  const cleaned = text.trim();
  if (!cleaned || !isSpeechSupported()) return false;

  stopSpeaking();
  const currentId = ++activeSpeechId;

  try {
    const utterance = new SpeechSynthesisUtterance(cleaned);
    const targetLocale = getSpeechLocale(lang);
    utterance.lang = targetLocale;
    utterance.rate = options.rate ?? (lang === 'en' ? 0.96 : 0.92);
    utterance.pitch = options.pitch ?? 1;

    // Pick best matching voice when available
    const voices = window.speechSynthesis.getVoices();
    const baseLang = targetLocale.split('-')[0];
    const exactVoice = voices.find(
      (v) => v.lang.toLowerCase() === targetLocale.toLowerCase()
    );
    const fallbackVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(baseLang)
    );
    if (exactVoice || fallbackVoice) {
      utterance.voice = exactVoice ?? fallbackVoice ?? null;
    }

    utterance.onstart = () => {
      if (currentId !== activeSpeechId) return;
      options.onStart?.();
    };

    utterance.onend = () => {
      if (currentId !== activeSpeechId) return;
      options.onEnd?.();
    };

    utterance.onerror = () => {
      if (currentId !== activeSpeechId) return;
      options.onError?.();
    };

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onError?.();
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* Date & duration formatting helpers                                         */
/* -------------------------------------------------------------------------- */

const RELATIVE_LABELS = {
  en: { today: 'Today', yesterday: 'Yesterday', tomorrow: 'Tomorrow', daysAgo: 'd ago', inDays: 'In' },
  kn: { today: 'ಇಂದು', yesterday: 'ನಿನ್ನೆ', tomorrow: 'ನಾಳೆ', daysAgo: ' ದಿನಗಳ ಹಿಂದೆ', inDays: '' },
  hi: { today: 'आज', yesterday: 'कल', tomorrow: 'कल', daysAgo: ' दिन पहले', inDays: '' },
} as const;

export function formatRelativeDate(
  input: string | number | Date,
  lang: Language = 'en'
): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return typeof input === 'string' ? input : '';
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfTarget - startOfToday) / 86_400_000);
  const labels = RELATIVE_LABELS[lang];

  if (diffDays === 0) return labels.today;
  if (diffDays === -1) return labels.yesterday;
  if (diffDays === 1) return labels.tomorrow;

  if (Math.abs(diffDays) <= 14) {
    if (diffDays < 0) {
      return `${Math.abs(diffDays)}${labels.daysAgo}`;
    }
    if (lang === 'en') return `In ${diffDays}d`;
    if (lang === 'kn') return `${diffDays} ದಿನಗಳಲ್ಲಿ`;
    return `${diffDays} दिनों में`;
  }

  try {
    return new Intl.DateTimeFormat(LANG_TO_BCP47[lang], {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function formatTimeRemaining(
  expiresAt: number,
  now: number = Date.now()
): string {
  const remainingMs = expiresAt - now;
  if (remainingMs <= 0) return 'Expired';

  const totalMinutes = Math.ceil(remainingMs / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days >= 1) {
    return hours > 0 ? `${days}d ${hours}h left` : `${days}d left`;
  }
  if (hours >= 1) {
    return minutes > 0 ? `${hours}h ${minutes}m left` : `${hours}h left`;
  }
  return `${Math.max(1, minutes)}m left`;
}
