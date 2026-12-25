export type Language = 'en' | 'kn' | 'hi';

export type LocalizedText = {
  en: string;
  kn: string;
  hi: string;
};

export type JourneyStage = 'find' | 'check' | 'prepare' | 'apply' | 'track';

export type ServiceCategory =
  | 'identity'
  | 'certificates'
  | 'travel'
  | 'benefits'
  | 'education';

export type DocStatus = 'have' | 'missing' | 'needs_fix';

export type AppRoute =
  | 'home'
  | 'services'
  | 'service-detail'
  | 'schemes'
  | 'voice'
  | 'scan'
  | 'office-ready'
  | 'form-helper'
  | 'copilot'
  | 'insights';

export type AuthMode = 'guest' | 'otp' | 'copilot';

export type PersonaId = 'ramesh' | 'priya' | 'lakshmi';

export type DocSpec = {
  format: string;
  maxSizeKB: number;
  dimensions?: string;
  tip: LocalizedText;
  acceptedTypes: string[];
  maxSizeLabel: string;
};

export type DocumentRequirement = {
  id: string;
  name: LocalizedText;
  plainName: LocalizedText;
  description: LocalizedText;
  required: boolean;
  category: 'identity' | 'address' | 'income' | 'age' | 'photo' | 'supporting';
  originalNeeded: boolean;
  whereToGet: LocalizedText;
  feeHint: LocalizedText;
  spec: DocSpec;
  sampleExpiry?: string;
};

export type ServiceStep = {
  id: string;
  title: LocalizedText;
  detail: LocalizedText;
  plainDetail: LocalizedText;
  mode: 'online' | 'office' | 'both';
  estimatedTime: LocalizedText;
  portalUrl?: string;
  tip?: LocalizedText;
};

export type TrustCardInfo = {
  sourceName: LocalizedText;
  portalUrl: string;
  portalLabel: string;
  lastUpdated: string;
  verifiedBy: LocalizedText;
  officialFee: LocalizedText;
  bribeWarning: LocalizedText;
  processingTime: LocalizedText;
  grievanceHelpline: string;
  grievanceUrl: string;
  freshness: 'fresh' | 'review_soon';
};

export type OfficeLocation = {
  id: string;
  name: LocalizedText;
  area: string;
  distanceKm: number;
  hours: LocalizedText;
  counter: LocalizedText;
  bestTime: LocalizedText;
  mapsQuery: string;
  acceptsToken: boolean;
};

export type GovService = {
  id: string;
  slug: string;
  category: ServiceCategory;
  icon: string;
  name: LocalizedText;
  shortName: LocalizedText;
  tagline: LocalizedText;
  difficultyScore: number;
  surveyMentions: number;
  lifeSituations: string[];
  estimatedMinutes: number;
  onlineAvailable: boolean;
  summary: LocalizedText;
  plainSummary: LocalizedText;
  eligibilityCriteria: LocalizedText[];
  plainEligibility: LocalizedText[];
  documents: DocumentRequirement[];
  steps: ServiceStep[];
  trust: TrustCardInfo;
  offices: OfficeLocation[];
};

export type Scheme = {
  id: string;
  name: LocalizedText;
  category: ServiceCategory;
  benefit: LocalizedText;
  summary: LocalizedText;
  plainSummary: LocalizedText;
  ageMin: number;
  ageMax: number;
  occupations: (
    | 'farmer'
    | 'student'
    | 'daily_wage'
    | 'self_employed'
    | 'senior'
    | 'homemaker'
    | 'all'
  )[];
  incomeBrackets: ('below_1l' | '1l_3l' | 'above_3l')[];
  tags: LocalizedText[];
  linkedServiceId?: string;
  requiredDocNames: LocalizedText[];
  trust: {
    sourceName: string;
    portalUrl: string;
    lastUpdated: string;
    officialFee: string;
  };
};

export type CoPilotToken = {
  id: string;
  token: string;
  helperName: string;
  relationship: 'relative' | 'csc_agent' | 'field_worker';
  durationHours: 1 | 24 | 168;
  createdAt: number;
  expiresAt: number;
  permissions: {
    viewChecklist: boolean;
    helpForms: boolean;
    viewDocsMeta: boolean;
  };
  revoked: boolean;
  accessLog: { at: number; action: string }[];
};

export type FormDraft = {
  fullName: string;
  age: string;
  occupation: string;
  villageOrArea: string;
  district: string;
  annualIncome: string;
  rationCardNo: string;
  phone: string;
  serviceId: string;
  notes: string;
};

export type DocScanResult = {
  docId: string;
  fileName?: string;
  status: DocStatus;
  detail: LocalizedText;
  expiryDate?: string;
  fileSizeKB?: number;
  mimeType?: string;
  dimensions?: string;
  checkedAt: number;
  isSample?: boolean;
};

export type PersonaPreset = {
  id: PersonaId;
  name: string;
  age: number;
  role: LocalizedText;
  quote: LocalizedText;
  challenge: LocalizedText;
  need: LocalizedText;
  preferredLang: Language;
  simpleMode: boolean;
  plainWords: boolean;
  activeServiceId: string;
  precheckedDocs: Record<string, DocStatus>;
  draft: Partial<FormDraft>;
  initials: string;
  accentColor: string;
};

export type GlossaryTerm = {
  key: string;
  term: LocalizedText;
  plain: LocalizedText;
  example: LocalizedText;
};

export type SurveyStat = {
  service: string;
  count: number;
};

export type ApplicationRecord = {
  id: string;
  serviceId: string;
  referenceNo: string;
  submittedAt: string;
  stage: 'submitted' | 'verification' | 'approval' | 'ready';
  expectedDate: string;
  lastUpdate: string;
  nextAction: LocalizedText;
};
