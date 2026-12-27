import type { LocaleCode } from '@/types/civic';
import { apiRequest } from './api';

const cacheKey = (locale: LocaleCode) => `civicstep_translations_${locale}`;

function readCache(locale: LocaleCode): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(cacheKey(locale)) ?? '{}');
  } catch {
    return {};
  }
}

/** English -> regional language through translateUI on the backend. Results are saved in the browser. */
export async function translateTexts(texts: string[], locale: LocaleCode): Promise<string[]> {
  const cache = readCache(locale);
  const missing = [...new Set(texts.filter((text) => !Object.hasOwn(cache, text)))];

  if (missing.length) {
    const res = await apiRequest<{ data: Record<string, string> }>('/api/assistant/translate-ui', {
      method: 'POST',
      body: { labels: Object.fromEntries(missing.map((text, i) => [String(i), text])), language: locale },
      timeoutMs: 60_000,
    });
    missing.forEach((text, i) => (cache[text] = res.data[String(i)] ?? text));
    try {
      // Read again, so requests running in parallel don't overwrite each other
      window.localStorage.setItem(cacheKey(locale), JSON.stringify({ ...readCache(locale), ...cache }));
    } catch {
      // storage full: keep going without saving
    }
  }
  return texts.map((text) => cache[text] ?? text);
}
