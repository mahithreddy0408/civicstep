import type { LocaleCode } from '@/types/civic';
import { LOCALE_MAP } from '@/data/locales';
import { apiRequest, getApiBaseUrl } from './api';
import { translateTexts } from './translateService';

export interface SpeakResult {
  engine: 'sarvam' | 'browser' | 'unavailable';
  locale: LocaleCode;
}

export const voiceService = {
  /**
   * Speaks text using Sarvam AI TTS (/api/voice/speak) when configured,
   * automatically falling back to the browser Web Speech API.
   */
  async speak(text: string, locale: LocaleCode): Promise<SpeakResult> {
    let cleanText = text.trim();
    // English page text is translated first, so the chosen voice reads its own language
    if (locale !== 'en-IN' && cleanText.length <= 500 && !/[\u0900-\u0D7F]/.test(cleanText)) {
      cleanText = await translateTexts([cleanText], locale)
        .then(([translated]) => translated)
        .catch(() => cleanText);
    }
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
            timeoutMs: 30_000,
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
   * Speech to text with Sarvam Saaras (/api/voice/transcribe). Recordings must be under 30 seconds.
   */
  async transcribeBlob(blob: Blob): Promise<string> {
    const form = new FormData();
    form.append('audio', blob, 'recording');
    const res = await apiRequest<{ data?: { transcript?: string } }>('/api/voice/transcribe', {
      method: 'POST',
      body: form,
      timeoutMs: 40_000,
    });
    return res.data?.transcript?.trim() ?? '';
  },

};
