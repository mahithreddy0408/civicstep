import type { LocaleCode, LocaleInfo } from '@/types/civic';

/**
 * All 11 Sarvam AI supported Indian languages.
 * Note: Odia uses `od-IN` in Sarvam AI and `or-IN` as the standard BCP-47 speech code.
 */
export const SUPPORTED_LOCALES: LocaleInfo[] = [
  {
    code: 'en-IN',
    speechCode: 'en-IN',
    sarvamCode: 'en-IN',
    englishName: 'English (India)',
    nativeName: 'English',
    shortLabel: 'EN',
    script: 'Latin',
  },
  {
    code: 'hi-IN',
    speechCode: 'hi-IN',
    sarvamCode: 'hi-IN',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    shortLabel: 'हिं',
    script: 'Devanagari',
  },
  {
    code: 'bn-IN',
    speechCode: 'bn-IN',
    sarvamCode: 'bn-IN',
    englishName: 'Bengali',
    nativeName: 'বাংলা',
    shortLabel: 'বাং',
    script: 'Bengali',
  },
  {
    code: 'gu-IN',
    speechCode: 'gu-IN',
    sarvamCode: 'gu-IN',
    englishName: 'Gujarati',
    nativeName: 'ગુજરાતી',
    shortLabel: 'ગુજ',
    script: 'Gujarati',
  },
  {
    code: 'kn-IN',
    speechCode: 'kn-IN',
    sarvamCode: 'kn-IN',
    englishName: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    shortLabel: 'ಕನ್ನ',
    script: 'Kannada',
  },
  {
    code: 'ml-IN',
    speechCode: 'ml-IN',
    sarvamCode: 'ml-IN',
    englishName: 'Malayalam',
    nativeName: 'മലയാളം',
    shortLabel: 'മല',
    script: 'Malayalam',
  },
  {
    code: 'mr-IN',
    speechCode: 'mr-IN',
    sarvamCode: 'mr-IN',
    englishName: 'Marathi',
    nativeName: 'मराठी',
    shortLabel: 'मरा',
    script: 'Devanagari',
  },
  {
    code: 'od-IN',
    speechCode: 'or-IN',
    sarvamCode: 'od-IN',
    englishName: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    shortLabel: 'ଓଡ଼ି',
    script: 'Odia',
  },
  {
    code: 'pa-IN',
    speechCode: 'pa-IN',
    sarvamCode: 'pa-IN',
    englishName: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    shortLabel: 'ਪੰਜ',
    script: 'Gurmukhi',
  },
  {
    code: 'ta-IN',
    speechCode: 'ta-IN',
    sarvamCode: 'ta-IN',
    englishName: 'Tamil',
    nativeName: 'தமிழ்',
    shortLabel: 'தமி',
    script: 'Tamil',
  },
  {
    code: 'te-IN',
    speechCode: 'te-IN',
    sarvamCode: 'te-IN',
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    shortLabel: 'తెలు',
    script: 'Telugu',
  },
];

export const DEFAULT_LOCALE: LocaleCode = 'en-IN';

export const LOCALE_MAP: Record<LocaleCode, LocaleInfo> = SUPPORTED_LOCALES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LocaleCode, LocaleInfo>
);

export function isLocaleCode(value: string | null | undefined): value is LocaleCode {
  return Boolean(value && value in LOCALE_MAP);
}
