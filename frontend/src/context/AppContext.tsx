import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  ActiveJourney,
  LocaleCode,
  LocaleInfo,
  ThemeMode,
  TranslationDictionary,
} from '@/types/civic';
import { DEFAULT_LOCALE, isLocaleCode, LOCALE_MAP } from '@/data/locales';
import { getTranslation } from '@/data/translations';
import { usePageTranslation } from '@/hooks/usePageTranslation';

const THEME_KEY = 'civicstep_theme';
const LOCALE_KEY = 'civicstep_locale';
const PLAIN_WORDS_KEY = 'civicstep_plain_words';
const SIMPLE_MODE_KEY = 'civicstep_simple_mode';
const JOURNEY_KEY = 'civicstep_active_journey';

const DEFAULT_JOURNEY: ActiveJourney = {
  id: 'journey-income-cert',
  title: 'Income Certificate Application',
  department: 'Revenue & Tehsildar Department',
  lastVerified: '2 days ago',
  currentStep: 3,
  totalSteps: 5,
  missingDocAlert: 'Latest ration card or salary slip is pending verification.',
  checklist: [
    {
      id: 'doc-aadhaar',
      label: 'Aadhaar Card (Identity & Address Proof)',
      plainLabel: 'Your Aadhaar card copy',
      required: true,
      verified: true,
      status: 'ready',
    },
    {
      id: 'doc-photo',
      label: 'Passport-size Photograph',
      plainLabel: 'One recent passport photo',
      required: true,
      verified: true,
      status: 'ready',
    },
    {
      id: 'doc-address',
      label: 'Utility Bill / Residence Proof',
      plainLabel: 'Electricity or water bill for your home',
      required: true,
      verified: true,
      status: 'ready',
    },
    {
      id: 'doc-income',
      label: 'Income Proof / Salary Slip / Self-Declaration',
      plainLabel: 'Paper showing your yearly family income',
      required: true,
      verified: false,
      status: 'missing',
      note: 'Scan locally in DocScan to check readability.',
    },
  ],
};

interface AppContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  locale: LocaleCode;
  localeInfo: LocaleInfo;
  setLocale: (locale: LocaleCode) => void;
  t: TranslationDictionary;
  plainWords: boolean;
  setPlainWords: (value: boolean) => void;
  togglePlainWords: () => void;
  simpleMode: boolean;
  setSimpleMode: (value: boolean) => void;
  toggleSimpleMode: () => void;
  isOnline: boolean;
  activeJourney: ActiveJourney;
  toggleChecklistItem: (itemId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readBool(key: string, fallback = false): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === 'true';
  } catch {
    return fallback;
  }
}

function readInitialTheme(): ThemeMode {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function readInitialLocale(): LocaleCode {
  try {
    const raw = window.localStorage.getItem(LOCALE_KEY);
    return isLocaleCode(raw) ? raw : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

function readInitialJourney(): ActiveJourney {
  try {
    const raw = window.localStorage.getItem(JOURNEY_KEY);
    return raw ? (JSON.parse(raw) as ActiveJourney) : DEFAULT_JOURNEY;
  } catch {
    return DEFAULT_JOURNEY;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);
  const [locale, setLocaleState] = useState<LocaleCode>(readInitialLocale);
  const [plainWords, setPlainWordsState] = useState<boolean>(() => readBool(PLAIN_WORDS_KEY));
  const [simpleMode, setSimpleModeState] = useState<boolean>(() => readBool(SIMPLE_MODE_KEY));
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [activeJourney, setActiveJourney] = useState<ActiveJourney>(readInitialJourney);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = LOCALE_MAP[locale].speechCode;
    window.localStorage.setItem(LOCALE_KEY, locale);
  }, [locale]);

  useEffect(() => {
    window.localStorage.setItem(PLAIN_WORDS_KEY, String(plainWords));
  }, [plainWords]);

  useEffect(() => {
    window.localStorage.setItem(SIMPLE_MODE_KEY, String(simpleMode));
  }, [simpleMode]);

  useEffect(() => {
    window.localStorage.setItem(JOURNEY_KEY, JSON.stringify(activeJourney));
  }, [activeJourney]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  usePageTranslation(locale);

  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), []);
  const toggleTheme = useCallback(
    () => setThemeState((prev) => (prev === 'light' ? 'dark' : 'light')),
    []
  );
  const setLocale = useCallback((next: LocaleCode) => setLocaleState(next), []);
  const setPlainWords = useCallback((value: boolean) => setPlainWordsState(value), []);
  const togglePlainWords = useCallback(() => setPlainWordsState((p) => !p), []);
  const setSimpleMode = useCallback((value: boolean) => setSimpleModeState(value), []);
  const toggleSimpleMode = useCallback(() => setSimpleModeState((p) => !p), []);

  const toggleChecklistItem = useCallback((itemId: string) => {
    setActiveJourney((prev) => ({
      ...prev,
      lastVerified: 'Just now',
      checklist: prev.checklist.map((item) =>
        item.id === itemId
          ? {
              ...item,
              verified: !item.verified,
              status: !item.verified ? 'ready' : 'missing',
            }
          : item
      ),
    }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      locale,
      localeInfo: LOCALE_MAP[locale],
      setLocale,
      // English is the source text; usePageTranslation translates the whole page
      t: getTranslation('en-IN'),
      plainWords,
      setPlainWords,
      togglePlainWords,
      simpleMode,
      setSimpleMode,
      toggleSimpleMode,
      isOnline,
      activeJourney,
      toggleChecklistItem,
    }),
    [
      theme,
      setTheme,
      toggleTheme,
      locale,
      setLocale,
      plainWords,
      setPlainWords,
      togglePlainWords,
      simpleMode,
      setSimpleMode,
      toggleSimpleMode,
      isOnline,
      activeJourney,
      toggleChecklistItem,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside <AppProvider>.');
  }
  return ctx;
}
