import type { LocaleCode, TranslationDictionary } from '@/types/civic';
import { enIN } from './en-IN';
import { bnIN, guIN, hiIN, mrIN, odIN, paIN } from './indic-north';
import { knIN, mlIN, taIN, teIN } from './indic-south';

export const TRANSLATIONS: Record<LocaleCode, TranslationDictionary> = {
  'en-IN': enIN,
  'hi-IN': hiIN,
  'bn-IN': bnIN,
  'gu-IN': guIN,
  'kn-IN': knIN,
  'ml-IN': mlIN,
  'mr-IN': mrIN,
  'od-IN': odIN,
  'pa-IN': paIN,
  'ta-IN': taIN,
  'te-IN': teIN,
};

export function getTranslation(locale: LocaleCode): TranslationDictionary {
  return TRANSLATIONS[locale] ?? enIN;
}
