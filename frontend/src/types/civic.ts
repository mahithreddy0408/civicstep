/**
 * CivicStep Core Domain Types
 * All 11 Sarvam AI Indian languages + shared models across Auth, Services,
 * Schemes, Voice, DocScan, Tracker, and CoPilot.
 */

export type LocaleCode =
  | 'en-IN'
  | 'hi-IN'
  | 'bn-IN'
  | 'gu-IN'
  | 'kn-IN'
  | 'ml-IN'
  | 'mr-IN'
  | 'od-IN'
  | 'pa-IN'
  | 'ta-IN'
  | 'te-IN';

export type ThemeMode = 'light' | 'dark';

export interface LocaleInfo {
  code: LocaleCode;
  /** BCP-47 code for browser Web Speech API fallback */
  speechCode: string;
  /** Sarvam AI STT/TTS language code */
  sarvamCode: LocaleCode;
  englishName: string;
  nativeName: string;
  shortLabel: string;
  script: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  state?: string;
  preferredLocale: LocaleCode;
  role: 'citizen' | 'admin';
  createdAt: string;
}

export interface AuthSession {
  user: User;
  token: string;
  refreshToken?: string;
  expiresAt: string;
  mode: 'remote';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupPayload {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  state?: string;
  preferredLocale?: LocaleCode;
}

export interface Service {
  id: string;
  title: string;
  plainTitle: string;
  category:
    | 'Identity & IDs'
    | 'Welfare & Benefits'
    | 'Education & Jobs'
    | 'Health'
    | 'Certificates'
    | 'Housing & Land';
  department: string;
  estimatedTime: string;
  fee: string;
  officialUrl: string;
  requiredDocs: string[];
  summary: string;
  plainSummary: string;
}

export interface Scheme {
  id: string;
  title: string;
  department: string;
  benefit: string;
  category: 'Farmers' | 'Students' | 'Women' | 'Senior Citizens' | 'Health' | 'Housing';
  eligibilityTags: string[];
  matchScore?: number;
  requiredDocs: string[];
  applyUrl: string;
  summary: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  plainLabel: string;
  required: boolean;
  verified: boolean;
  status: 'ready' | 'missing' | 'needs_review';
  note?: string;
}

export interface ActiveJourney {
  id: string;
  title: string;
  department: string;
  lastVerified: string;
  currentStep: number;
  totalSteps: number;
  missingDocAlert?: string;
  checklist: ChecklistItem[];
}

export type DocCheckStatus = 'pass' | 'warn' | 'fail';

export interface DocCheckItem {
  id: string;
  label: string;
  status: DocCheckStatus;
  detail: string;
}

export interface DocCheckResult {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  width?: number;
  height?: number;
  sharpnessScore?: number;
  overallStatus: DocCheckStatus;
  checks: DocCheckItem[];
  checkedAt: string;
  /** Strictly true — DocScan never uploads bytes off-device */
  localOnly: true;
}

export type ApplicationStatus =
  | 'submitted'
  | 'verification'
  | 'approval'
  | 'ready';

export interface ApplicationRecord {
  id: string;
  referenceId: string;
  serviceId?: string;
  schemeId?: string | null;
  serviceTitle: string;
  department: string;
  status: ApplicationStatus;
  submittedAt: string;
  nextDeadline?: string;
  lastUpdate?: string;
  nextActionI18n?: Record<string, string> | null;
  notes?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  locale: LocaleCode;
  timestamp: string;
  source?: 'sarvam' | 'local';
}

export interface TranslationDictionary {
  appName: string;
  tagline: string;
  govNotice: string;
  online: string;
  offline: string;
  lightMode: string;
  darkMode: string;
  plainWords: string;
  simpleMode: string;
  languageLabel: string;
  listen: string;
  nav: {
    home: string;
    services: string;
    schemes: string;
    voice: string;
    docscan: string;
    checklist: string;
    officeReady: string;
    formHelper: string;
    copilot: string;
    tracker: string;
    renewals: string;
    offices: string;
    family: string;
    digilocker: string;
    insights: string;
  };
  groups: {
    explore: string;
    documents: string;
    household: string;
    overview: string;
  };
  auth: {
    signIn: string;
    signUp: string;
    signOut: string;
    forgotPassword: string;
    email: string;
    password: string;
    fullName: string;
    privacyBadge: string;
  };
  home: {
    greeting: string;
    resumeChecklist: string;
    verifyInDocScan: string;
    lastVerified: string;
    docsReady: string;
    quickActionsTitle: string;
    actionFindService: string;
    actionCheckScheme: string;
    actionAskVoice: string;
  };
  status: {
    ready: string;
    missing: string;
    needsReview: string;
  };
}
