import type { LocaleCode } from '@/types/civic';
import { LOCALE_MAP } from '@/data/locales';
import { apiRequest, getApiBaseUrl } from './api';

export interface SpeakResult {
  engine: 'sarvam' | 'browser' | 'unavailable';
  locale: LocaleCode;
}

export interface SttResult {
  transcript: string;
  locale: LocaleCode;
  engine: 'sarvam' | 'browser';
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getBrowserSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const voiceService = {
  /**
   * Speaks text using Sarvam AI TTS (/api/voice/speak) when configured,
   * automatically falling back to the browser Web Speech API.
   */
  async speak(text: string, locale: LocaleCode): Promise<SpeakResult> {
    const cleanText = text.trim();
    if (!cleanText) {
      return { engine: 'unavailable', locale };
    }

    const localeInfo = LOCALE_MAP[locale];

    if (getApiBaseUrl()) {
      try {
        const res = await apiRequest<{ status?: string; data?: { audioBase64?: string } }>(
          '/api/voice/speak',
          {
            method: 'POST',
            body: { text: cleanText, language: localeInfo.sarvamCode },
            timeoutMs: 8000,
          }
        );
        const audioBase64 = res.data?.audioBase64;
        if (audioBase64) {
          const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
          await audio.play();
          return { engine: 'sarvam', locale };
        }
      } catch {
        // Gracefully fall back to Web Speech API
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = localeInfo.speechCode;
      utterance.rate = 0.96;
      window.speechSynthesis.speak(utterance);
      return { engine: 'browser', locale };
    }

    return { engine: 'unavailable', locale };
  },

  stopSpeaking(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  },

  /**
   * Transcribes recorded audio via Sarvam AI STT (/api/stt).
   */
  async transcribeBlob(blob: Blob, locale: LocaleCode): Promise<SttResult> {
    const localeInfo = LOCALE_MAP[locale];
    const form = new FormData();
    form.append('file', blob, 'recording.webm');
    form.append('languageCode', localeInfo.sarvamCode);

    const res = await apiRequest<{ transcript: string }>('/api/stt', {
      method: 'POST',
      body: form,
      timeoutMs: 15_000,
    });

    return {
      transcript: res.transcript ?? '',
      locale,
      engine: 'sarvam',
    };
  },

  /**
   * Creates a browser Web Speech API recognition session for local fallback.
   */
  createBrowserListener(
    locale: LocaleCode,
    handlers: {
      onTranscript: (text: string) => void;
      onError?: (error: string) => void;
      onEnd?: () => void;
    }
  ): SpeechRecognitionLike | null {
    const Ctor = getBrowserSpeechRecognition();
    if (!Ctor) return null;

    const recognition = new Ctor();
    recognition.lang = LOCALE_MAP[locale].speechCode;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const first = event.results?.[0]?.[0]?.transcript;
      if (first) handlers.onTranscript(first);
    };
    recognition.onerror = (event) => handlers.onError?.(event.error);
    recognition.onend = () => handlers.onEnd?.();
    return recognition;
  },
};
