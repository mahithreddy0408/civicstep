import type { LocaleCode } from '@/types/civic';
import { LOCALE_MAP } from '@/data/locales';
import { apiRequest } from './api';

/** Asks the Sarvam chat model, replying in the language chosen on the page. */
export async function askAssistant(
  question: string,
  locale: LocaleCode,
  history: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<string> {
  // A question typed in an Indian script is answered in that language; otherwise use the selected one
  const language = locale === 'en-IN' ? 'English' : LOCALE_MAP[locale].englishName;
  const hint = /[\u0900-\u0D7F]/.test(question)
    ? ''
    : `\n\n(Reply only in ${language}, including headings.)`;
  const res = await apiRequest<{ data?: { reply?: string } }>('/api/assistant/chat', {
    method: 'POST',
    body: { message: question.slice(0, 2000 - hint.length) + hint, history },
    timeoutMs: 40_000,
  });
  if (!res.data?.reply) throw new Error('The assistant sent an empty reply.');
  return res.data.reply;
}
