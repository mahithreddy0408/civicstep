import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AppRoute,
  ApplicationRecord,
  AuthMode,
  CoPilotToken,
  DocScanResult,
  DocStatus,
  FormDraft,
  Language,
  PersonaId,
} from '../types/civic';
import { INITIAL_APPLICATIONS, PERSONAS } from '../data';
import {
  clearCivicStorage,
  readStorage,
  writeStorage,
} from '../utils/storage';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export type ToastState = {
  id: number;
  message: string;
  tone: ToastTone;
};

export interface CreateCoPilotTokenInput {
  helperName: string;
  relationship: CoPilotToken['relationship'];
  durationHours: CoPilotToken['durationHours'];
  permissions: CoPilotToken['permissions'];
}

export interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  simpleMode: boolean;
  setSimpleMode: (v: boolean) => void;
  plainWords: boolean;
  setPlainWords: (v: boolean) => void;

  onboarded: boolean;
  authMode: AuthMode;
  userName: string;
  completeOnboarding: (opts: {
    mode: AuthMode;
    name?: string;
    lang?: Language;
  }) => void;
  signOutToOnboarding: () => void;

  route: AppRoute;
  activeServiceId: string;
  navigate: (route: AppRoute, serviceId?: string) => void;
  openService: (serviceId: string) => void;

  isOnline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (v: boolean) => void;

  docStatuses: Record<string, DocStatus>;
  setDocStatus: (serviceId: string, docId: string, status: DocStatus) => void;
  getDocStatus: (serviceId: string, docId: string) => DocStatus;

  scanResults: Record<string, DocScanResult>;
  recordScanResult: (
    serviceId: string,
    docId: string,
    result: DocScanResult
  ) => void;

  completedSteps: Record<string, boolean>;
  toggleStep: (serviceId: string, stepId: string) => void;

  applications: ApplicationRecord[];
  advanceApplicationStage: (appId: string) => void;

  docConsentGiven: boolean;
  setDocConsentGiven: (v: boolean) => void;
  privacyModalOpen: boolean;
  setPrivacyModalOpen: (v: boolean) => void;
  resetAllData: () => void;

  formDraft: FormDraft;
  updateFormDraft: (patch: Partial<FormDraft>) => void;
  resetFormDraft: () => void;

  copilotTokens: CoPilotToken[];
  createCoPilotToken: (input: CreateCoPilotTokenInput) => CoPilotToken;
  revokeCoPilotToken: (id: string) => void;
  logCoPilotAction: (id: string, action: string) => void;

  activePersona: PersonaId | null;
  applyPersona: (personaId: PersonaId) => void;

  showToast: (message: string, tone?: ToastTone) => void;
  toast: ToastState | null;

  serviceSearchQuery: string;
  setServiceSearchQuery: (q: string) => void;
  activeSituationKey: string | null;
  setActiveSituationKey: (k: string | null) => void;
}

const STORAGE_KEYS = {
  lang: 'civicstep_lang',
  simpleMode: 'civicstep_simple_mode',
  plainWords: 'civicstep_plain_words',
  onboarded: 'civicstep_onboarded',
  authMode: 'civicstep_auth_mode',
  userName: 'civicstep_user_name',
  route: 'civicstep_route',
  activeServiceId: 'civicstep_active_service_id',
  simulatedOffline: 'civicstep_simulated_offline',
  docStatuses: 'civicstep_doc_statuses',
  scanResults: 'civicstep_scan_results',
  completedSteps: 'civicstep_completed_steps',
  applications: 'civicstep_applications',
  docConsentGiven: 'civicstep_doc_consent',
  formDraft: 'civicstep_form_draft',
  copilotTokens: 'civicstep_copilot_tokens',
  activePersona: 'civicstep_active_persona',
} as const;

const DEFAULT_SERVICE_ID = 'income-cert';

const EMPTY_DRAFT: FormDraft = {
  fullName: '',
  age: '',
  occupation: '',
  villageOrArea: '',
  district: 'Bengaluru Urban',
  annualIncome: '',
  rationCardNo: '',
  phone: '',
  serviceId: DEFAULT_SERVICE_ID,
  notes: '',
};

const APPLICATION_STAGES: ApplicationRecord['stage'][] = [
  'submitted',
  'verification',
  'approval',
  'ready',
];

const NEXT_STAGE_ACTION: Record<
  ApplicationRecord['stage'],
  ApplicationRecord['nextAction']
> = {
  submitted: {
    en: 'Application received. Wait for initial counter verification.',
    kn: 'ಅರ್ಜಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ಪ್ರಾಥಮಿಕ ಕಚೇರಿ ಪರಿಶೀಲನೆಗಾಗಿ ಕಾಯಿರಿ.',
    hi: 'आवेदन प्राप्त हो गया। प्रारंभिक काउंटर सत्यापन की प्रतीक्षा करें।',
  },
  verification: {
    en: 'Document verification in progress. Keep phone handy for SMS.',
    kn: 'ದಾಖಲೆ ಪರಿಶೀಲನೆ ನಡೆಯುತ್ತಿದೆ. SMS ಗಾಗಿ ಫೋನ್ ಹತ್ತಿರವಿರಲಿ.',
    hi: 'दस्तावेज़ सत्यापन जारी है। SMS के लिए फ़ोन पास रखें।',
  },
  approval: {
    en: 'Sent for officer sign-off. Download copy once approved.',
    kn: 'ಅಧಿಕಾರಿ ಅನುಮೋದನೆಗೆ ಕಳುಹಿಸಲಾಗಿದೆ. ಮಂಜೂರಾದ ನಂತರ ಪ್ರತಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.',
    hi: 'अधिकारी की मंज़ूरी के लिए भेजा गया। मंज़ूरी के बाद कॉपी डाउनलोड करें।',
  },
  ready: {
    en: 'Approved and ready to download or collect with your reference number.',
    kn: 'ಮಂಜೂರಾಗಿದೆ! ಉಲ್ಲೇಖ ಸಂಖ್ಯೆಯೊಂದಿಗೆ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಪಡೆಯಿರಿ.',
    hi: 'मंज़ूर और तैयार! संदर्भ संख्या से डाउनलोड या प्राप्त करें।',
  },
};

function generateShortToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (len: number) =>
    Array.from({ length: len }, () =>
      chars.charAt(Math.floor(Math.random() * chars.length))
    ).join('');
  return `CS-${pick(4)}-${pick(4)}`;
}

function makeDocKey(serviceId: string, docId: string): string {
  return `${serviceId}:${docId}`;
}

function makeStepKey(serviceId: string, stepId: string): string {
  return `${serviceId}:${stepId}`;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<Language>(() =>
    readStorage<Language>(STORAGE_KEYS.lang, 'en')
  );
  const [simpleMode, setSimpleModeState] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.simpleMode, false)
  );
  const [plainWords, setPlainWordsState] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.plainWords, true)
  );

  const [onboarded, setOnboarded] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.onboarded, false)
  );
  const [authMode, setAuthMode] = useState<AuthMode>(() =>
    readStorage<AuthMode>(STORAGE_KEYS.authMode, 'guest')
  );
  const [userName, setUserName] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.userName, '')
  );

  const [route, setRoute] = useState<AppRoute>(() =>
    readStorage<AppRoute>(STORAGE_KEYS.route, 'home')
  );
  const [activeServiceId, setActiveServiceId] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.activeServiceId, DEFAULT_SERVICE_ID)
  );

  const [realOnline, setRealOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOfflineState] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.simulatedOffline, false)
  );

  const [docStatuses, setDocStatuses] = useState<Record<string, DocStatus>>(() =>
    readStorage<Record<string, DocStatus>>(STORAGE_KEYS.docStatuses, {})
  );
  const [scanResults, setScanResults] = useState<Record<string, DocScanResult>>(
    () => readStorage<Record<string, DocScanResult>>(STORAGE_KEYS.scanResults, {})
  );
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>(
    () => readStorage<Record<string, boolean>>(STORAGE_KEYS.completedSteps, {})
  );
  const [applications, setApplications] = useState<ApplicationRecord[]>(() =>
    readStorage<ApplicationRecord[]>(
      STORAGE_KEYS.applications,
      INITIAL_APPLICATIONS
    )
  );

  const [docConsentGiven, setDocConsentGivenState] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.docConsentGiven, false)
  );
  const [privacyModalOpen, setPrivacyModalOpen] = useState<boolean>(false);

  const [formDraft, setFormDraft] = useState<FormDraft>(() =>
    readStorage<FormDraft>(STORAGE_KEYS.formDraft, EMPTY_DRAFT)
  );
  const [copilotTokens, setCopilotTokens] = useState<CoPilotToken[]>(() =>
    readStorage<CoPilotToken[]>(STORAGE_KEYS.copilotTokens, [])
  );
  const [activePersona, setActivePersona] = useState<PersonaId | null>(() =>
    readStorage<PersonaId | null>(STORAGE_KEYS.activePersona, null)
  );

  const [serviceSearchQuery, setServiceSearchQuery] = useState<string>('');
  const [activeSituationKey, setActiveSituationKey] = useState<string | null>(
    null
  );

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastSeqRef = useRef<number>(0);

  const showToast = useCallback((message: string, tone: ToastTone = 'info') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastSeqRef.current += 1;
    setToast({ id: toastSeqRef.current, message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  /* Sync document language & Simple Mode attribute */
  useEffect(() => {
    document.documentElement.lang = lang;
    writeStorage(STORAGE_KEYS.lang, lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.simpleMode = String(simpleMode);
    writeStorage(STORAGE_KEYS.simpleMode, simpleMode);
  }, [simpleMode]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.plainWords, plainWords);
  }, [plainWords]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.onboarded, onboarded);
  }, [onboarded]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.authMode, authMode);
  }, [authMode]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.userName, userName);
  }, [userName]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.route, route);
  }, [route]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.activeServiceId, activeServiceId);
  }, [activeServiceId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.simulatedOffline, simulatedOffline);
  }, [simulatedOffline]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.docStatuses, docStatuses);
  }, [docStatuses]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.scanResults, scanResults);
  }, [scanResults]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.completedSteps, completedSteps);
  }, [completedSteps]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.applications, applications);
  }, [applications]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.docConsentGiven, docConsentGiven);
  }, [docConsentGiven]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.formDraft, formDraft);
  }, [formDraft]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.copilotTokens, copilotTokens);
  }, [copilotTokens]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.activePersona, activePersona);
  }, [activePersona]);

  /* Online/offline browser event listeners */
  useEffect(() => {
    const handleOnline = () => setRealOnline(true);
    const handleOffline = () => setRealOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isOnline = realOnline && !simulatedOffline;

  const setLang = useCallback(
    (nextLang: Language) => {
      setLangState(nextLang);
    },
    []
  );

  const setSimpleMode = useCallback((v: boolean) => {
    setSimpleModeState(v);
  }, []);

  const setPlainWords = useCallback((v: boolean) => {
    setPlainWordsState(v);
  }, []);

  const setSimulatedOffline = useCallback((v: boolean) => {
    setSimulatedOfflineState(v);
  }, []);

  const setDocConsentGiven = useCallback((v: boolean) => {
    setDocConsentGivenState(v);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, serviceId?: string) => {
    if (serviceId) {
      setActiveServiceId(serviceId);
    }
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openService = useCallback(
    (serviceId: string) => {
      navigate('service-detail', serviceId);
    },
    [navigate]
  );

  const completeOnboarding = useCallback(
    (opts: { mode: AuthMode; name?: string; lang?: Language }) => {
      if (opts.lang) {
        setLangState(opts.lang);
      }
      setAuthMode(opts.mode);
      if (opts.name !== undefined) {
        setUserName(opts.name.trim());
      } else if (opts.mode === 'guest') {
        setUserName('');
      }
      setOnboarded(true);
      setRoute(opts.mode === 'copilot' ? 'copilot' : 'home');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const signOutToOnboarding = useCallback(() => {
    setOnboarded(false);
    setActivePersona(null);
  }, []);

  const setDocStatus = useCallback(
    (serviceId: string, docId: string, status: DocStatus) => {
      const key = makeDocKey(serviceId, docId);
      setDocStatuses((prev) => ({ ...prev, [key]: status }));
    },
    []
  );

  const getDocStatus = useCallback(
    (serviceId: string, docId: string): DocStatus => {
      return docStatuses[makeDocKey(serviceId, docId)] ?? 'missing';
    },
    [docStatuses]
  );

  const recordScanResult = useCallback(
    (serviceId: string, docId: string, result: DocScanResult) => {
      const key = makeDocKey(serviceId, docId);
      setScanResults((prev) => ({ ...prev, [key]: result }));
      setDocStatuses((prev) => ({ ...prev, [key]: result.status }));
    },
    []
  );

  const toggleStep = useCallback((serviceId: string, stepId: string) => {
    const key = makeStepKey(serviceId, stepId);
    setCompletedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const advanceApplicationStage = useCallback(
    (appId: string) => {
      setApplications((prev) =>
        prev.map((app) => {
          if (app.id !== appId) return app;
          const currentIndex = APPLICATION_STAGES.indexOf(app.stage);
          const nextStage =
            currentIndex < APPLICATION_STAGES.length - 1
              ? APPLICATION_STAGES[currentIndex + 1]
              : app.stage;
          return {
            ...app,
            stage: nextStage,
            lastUpdate: new Date().toISOString().slice(0, 10),
            nextAction: NEXT_STAGE_ACTION[nextStage],
          };
        })
      );
      showToast('Application status updated locally.', 'success');
    },
    [showToast]
  );

  const updateFormDraft = useCallback((patch: Partial<FormDraft>) => {
    setFormDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFormDraft = useCallback(() => {
    setFormDraft({ ...EMPTY_DRAFT, serviceId: activeServiceId });
  }, [activeServiceId]);

  const createCoPilotToken = useCallback(
    (input: CreateCoPilotTokenInput): CoPilotToken => {
      const now = Date.now();
      const token: CoPilotToken = {
        id: `cp-${now}-${Math.random().toString(36).slice(2, 6)}`,
        token: generateShortToken(),
        helperName: input.helperName.trim() || 'Trusted Helper',
        relationship: input.relationship,
        durationHours: input.durationHours,
        createdAt: now,
        expiresAt: now + input.durationHours * 3_600_000,
        permissions: { ...input.permissions },
        revoked: false,
        accessLog: [
          {
            at: now,
            action: `Token created for ${input.helperName.trim() || 'Trusted Helper'} (${input.durationHours}h limit)`,
          },
        ],
      };
      setCopilotTokens((prev) => [token, ...prev]);
      return token;
    },
    []
  );

  const revokeCoPilotToken = useCallback((id: string) => {
    const now = Date.now();
    setCopilotTokens((prev) =>
      prev.map((tok) =>
        tok.id === id
          ? {
              ...tok,
              revoked: true,
              accessLog: [
                { at: now, action: 'Access revoked by citizen' },
                ...tok.accessLog,
              ],
            }
          : tok
      )
    );
  }, []);

  const logCoPilotAction = useCallback((id: string, action: string) => {
    const now = Date.now();
    setCopilotTokens((prev) =>
      prev.map((tok) =>
        tok.id === id
          ? {
              ...tok,
              accessLog: [{ at: now, action }, ...tok.accessLog],
            }
          : tok
      )
    );
  }, []);

  const applyPersona = useCallback(
    (personaId: PersonaId) => {
      const persona = PERSONAS.find((p) => p.id === personaId);
      if (!persona) return;

      setLangState(persona.preferredLang);
      setSimpleModeState(persona.simpleMode);
      setPlainWordsState(persona.plainWords);
      setActiveServiceId(persona.activeServiceId);

      // Merge persona prechecked docs into docStatuses under `${serviceId}:${docId}`
      setDocStatuses((prev) => {
        const next = { ...prev };
        for (const [docId, status] of Object.entries(persona.precheckedDocs)) {
          next[makeDocKey(persona.activeServiceId, docId)] = status;
        }
        return next;
      });

      setFormDraft({
        ...EMPTY_DRAFT,
        ...persona.draft,
        serviceId: persona.activeServiceId,
      });

      setActivePersona(persona.id);
      setAuthMode('guest');
      setUserName(persona.name);
      setOnboarded(true);
      setRoute('home');

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      const greeting =
        persona.preferredLang === 'kn'
          ? `${persona.name} ಪ್ರೊಫೈಲ್ ಸಕ್ರಿಯವಾಗಿದೆ (ಕನ್ನಡ · ಸರಳ ಮೋಡ್)`
          : persona.preferredLang === 'hi'
            ? `${persona.name} प्रोफ़ाइल सक्रिय हुई (हिन्दी · सरल मोड)`
            : `Loaded ${persona.name}'s journey (${persona.preferredLang.toUpperCase()})`;
      showToast(greeting, 'success');
    },
    [showToast]
  );

  const resetAllData = useCallback(() => {
    clearCivicStorage('civicstep');
    setLangState('en');
    setSimpleModeState(false);
    setPlainWordsState(true);
    setOnboarded(false);
    setAuthMode('guest');
    setUserName('');
    setRoute('home');
    setActiveServiceId(DEFAULT_SERVICE_ID);
    setSimulatedOfflineState(false);
    setDocStatuses({});
    setScanResults({});
    setCompletedSteps({});
    setApplications(INITIAL_APPLICATIONS);
    setDocConsentGivenState(false);
    setFormDraft(EMPTY_DRAFT);
    setCopilotTokens([]);
    setActivePersona(null);
    setServiceSearchQuery('');
    setActiveSituationKey(null);
    setPrivacyModalOpen(false);
    showToast('All local CivicStep data cleared from this device.', 'info');
  }, [showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      simpleMode,
      setSimpleMode,
      plainWords,
      setPlainWords,
      onboarded,
      authMode,
      userName,
      completeOnboarding,
      signOutToOnboarding,
      route,
      activeServiceId,
      navigate,
      openService,
      isOnline,
      simulatedOffline,
      setSimulatedOffline,
      docStatuses,
      setDocStatus,
      getDocStatus,
      scanResults,
      recordScanResult,
      completedSteps,
      toggleStep,
      applications,
      advanceApplicationStage,
      docConsentGiven,
      setDocConsentGiven,
      privacyModalOpen,
      setPrivacyModalOpen,
      resetAllData,
      formDraft,
      updateFormDraft,
      resetFormDraft,
      copilotTokens,
      createCoPilotToken,
      revokeCoPilotToken,
      logCoPilotAction,
      activePersona,
      applyPersona,
      showToast,
      toast,
      serviceSearchQuery,
      setServiceSearchQuery,
      activeSituationKey,
      setActiveSituationKey,
    }),
    [
      lang,
      setLang,
      simpleMode,
      setSimpleMode,
      plainWords,
      setPlainWords,
      onboarded,
      authMode,
      userName,
      completeOnboarding,
      signOutToOnboarding,
      route,
      activeServiceId,
      navigate,
      openService,
      isOnline,
      simulatedOffline,
      setSimulatedOffline,
      docStatuses,
      setDocStatus,
      getDocStatus,
      scanResults,
      recordScanResult,
      completedSteps,
      toggleStep,
      applications,
      advanceApplicationStage,
      docConsentGiven,
      setDocConsentGiven,
      privacyModalOpen,
      resetAllData,
      formDraft,
      updateFormDraft,
      resetFormDraft,
      copilotTokens,
      createCoPilotToken,
      revokeCoPilotToken,
      logCoPilotAction,
      activePersona,
      applyPersona,
      showToast,
      toast,
      serviceSearchQuery,
      activeSituationKey,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside <AppProvider>');
  }
  return ctx;
}
