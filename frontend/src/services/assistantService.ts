import type { LocaleCode } from '@/types/civic';
import { LOCALE_MAP } from '@/data/locales';
import { apiRequest } from './api';

/** Asks the Sarvam chat model, replying in the language chosen on the page. */
export async function askAssistant(question: string, locale: LocaleCode): Promise<string> {
  const hint =
    locale === 'en-IN' ? '' : `\n\n(Reply in ${LOCALE_MAP[locale].englishName}, including headings.)`;
  const res = await apiRequest<{ data?: { reply?: string } }>('/api/assistant/chat', {
    method: 'POST',
    body: { message: question.slice(0, 2000 - hint.length) + hint },
    timeoutMs: 40_000,
  });
  if (!res.data?.reply) throw new Error('The assistant sent an empty reply.');
  return res.data.reply;
}
