import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  ExternalLink,
  FileBadge2,
  FileText,
  Fingerprint,
  Globe2,
  GraduationCap,
  IndianRupee,
  Info,
  Lightbulb,
  MapPin,
  Plane,
  RotateCcw,
  ScanLine,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Users,
  Vote,
  X,
  XCircle,
} from 'lucide-react';
import {
  GLOSSARY_TERMS,
  SERVICES,
  SERVICES_BY_ID,
  UI_COPY,
  t,
} from '../../data';
import { useApp } from '../../context/AppContext';
import type {
  ApplicationRecord,
  DocStatus,
  GovService,
  JourneyStage,
  Language,
  ServiceCategory,
} from '../../types/civic';
import {
  AudioButton,
  Badge,
  Button,
  Card,
  PlainTermBadge,
  TrustCard,
} from '../ui';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

const SERVICE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Fingerprint,
  CreditCard,
  FileBadge2,
  ShoppingBasket,
  Plane,
  Users,
  Car,
  Vote,
  GraduationCap,
};

function ServiceIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: string;
  className?: string;
}) {
  const Icon = SERVICE_ICON_MAP[name] ?? FileText;
  return <Icon className={className} aria-hidden="true" />;
}

const CATEGORY_TABS: { id: 'all' | ServiceCategory; label: Record<Language, string> }[] = [
  { id: 'all', label: { en: 'All', kn: 'ಎಲ್ಲಾ', hi: 'सभी' } },
  { id: 'identity', label: { en: 'Identity', kn: 'ಗುರುತು', hi: 'पहचान' } },
  { id: 'certificates', label: { en: 'Certificates', kn: 'ಪ್ರಮಾಣಪತ್ರ', hi: 'प्रमाण पत्र' } },
  { id: 'travel', label: { en: 'Travel', kn: 'ಪ್ರಯಾಣ', hi: 'यात्रा' } },
  { id: 'benefits', label: { en: 'Benefits', kn: 'ಸೌಲಭ್ಯಗಳು', hi: 'लाभ' } },
  { id: 'education', label: { en: 'Education', kn: 'ಶಿಕ್ಷಣ', hi: 'शिक्षा' } },
];

const SITUATION_KEYS = [
  'need-id',
  'student-scholarship',
  'family-benefits',
  'travel-driving',
  'senior-support',
  'income-proof',
] as const;

const COPY = {
  searchPlaceholder: {
    en: 'Search services, documents, or offices…',
    kn: 'ಸೇವೆಗಳು, ದಾಖಲೆಗಳು ಅಥವಾ ಕಚೇರಿ ಹುಡುಕಿ…',
    hi: 'सेवाएँ, दस्तावेज़ या दफ़्तर खोजें…',
  },
  clearSearch: { en: 'Clear search', kn: 'ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ', hi: 'खोज साफ़ करें' },
  lifeSituations: { en: 'By life situation', kn: 'ಅಗತ್ಯದ ಪ್ರಕಾರ', hi: 'ज़रूरत के अनुसार' },
  allSituations: { en: 'All situations', kn: 'ಎಲ್ಲಾ ಅಗತ್ಯಗಳು', hi: 'सभी ज़रूरतें' },
  onlineAvailable: { en: 'Online available', kn: 'ಆನ್‌ಲೈನ್ ಲಭ್ಯ', hi: 'ऑनलाइन उपलब्ध' },
  officeVisit: { en: 'Office visit', kn: 'ಕಚೇರಿ ಭೇಟಿ', hi: 'दफ़्तर भेंट' },
  reviewSoon: { en: 'Re-check soon', kn: 'ಮರುಪರಿಶೀಲನೆ', hi: 'पुनः जाँचें' },
  surveyMentions: { en: 'mentions', kn: 'ದೂರುಗಳು', hi: 'शिकायतें' },
  difficulty: { en: 'Difficulty', kn: 'ಕಠಿಣತೆ', hi: 'कठिनता' },
  readiness: { en: 'Readiness', kn: 'ಸಿದ್ಧತೆ', hi: 'तैयारी' },
  docsReady: { en: 'docs ready', kn: 'ದಾಖಲೆಗಳು ಸಿದ್ಧ', hi: 'दस्तावेज़ तैयार' },
  openGuide: { en: 'Open Guide', kn: 'ಮಾರ್ಗದರ್ಶಿ ತೆರೆಯಿರಿ', hi: 'गाइड खोलें' },
  noResultsTitle: {
    en: 'No matching services found',
    kn: 'ಯಾವುದೇ ಸೇವೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    hi: 'कोई सेवा नहीं मिली',
  },
  noResultsBody: {
    en: 'Try another keyword or clear your filters to browse all 9 citizen services.',
    kn: 'ಬೇರೆ ಪದ ಬಳಸಿ ಅಥವಾ ಫಿಲ್ಟರ್ ತೆರವುಗೊಳಿಸಿ ಎಲ್ಲಾ 9 ಸೇವೆಗಳನ್ನು ನೋಡಿ.',
    hi: 'दूसरा शब्द लिखें या सभी 9 सेवाएँ देखने के लिए फ़िल्टर साफ़ करें।',
  },
  resetFilters: { en: 'Reset filters', kn: 'ಫಿಲ್ಟರ್ ಮರುಹೊಂದಿಸಿ', hi: 'फ़िल्टर रीसेट करें' },
  showingCount: { en: 'Showing', kn: 'ತೋರಿಸಲಾಗುತ್ತಿದೆ', hi: 'दिखाई जा रही हैं' },
  of: { en: 'of', kn: 'ರಲ್ಲಿ', hi: 'में से' },
  backToServices: { en: 'All services', kn: 'ಎಲ್ಲಾ ಸೇವೆಗಳು', hi: 'सभी सेवाएँ' },
  plainWordsOn: { en: 'Plain Words: On', kn: 'ಸರಳ ಪದಗಳು: ಚಾಲನೆ', hi: 'आसान शब्द: चालू' },
  plainWordsOff: { en: 'Plain Words', kn: 'ಸರಳ ಪದಗಳು', hi: 'आसान शब्द' },
  officeReadyCta: { en: 'Office-Ready Check', kn: 'ಕಚೇರಿ ಸಿದ್ಧತೆ', hi: 'ऑफिस-रेडी जाँच' },
  eligibility: { en: 'Who can apply', kn: 'ಯಾರು ಅರ್ಜಿ ಸಲ್ಲಿಸಬಹುದು', hi: 'कौन आवेदन कर सकता है' },
  keyTerms: { en: 'Plain-language glossary', kn: 'ಸರಳ ಪದಗಳ ಅರ್ಥ', hi: 'आसान शब्दकोश' },
  keyTermsHint: {
    en: 'Tap any dotted term to see what it means in everyday words.',
    kn: 'ಸರಳ ಅರ್ಥವನ್ನು ನೋಡಲು ಚುಕ್ಕೆ ಗುರುತಿನ ಪದವನ್ನು ಒತ್ತಿರಿ.',
    hi: 'सरल अर्थ जानने के लिए बिंदुदार शब्द पर टैप करें।',
  },
  checkHeading: {
    en: 'Am I ready before I visit?',
    kn: 'ಕಚೇರಿಗೆ ಹೋಗುವ ಮುನ್ನ ನಾನು ಸಿದ್ಧನಾಗಿದ್ದೇನೆಯೇ?',
    hi: 'क्या मैं दफ़्तर जाने के लिए तैयार हूँ?',
  },
  checkSubtitle: {
    en: 'Review your readiness score, missing items, and nearest verified office counter.',
    kn: 'ನಿಮ್ಮ ಸಿದ್ಧತೆ ಅಂಕ, ಬಾಕಿ ದಾಖಲೆಗಳು ಮತ್ತು ಹತ್ತಿರದ ಕಚೇರಿ ಕೌಂಟರ್ ನೋಡಿ.',
    hi: 'अपना तैयारी स्कोर, बाकी दस्तावेज़ और नज़दीकी दफ़्तर काउंटर देखें।',
  },
  have: { en: 'Have', kn: 'ಇದೆ', hi: 'है' },
  missing: { en: 'Missing', kn: 'ಇಲ್ಲ', hi: 'नहीं है' },
  needsFix: { en: 'Needs Fix', kn: 'ಸರಿಪಡಿಸಿ', hi: 'सुधार ज़रूरी' },
  required: { en: 'Required', kn: 'ಕಡ್ಡಾಯ', hi: 'अनिवार्य' },
  optional: { en: 'Optional', kn: 'ಐಚ್ಛಿಕ', hi: 'वैकल्पिक' },
  originalNeeded: { en: 'Original needed', kn: 'ಮೂಲ ದಾಖಲೆ ಅಗತ್ಯ', hi: 'मूल प्रति ज़रूरी' },
  photocopyOk: { en: 'Copy accepted', kn: 'ನಕಲು ಸಾಕು', hi: 'फ़ोटोकॉपी चलेगी' },
  whereToGet: { en: 'Where to get it', kn: 'ಎಲ್ಲಿ ಪಡೆಯಬಹುದು', hi: 'कहाँ से बनवाएँ' },
  scanThisDoc: { en: 'Scan this doc', kn: 'ಈ ದಾಖಲೆ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ', hi: 'यह दस्तावेज़ स्कैन करें' },
  officialFee: { en: 'Fee hint', kn: 'ಶುಲ್ಕ ಮಾಹಿತಿ', hi: 'शुल्क संकेत' },
  uploadSpec: { en: 'Upload spec', kn: 'ಅಪ್‌ಲೋಡ್ ನಿಯಮ', hi: 'अपलोड नियम' },
  stepsCompleted: { en: 'steps done', kn: 'ಹಂತಗಳು ಪೂರ್ಣ', hi: 'चरण पूरे' },
  online: { en: 'Online', kn: 'ಆನ್‌ಲೈನ್', hi: 'ऑनलाइन' },
  office: { en: 'Office', kn: 'ಕಚೇರಿ', hi: 'दफ़्तर' },
  both: { en: 'Online / Office', kn: 'ಆನ್‌ಲೈನ್ / ಕಚೇರಿ', hi: 'ऑनलाइन / दफ़्तर' },
  fillDraftCta: {
    en: 'Fill Draft with Flexi-Lang',
    kn: 'ಫ್ಲೆಕ್ಸಿ-ಲ್ಯಾಂಗ್‌ನೊಂದಿಗೆ ಫಾರ್ಮ್ ಭರ್ತಿ',
    hi: 'फ़्लेक्सी-लैंग से ड्राफ़्ट भरें',
  },
  openPortal: { en: 'Open Portal', kn: 'ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ', hi: 'पोर्टल खोलें' },
  trackHeading: { en: 'Track your application', kn: 'ನಿಮ್ಮ ಅರ್ಜಿಯ ಸ್ಥಿತಿ', hi: 'अपने आवेदन की स्थिति' },
  noApps: {
    en: 'No active application recorded for this service yet.',
    kn: 'ಈ ಸೇವೆಗೆ ಇನ್ನೂ ಯಾವುದೇ ಸಕ್ರಿಯ ಅರ್ಜಿ ಇಲ್ಲ.',
    hi: 'इस सेवा के लिए अभी कोई सक्रिय आवेदन दर्ज नहीं है।',
  },
  noAppsHint: {
    en: 'Prepare your checklist first, then submit online or at your nearest Bengaluru One / Nadakacheri counter.',
    kn: 'ಮೊದಲು ದಾಖಲೆಗಳನ್ನು ಸಿದ್ಧಪಡಿಸಿ, ನಂತರ ಆನ್‌ಲೈನ್ ಅಥವಾ ಹತ್ತಿರದ ಬೆಂಗಳೂರು ಒನ್ / ನಾಡಕಚೇರಿಯಲ್ಲಿ ಸಲ್ಲಿಸಿ.',
    hi: 'पहले दस्तावेज़ तैयार करें, फिर ऑनलाइन या नज़दीकी बेंगलुरु वन / नाडकाचेरी में जमा करें।',
  },
  refNo: { en: 'Reference No.', kn: 'ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ', hi: 'संदर्भ संख्या' },
  submittedOn: { en: 'Submitted', kn: 'ಸಲ್ಲಿಕೆ ದಿನಾಂಕ', hi: 'जमा तिथि' },
  expectedBy: { en: 'Expected by', kn: 'ನಿರೀಕ್ಷಿತ ದಿನಾಂಕ', hi: 'अपेक्षित तिथि' },
  nextAction: { en: 'Next action', kn: 'ಮುಂದಿನ ಕ್ರಮ', hi: 'अगला कदम' },
  simulateNext: {
    en: 'Simulate next stage',
    kn: 'ಮುಂದಿನ ಹಂತ ತೋರಿಸಿ',
    hi: 'अगला चरण देखें',
  },
  allStagesComplete: {
    en: 'Ready for pickup / download',
    kn: 'ಪಡೆಯಲು / ಡೌನ್‌ಲೋಡ್‌ಗೆ ಸಿದ್ಧ',
    hi: 'प्राप्त करने / डाउनलोड के लिए तैयार',
  },
  nearbyOffices: { en: 'Verified nearby counters', kn: 'ಹತ್ತಿರದ ಕಚೇರಿಗಳು', hi: 'नज़दीकी सत्यापित काउंटर' },
  bestTime: { en: 'Best time', kn: 'ಉತ್ತಮ ಸಮಯ', hi: 'उत्तम समय' },
  acceptsToken: { en: 'Accepts e-Token', kn: 'ಇ-ಟೋಕನ್ ಲಭ್ಯ', hi: 'ई-टोकन उपलब्ध' },
  openMaps: { en: 'Directions', kn: 'ದಿಕ್ಕುಗಳು', hi: 'रास्ता' },
  tipLabel: { en: 'Helpful tip', kn: 'ಉಪಯುಕ್ತ ಸಲಹೆ', hi: 'मददगार सुझाव' },
  markDone: { en: 'Mark done', kn: 'ಪೂರ್ಣಗೊಳಿಸಿ', hi: 'पूरा हुआ' },
  done: { en: 'Done', kn: 'ಪೂರ್ಣ', hi: 'पूर्ण' },
  prepareBtn: { en: 'Open Checklist', kn: 'ಪಟ್ಟಿ ತೆರೆಯಿರಿ', hi: 'सूची खोलें' },
  scanBtn: { en: 'Scan Documents', kn: 'ದಾಖಲೆ ಸ್ಕ್ಯಾನ್', hi: 'दस्तावेज़ स्कैन' },
  goApplyBtn: { en: 'View Apply Steps', kn: 'ಅರ್ಜಿ ಹಂತಗಳು ನೋಡಿ', hi: 'आवेदन चरण देखें' },
} as const;

const STAGE_TABS: { id: JourneyStage; label: Record<Language, string> }[] = [
  { id: 'find', label: { en: 'Find', kn: 'ಹುಡುಕಿ', hi: 'खोजें' } },
  { id: 'check', label: { en: 'Check', kn: 'ಪರಿಶೀಲಿಸಿ', hi: 'जाँचें' } },
  { id: 'prepare', label: { en: 'Prepare', kn: 'ಸಿದ್ಧಪಡಿಸಿ', hi: 'तैयारी' } },
  { id: 'apply', label: { en: 'Apply', kn: 'ಅರ್ಜಿ', hi: 'आवेदन' } },
  { id: 'track', label: { en: 'Track', kn: 'ಸ್ಥಿತಿ', hi: 'ट्रैक' } },
];

const APP_STAGES: { id: ApplicationRecord['stage']; label: Record<Language, string> }[] = [
  { id: 'submitted', label: { en: 'Submitted', kn: 'ಸಲ್ಲಿಸಲಾಗಿದೆ', hi: 'जमा' } },
  { id: 'verification', label: { en: 'Verification', kn: 'ಪರಿಶೀಲನೆ', hi: 'सत्यापन' } },
  { id: 'approval', label: { en: 'Approval', kn: 'ಅನುಮೋದನೆ', hi: 'मंज़ूरी' } },
  { id: 'ready', label: { en: 'Ready', kn: 'ಸಿದ್ಧ', hi: 'तैयार' } },
];

const SERVICE_GLOSSARY_KEYS: Record<string, string[]> = {
  aadhaar: ['e-kyc', 'self-attested', 'acknowledgement'],
  pan: ['e-kyc', 'self-attested', 'acknowledgement'],
  'income-cert': ['rd-number', 'tehsildar', 'affidavit', 'self-attested'],
  'ration-card': ['bpl-apl', 'e-kyc', 'domicile'],
  passport: ['self-attested', 'gazetted-officer', 'acknowledgement'],
  'caste-cert': ['rd-number', 'tehsildar', 'affidavit', 'domicile'],
  'driving-license': ['self-attested', 'acknowledgement', 'gazetted-officer'],
  'voter-id': ['epic', 'domicile', 'acknowledgement'],
  scholarship: ['rd-number', 'domicile', 'bpl-apl', 'e-kyc'],
};

function getReadiness(
  service: GovService,
  getDocStatus: (serviceId: string, docId: string) => DocStatus
) {
  const requiredDocs = service.documents.filter((d) => d.required);
  const total = requiredDocs.length || 1;
  let have = 0;
  let needsFix = 0;
  let missing = 0;

  for (const doc of requiredDocs) {
    const status = getDocStatus(service.id, doc.id);
    if (status === 'have') have += 1;
    else if (status === 'needs_fix') needsFix += 1;
    else missing += 1;
  }

  const percent = Math.round((have / total) * 100);
  return { have, needsFix, missing, total, percent };
}

/* -------------------------------------------------------------------------- */
/* ServiceExplorer                                                             */
/* -------------------------------------------------------------------------- */

export const ServiceExplorer: React.FC = () => {
  const {
    lang,
    plainWords,
    simpleMode,
    openService,
    getDocStatus,
    serviceSearchQuery,
    setServiceSearchQuery,
    activeSituationKey,
    setActiveSituationKey,
  } = useApp();

  const [activeCategory, setActiveCategory] = useState<'all' | ServiceCategory>('all');

  const filteredServices = useMemo(() => {
    const q = serviceSearchQuery.trim().toLowerCase();
    return SERVICES.filter((svc) => {
      if (activeCategory !== 'all' && svc.category !== activeCategory) {
        return false;
      }
      if (activeSituationKey && !svc.lifeSituations.includes(activeSituationKey)) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        svc.name.en,
        svc.name.kn,
        svc.name.hi,
        svc.tagline.en,
        svc.tagline.kn,
        svc.tagline.hi,
        svc.plainSummary.en,
        svc.category,
        ...svc.documents.map((d) => `${d.name.en} ${d.name.kn} ${d.name.hi}`),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [activeCategory, activeSituationKey, serviceSearchQuery]);

  const hasActiveFilters =
    activeCategory !== 'all' ||
    activeSituationKey !== null ||
    serviceSearchQuery.trim().length > 0;

  const resetFilters = () => {
    setActiveCategory('all');
    setActiveSituationKey(null);
    setServiceSearchQuery('');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0E2A47]">
            {t(UI_COPY.services.directoryTitle, lang)}
          </h1>
          <p className="text-sm sm:text-base text-[#43566A] max-w-2xl leading-relaxed">
            {t(UI_COPY.services.directorySubtitle, lang)}
          </p>
        </div>

        <Badge variant="teal" size="md" className="self-start sm:self-auto">
          {COPY.showingCount[lang]} {filteredServices.length} {COPY.of[lang]} {SERVICES.length}
        </Badge>
      </div>

      {/* Search + Filters panel */}
      <Card padding={simpleMode ? 'lg' : 'md'} className="space-y-4">
        {/* Search Input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={serviceSearchQuery}
            onChange={(e) => setServiceSearchQuery(e.target.value)}
            placeholder={COPY.searchPlaceholder[lang]}
            aria-label={COPY.searchPlaceholder[lang]}
            className={[
              'w-full rounded-[14px] border border-[#CBD5D1] bg-[#F6F8F7] pl-10 pr-10 text-sm sm:text-base',
              'text-[#0E2033] placeholder:text-[#64748B]',
              'focus:border-[#1E6B5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20',
              'transition-colors',
              simpleMode ? 'min-h-[54px]' : 'min-h-[46px]',
            ].join(' ')}
          />
          {serviceSearchQuery && (
            <button
              type="button"
              onClick={() => setServiceSearchQuery('')}
              aria-label={COPY.clearSearch[lang]}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64748B] hover:bg-[#E2E8E5] hover:text-[#0E2033] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Life Situation filter chips */}
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            {COPY.lifeSituations[lang]}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveSituationKey(null)}
              className={[
                'civic-touch rounded-full border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer',
                activeSituationKey === null
                  ? 'bg-[#0E2A47] text-white border-[#0E2A47] shadow-xs'
                  : 'bg-white text-[#43566A] border-[#CBD5D1] hover:bg-[#EEF4F2]',
              ].join(' ')}
            >
              {COPY.allSituations[lang]}
            </button>
            {SITUATION_KEYS.map((key) => {
              const info = UI_COPY.lifeSituations[key];
              const isSelected = activeSituationKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveSituationKey(isSelected ? null : key)}
                  className={[
                    'civic-touch rounded-full border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer',
                    isSelected
                      ? 'bg-[#1E6B5C] text-white border-[#1E6B5C] shadow-xs'
                      : 'bg-white text-[#43566A] border-[#CBD5D1] hover:bg-[#E6F4F0] hover:border-[#B7DDD3] hover:text-[#1E6B5C]',
                  ].join(' ')}
                >
                  {t(info.label, lang)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Tabs with Framer Motion layoutId */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#E2E8E5]">
          <div
            role="tablist"
            aria-label="Service categories"
            className="flex flex-wrap gap-1.5 pt-2"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(tab.id)}
                  className={[
                    'relative civic-touch rounded-[10px] px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
                    active ? 'text-[#0E2A47]' : 'text-[#64748B] hover:text-[#0E2033]',
                  ].join(' ')}
                >
                  {active && (
                    <motion.span
                      layoutId="service-category-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-[10px] bg-[#E6F4F0] border border-[#B7DDD3]"
                    />
                  )}
                  <span className="relative z-10">{tab.label[lang]}</span>
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E6B5C] hover:underline pt-2 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {COPY.resetFilters[lang]}
            </button>
          )}
        </div>
      </Card>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <Card padding="lg" className="text-center py-12 space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4F2] text-[#64748B]">
            <Search className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#0E2A47]">
            {COPY.noResultsTitle[lang]}
          </h2>
          <p className="text-sm text-[#43566A] max-w-md mx-auto">
            {COPY.noResultsBody[lang]}
          </p>
          <div className="pt-2">
            <Button variant="teal" onClick={resetFilters} leftIcon={<RotateCcw className="h-4 w-4" />}>
              {COPY.resetFilters[lang]}
            </Button>
          </div>
        </Card>
      ) : (
        <div
          className={[
            'grid gap-4',
            simpleMode
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
          ].join(' ')}
        >
          {filteredServices.map((service, idx) => {
            const readiness = getReadiness(service, getDocStatus);
            const isReviewSoon = service.trust.freshness === 'review_soon';

            return (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.24) }}
              >
                <Card
                  interactive
                  padding={simpleMode ? 'lg' : 'md'}
                  onClick={() => openService(service.id)}
                  className="h-full flex flex-col justify-between gap-4 group"
                >
                  <div className="space-y-3.5">
                    {/* Top row: Icon + badges */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#E6F4F0] text-[#1E6B5C] border border-[#B7DDD3] group-hover:bg-[#1E6B5C] group-hover:text-white transition-colors">
                        <ServiceIcon name={service.icon} className="h-5 w-5" />
                      </div>

                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Badge
                          variant={service.onlineAvailable ? 'teal' : 'neutral'}
                          size="sm"
                          icon={
                            service.onlineAvailable ? (
                              <Globe2 className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Building2 className="h-3 w-3" aria-hidden="true" />
                            )
                          }
                        >
                          {service.onlineAvailable
                            ? COPY.onlineAvailable[lang]
                            : COPY.officeVisit[lang]}
                        </Badge>
                        {isReviewSoon && (
                          <Badge
                            variant="amber"
                            size="sm"
                            icon={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
                          >
                            {COPY.reviewSoon[lang]}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Title & Summary */}
                    <div className="space-y-1.5">
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#0E2A47] leading-snug group-hover:text-[#1E6B5C] transition-colors">
                        {t(service.name, lang)}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#43566A] leading-relaxed line-clamp-2">
                        {plainWords ? t(service.plainSummary, lang) : t(service.tagline, lang)}
                      </p>
                    </div>

                    {/* Survey difficulty / mentions */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#EEF4F2] px-2 py-0.5 font-medium text-[#0E2033]">
                        <Users className="h-3 w-3 text-[#1E6B5C]" aria-hidden="true" />
                        <span className="tabular-nums-civic">{service.surveyMentions}</span>{' '}
                        {COPY.surveyMentions[lang]}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span className="tabular-nums-civic">{service.estimatedMinutes} min</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {COPY.difficulty[lang]}:{' '}
                        <strong className="text-[#0E2033] tabular-nums-civic">
                          {service.difficultyScore}/5
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Readiness bar + Open Guide */}
                  <div className="space-y-3 pt-3 border-t border-[#E2E8E5]">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#43566A]">
                          {readiness.have}/{readiness.total} {COPY.docsReady[lang]}
                        </span>
                        <span
                          className={[
                            'font-bold tabular-nums-civic',
                            readiness.percent === 100
                              ? 'text-[#0F7A52]'
                              : readiness.percent > 0
                                ? 'text-[#1E6B5C]'
                                : 'text-[#64748B]',
                          ].join(' ')}
                        >
                          {readiness.percent}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF4F2]">
                        <div
                          className={[
                            'h-full rounded-full transition-all duration-300',
                            readiness.percent === 100 ? 'bg-[#0F7A52]' : 'bg-[#0D9488]',
                          ].join(' ')}
                          style={{ width: `${readiness.percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#64748B] truncate max-w-[60%]">
                        {t(service.trust.officialFee, lang)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-[#0E2A47] group-hover:text-[#1E6B5C] transition-colors">
                        {COPY.openGuide[lang]}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* ServiceDetail (5-stage interactive guided workspace)                        */
/* -------------------------------------------------------------------------- */

export const ServiceDetail: React.FC = () => {
  const {
    lang,
    plainWords,
    simpleMode,
    activeServiceId,
    navigate,
    getDocStatus,
    setDocStatus,
    completedSteps,
    toggleStep,
    applications,
    advanceApplicationStage,
    showToast,
  } = useApp();

  const service = SERVICES_BY_ID[activeServiceId] ?? SERVICES[0];
  const [activeStage, setActiveStage] = useState<JourneyStage>('prepare');
  const [localPlain, setLocalPlain] = useState<boolean>(plainWords);
  const [expandedWhere, setExpandedWhere] = useState<Record<string, boolean>>({});

  const readiness = useMemo(
    () => getReadiness(service, getDocStatus),
    [service, getDocStatus]
  );

  const stepProgress = useMemo(() => {
    const total = service.steps.length || 1;
    const doneCount = service.steps.filter(
      (s) => Boolean(completedSteps[`${service.id}:${s.id}`])
    ).length;
    return { doneCount, total, percent: Math.round((doneCount / total) * 100) };
  }, [service, completedSteps]);

  const matchingApps = useMemo(
    () => applications.filter((a) => a.serviceId === service.id),
    [applications, service.id]
  );

  const glossaryItems = useMemo(() => {
    const keys = SERVICE_GLOSSARY_KEYS[service.id] ?? ['self-attested', 'acknowledgement', 'e-kyc'];
    return GLOSSARY_TERMS.filter((g) => keys.includes(g.key));
  }, [service.id]);

  const summaryText = localPlain ? t(service.plainSummary, lang) : t(service.summary, lang);
  const eligibilityItems = localPlain
    ? service.plainEligibility
    : service.eligibilityCriteria;

  const handleStatusChange = (docId: string, status: DocStatus) => {
    setDocStatus(service.id, docId, status);
    const label =
      status === 'have'
        ? COPY.have[lang]
        : status === 'needs_fix'
          ? COPY.needsFix[lang]
          : COPY.missing[lang];
    showToast(`${label}`, status === 'have' ? 'success' : status === 'needs_fix' ? 'warning' : 'info');
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Top breadcrumb + back */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('services')}
          className="civic-touch inline-flex items-center gap-1.5 text-sm font-semibold text-[#43566A] hover:text-[#0E2A47] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{COPY.backToServices[lang]}</span>
        </button>

        {service.trust.freshness === 'review_soon' && (
          <Badge variant="amber" size="sm" icon={<AlertTriangle className="h-3.5 w-3.5" />}>
            {COPY.reviewSoon[lang]}
          </Badge>
        )}
      </div>

      {/* Header Card */}
      <Card padding={simpleMode ? 'lg' : 'md'} className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-[16px] bg-[#0E2A47] text-white shadow-sm">
              <ServiceIcon name={service.icon} className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0 space-y-1">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0E2A47] leading-tight">
                {t(service.name, lang)}
              </h1>
              <p className="text-sm text-[#43566A] leading-relaxed max-w-2xl">
                {summaryText}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <AudioButton
              text={`${t(service.name, lang)}. ${summaryText}`}
              lang={lang}
              size="md"
            />

            <button
              type="button"
              onClick={() => setLocalPlain((p) => !p)}
              aria-pressed={localPlain}
              className={[
                'civic-touch inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer min-h-[38px]',
                localPlain
                  ? 'bg-[#0E2A47] text-white border-[#0E2A47]'
                  : 'bg-white text-[#43566A] border-[#CBD5D1] hover:bg-[#EEF4F2]',
              ].join(' ')}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{localPlain ? COPY.plainWordsOn[lang] : COPY.plainWordsOff[lang]}</span>
            </button>

            <Button
              variant="teal"
              size="md"
              onClick={() => navigate('office-ready', service.id)}
              leftIcon={<ShieldCheck className="h-4 w-4" />}
            >
              {COPY.officeReadyCta[lang]}
            </Button>
          </div>
        </div>

        {/* 5-Stage Guided Workspace Tab Rail */}
        <div
          role="tablist"
          aria-label="5-stage guided workflow"
          className="grid grid-cols-5 gap-1.5 rounded-[14px] bg-[#EEF4F2] p-1.5 border border-[#DCE8E4]"
        >
          {STAGE_TABS.map((stage, index) => {
            const active = activeStage === stage.id;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveStage(stage.id)}
                className={[
                  'relative civic-touch flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-[10px] px-2 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer',
                  active ? 'text-white' : 'text-[#43566A] hover:text-[#0E2A47]',
                ].join(' ')}
              >
                {active && (
                  <motion.span
                    layoutId="detail-stage-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-[10px] bg-[#0E2A47] shadow-sm"
                  />
                )}
                <span
                  className={[
                    'relative z-10 inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold',
                    active ? 'bg-white/20 text-white' : 'bg-white text-[#0E2A47] border border-[#CBD5D1]',
                  ].join(' ')}
                >
                  {index + 1}
                </span>
                <span className="relative z-10 truncate">{stage.label[lang]}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Active Stage Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeStage}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className="space-y-4"
        >
          {/* ---------------- 1. FIND / OVERVIEW ---------------- */}
          {activeStage === 'find' && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Card padding="md" className="lg:col-span-2 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-[#0E2A47]">
                      {COPY.eligibility[lang]}
                    </h2>
                    <Badge variant="teal" size="sm">
                      {service.onlineAvailable ? COPY.onlineAvailable[lang] : COPY.officeVisit[lang]}
                    </Badge>
                  </div>

                  <ul className="space-y-2.5">
                    {eligibilityItems.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-[#0E2033]">
                        <CheckCircle2
                          className="h-4.5 w-4.5 text-[#0F7A52] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed">{t(item, lang)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      variant="primary"
                      onClick={() => setActiveStage('prepare')}
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      {COPY.prepareBtn[lang]}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => navigate('scan', service.id)}
                      leftIcon={<ScanLine className="h-4 w-4" />}
                    >
                      {COPY.scanBtn[lang]}
                    </Button>
                  </div>
                </Card>

                {/* Plain-language Glossary */}
                <Card tint="teal" padding="md" className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Info className="h-4 w-4 text-[#1E6B5C]" aria-hidden="true" />
                    <h2 className="font-display text-base font-bold text-[#0E2A47]">
                      {COPY.keyTerms[lang]}
                    </h2>
                  </div>
                  <p className="text-xs text-[#43566A] leading-relaxed">
                    {COPY.keyTermsHint[lang]}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {glossaryItems.map((term) => (
                      <span
                        key={term.key}
                        className="rounded-[10px] bg-white px-2.5 py-1.5 border border-[#B7DDD3] text-xs sm:text-sm"
                      >
                        <PlainTermBadge glossaryTerm={term} lang={lang} />
                      </span>
                    ))}
                  </div>
                </Card>
              </div>

              <TrustCard trust={service.trust} lang={lang} />
            </>
          )}

          {/* ---------------- 2. CHECK READINESS ---------------- */}
          {activeStage === 'check' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card padding="md" className="lg:col-span-2 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-bold text-[#0E2A47]">
                      {COPY.checkHeading[lang]}
                    </h2>
                    <p className="text-sm text-[#43566A]">{COPY.checkSubtitle[lang]}</p>
                  </div>
                  <div className="flex items-center gap-2 rounded-[14px] bg-[#EEF4F2] px-4 py-2 border border-[#DCE8E4]">
                    <span className="font-display text-2xl font-extrabold text-[#0E2A47] tabular-nums-civic">
                      {readiness.percent}%
                    </span>
                    <span className="text-xs font-semibold text-[#43566A]">
                      {COPY.readiness[lang]}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#EEF4F2]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${readiness.percent}%` }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    className={[
                      'h-full rounded-full',
                      readiness.percent === 100 ? 'bg-[#0F7A52]' : 'bg-[#0D9488]',
                    ].join(' ')}
                  />
                </div>

                {/* Summary counts */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-[12px] bg-[#E5F5EE] border border-[#BCE3D2] p-3 text-center">
                    <div className="font-display text-2xl font-extrabold text-[#0F7A52] tabular-nums-civic">
                      {readiness.have}
                    </div>
                    <div className="text-xs font-semibold text-[#0F7A52]">{COPY.have[lang]}</div>
                  </div>
                  <div className="rounded-[12px] bg-[#FEF3E2] border border-[#F2D199] p-3 text-center">
                    <div className="font-display text-2xl font-extrabold text-[#B45309] tabular-nums-civic">
                      {readiness.needsFix}
                    </div>
                    <div className="text-xs font-semibold text-[#B45309]">{COPY.needsFix[lang]}</div>
                  </div>
                  <div className="rounded-[12px] bg-[#FDECEC] border border-[#F3BFBF] p-3 text-center">
                    <div className="font-display text-2xl font-extrabold text-[#B91C1C] tabular-nums-civic">
                      {readiness.missing}
                    </div>
                    <div className="text-xs font-semibold text-[#B91C1C]">{COPY.missing[lang]}</div>
                  </div>
                </div>

                {/* Quick actions */}
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Button
                    variant="primary"
                    onClick={() => setActiveStage('prepare')}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    {COPY.prepareBtn[lang]}
                  </Button>
                  <Button
                    variant="teal"
                    onClick={() => navigate('office-ready', service.id)}
                    leftIcon={<ShieldCheck className="h-4 w-4" />}
                  >
                    {COPY.officeReadyCta[lang]}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => navigate('scan', service.id)}
                    leftIcon={<ScanLine className="h-4 w-4" />}
                  >
                    {COPY.scanBtn[lang]}
                  </Button>
                </div>
              </Card>

              {/* Nearby Offices */}
              <Card padding="md" className="space-y-3">
                <h3 className="font-display text-base font-bold text-[#0E2A47] flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#1E6B5C]" aria-hidden="true" />
                  {COPY.nearbyOffices[lang]}
                </h3>
                <div className="space-y-2.5">
                  {service.offices.slice(0, 2).map((office) => (
                    <div
                      key={office.id}
                      className="rounded-[12px] bg-[#F6F8F7] border border-[#E2E8E5] p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-bold text-[#0E2A47] leading-snug">
                          {t(office.name, lang)}
                        </div>
                        <span className="text-xs font-semibold text-[#1E6B5C] whitespace-nowrap tabular-nums-civic">
                          {office.distanceKm} km
                        </span>
                      </div>
                      <p className="text-xs text-[#43566A]">{t(office.hours, lang)}</p>
                      <p className="text-xs text-[#64748B]">
                        <strong className="text-[#0E2033]">{COPY.bestTime[lang]}:</strong>{' '}
                        {t(office.bestTime, lang)}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        {office.acceptsToken ? (
                          <Badge variant="emerald" size="sm">
                            {COPY.acceptsToken[lang]}
                          </Badge>
                        ) : (
                          <span />
                        )}
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(office.mapsQuery)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E2A47] hover:text-[#1E6B5C]"
                        >
                          {COPY.openMaps[lang]}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* ---------------- 3. PREPARE / CHECKLIST ---------------- */}
          {activeStage === 'prepare' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="text-sm font-semibold text-[#0E2A47]">
                  {readiness.have}/{readiness.total} {COPY.docsReady[lang]} ({readiness.percent}%)
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('scan', service.id)}
                  leftIcon={<ScanLine className="h-4 w-4" />}
                >
                  {COPY.scanBtn[lang]}
                </Button>
              </div>

              <div className="space-y-3">
                {service.documents.map((doc) => {
                  const status = getDocStatus(service.id, doc.id);
                  const isExpanded = Boolean(expandedWhere[doc.id]);
                  const docTitle = localPlain ? t(doc.plainName, lang) : t(doc.name, lang);

                  return (
                    <Card
                      key={doc.id}
                      padding="md"
                      tint={
                        status === 'have'
                          ? 'emerald'
                          : status === 'needs_fix'
                            ? 'amber'
                            : 'none'
                      }
                      className="space-y-3 transition-colors"
                    >
                      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="font-display text-base font-bold text-[#0E2A47]">
                              {docTitle}
                            </h3>
                            <Badge variant={doc.required ? 'navy' : 'neutral'} size="sm">
                              {doc.required ? COPY.required[lang] : COPY.optional[lang]}
                            </Badge>
                            <Badge variant={doc.originalNeeded ? 'amber' : 'teal'} size="sm">
                              {doc.originalNeeded
                                ? COPY.originalNeeded[lang]
                                : COPY.photocopyOk[lang]}
                            </Badge>
                          </div>
                          <p className="text-xs sm:text-sm text-[#43566A] leading-relaxed">
                            {t(doc.description, lang)}
                          </p>
                        </div>

                        {/* Status Toggle Group */}
                        <div
                          role="group"
                          aria-label={`Status for ${docTitle}`}
                          className="inline-flex shrink-0 rounded-[12px] bg-white p-1 border border-[#CBD5D1] gap-1 self-start"
                        >
                          <button
                            type="button"
                            onClick={() => handleStatusChange(doc.id, 'have')}
                            className={[
                              'civic-touch inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer',
                              status === 'have'
                                ? 'bg-[#0F7A52] text-white shadow-xs'
                                : 'text-[#43566A] hover:bg-[#E5F5EE] hover:text-[#0F7A52]',
                            ].join(' ')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{COPY.have[lang]}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(doc.id, 'missing')}
                            className={[
                              'civic-touch inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer',
                              status === 'missing'
                                ? 'bg-[#B91C1C] text-white shadow-xs'
                                : 'text-[#43566A] hover:bg-[#FDECEC] hover:text-[#B91C1C]',
                            ].join(' ')}
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{COPY.missing[lang]}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(doc.id, 'needs_fix')}
                            className={[
                              'civic-touch inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer',
                              status === 'needs_fix'
                                ? 'bg-[#B45309] text-white shadow-xs'
                                : 'text-[#43566A] hover:bg-[#FEF3E2] hover:text-[#B45309]',
                            ].join(' ')}
                          >
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{COPY.needsFix[lang]}</span>
                          </button>
                        </div>
                      </div>

                      {/* Spec & Fee strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/5 text-xs text-[#43566A]">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                          <span className="inline-flex items-center gap-1">
                            <IndianRupee className="h-3.5 w-3.5 text-[#1E6B5C]" aria-hidden="true" />
                            <strong className="text-[#0E2033]">{COPY.officialFee[lang]}:</strong>{' '}
                            {t(doc.feeHint, lang)}
                          </span>
                          <span>
                            <strong className="text-[#0E2033]">{COPY.uploadSpec[lang]}:</strong>{' '}
                            {doc.spec.format} · ≤ {doc.spec.maxSizeLabel}
                            {doc.spec.dimensions ? ` · ${doc.spec.dimensions}` : ''}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedWhere((prev) => ({
                                ...prev,
                                [doc.id]: !prev[doc.id],
                              }))
                            }
                            className="inline-flex items-center gap-1 font-semibold text-[#1E6B5C] hover:underline cursor-pointer"
                          >
                            <span>{COPY.whereToGet[lang]}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => navigate('scan', service.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-white border border-[#B7DDD3] px-2.5 py-1 font-semibold text-[#0E2A47] hover:bg-[#E6F4F0] cursor-pointer"
                          >
                            <ScanLine className="h-3.5 w-3.5 text-[#1E6B5C]" aria-hidden="true" />
                            <span>{COPY.scanThisDoc[lang]}</span>
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="rounded-[10px] bg-white/90 border border-[#DCE8E4] px-3.5 py-2.5 text-xs sm:text-sm text-[#0E2033] space-y-1">
                          <div>
                            <strong className="text-[#1E6B5C]">{COPY.whereToGet[lang]}:</strong>{' '}
                            {t(doc.whereToGet, lang)}
                          </div>
                          <div className="text-xs text-[#43566A]">
                            <strong className="text-[#0E2033]">{COPY.tipLabel[lang]}:</strong>{' '}
                            {t(doc.spec.tip, lang)}
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>

              <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
                <Button
                  variant="teal"
                  onClick={() => navigate('office-ready', service.id)}
                  leftIcon={<ShieldCheck className="h-4 w-4" />}
                >
                  {COPY.officeReadyCta[lang]}
                </Button>
                <Button
                  variant="primary"
                  onClick={() => setActiveStage('apply')}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  {COPY.goApplyBtn[lang]}
                </Button>
              </div>
            </div>
          )}

          {/* ---------------- 4. APPLY / STEPS ---------------- */}
          {activeStage === 'apply' && (
            <div className="space-y-4">
              {/* Progress summary bar */}
              <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="text-sm font-bold text-[#0E2A47] tabular-nums-civic">
                    {stepProgress.doneCount}/{stepProgress.total} {COPY.stepsCompleted[lang]}
                  </div>
                  <div className="hidden sm:block h-2 w-40 overflow-hidden rounded-full bg-[#EEF4F2]">
                    <div
                      className="h-full rounded-full bg-[#0F7A52] transition-all duration-300"
                      style={{ width: `${stepProgress.percent}%` }}
                    />
                  </div>
                </div>

                <Button
                  variant="teal"
                  size="sm"
                  onClick={() => navigate('form-helper', service.id)}
                  leftIcon={<Sparkles className="h-4 w-4" />}
                >
                  {COPY.fillDraftCta[lang]}
                </Button>
              </Card>

              {/* Steps list */}
              <div className="space-y-3">
                {service.steps.map((step, index) => {
                  const isDone = Boolean(completedSteps[`${service.id}:${step.id}`]);
                  return (
                    <Card
                      key={step.id}
                      padding="md"
                      tint={isDone ? 'emerald' : 'none'}
                      className="space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleStep(service.id, step.id)}
                          aria-pressed={isDone}
                          aria-label={`${isDone ? COPY.done[lang] : COPY.markDone[lang]}: ${t(step.title, lang)}`}
                          className={[
                            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 font-bold text-sm transition-all cursor-pointer',
                            isDone
                              ? 'bg-[#0F7A52] border-[#0F7A52] text-white'
                              : 'bg-white border-[#CBD5D1] text-[#0E2A47] hover:border-[#1E6B5C]',
                          ].join(' ')}
                        >
                          {isDone ? <Check className="h-4 w-4" /> : index + 1}
                        </button>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h3
                              className={[
                                'font-display text-base font-bold leading-snug',
                                isDone ? 'text-[#0F7A52] line-through decoration-1' : 'text-[#0E2A47]',
                              ].join(' ')}
                            >
                              {t(step.title, lang)}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant={
                                  step.mode === 'online'
                                    ? 'teal'
                                    : step.mode === 'office'
                                      ? 'amber'
                                      : 'neutral'
                                }
                                size="sm"
                              >
                                {step.mode === 'online'
                                  ? COPY.online[lang]
                                  : step.mode === 'office'
                                    ? COPY.office[lang]
                                    : COPY.both[lang]}
                              </Badge>
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B]">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {t(step.estimatedTime, lang)}
                              </span>
                            </div>
                          </div>

                          <p className="text-sm text-[#43566A] leading-relaxed">
                            {localPlain ? t(step.plainDetail, lang) : t(step.detail, lang)}
                          </p>

                          {step.tip && (
                            <div className="flex items-start gap-2 rounded-[10px] bg-[#FEF3E2]/75 border border-[#F2D199] px-3 py-2 text-xs text-[#92400E]">
                              <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>
                                <strong>{COPY.tipLabel[lang]}:</strong> {t(step.tip, lang)}
                              </span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            {step.portalUrl && (
                              <a
                                href={step.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0E2A47] hover:text-[#1E6B5C] underline underline-offset-2"
                              >
                                {COPY.openPortal[lang]}
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                            <AudioButton
                              text={`${t(step.title, lang)}. ${localPlain ? t(step.plainDetail, lang) : t(step.detail, lang)}`}
                              lang={lang}
                              size="sm"
                            />
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <Button
                  variant="primary"
                  onClick={() => navigate('form-helper', service.id)}
                  leftIcon={<Sparkles className="h-4 w-4" />}
                >
                  {COPY.fillDraftCta[lang]}
                </Button>
              </div>
            </div>
          )}

          {/* ---------------- 5. TRACK APPLICATION ---------------- */}
          {activeStage === 'track' && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0E2A47]">
                {COPY.trackHeading[lang]}
              </h2>

              {matchingApps.length === 0 ? (
                <Card padding="lg" className="text-center space-y-3 py-10">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4F2] text-[#64748B]">
                    <Clock className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0E2A47]">
                    {COPY.noApps[lang]}
                  </h3>
                  <p className="text-sm text-[#43566A] max-w-md mx-auto">
                    {COPY.noAppsHint[lang]}
                  </p>
                  <div className="flex justify-center gap-2 pt-2">
                    <Button variant="primary" onClick={() => setActiveStage('prepare')}>
                      {COPY.prepareBtn[lang]}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => navigate('form-helper', service.id)}
                    >
                      {COPY.fillDraftCta[lang]}
                    </Button>
                  </div>
                </Card>
              ) : (
                matchingApps.map((app) => {
                  const stageIdx = APP_STAGES.findIndex((s) => s.id === app.stage);
                  const isComplete = app.stage === 'ready';

                  return (
                    <Card key={app.id} padding="lg" className="space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                            {COPY.refNo[lang]}
                          </div>
                          <div className="font-display text-lg sm:text-xl font-extrabold text-[#0E2A47] tabular-nums-civic">
                            {app.referenceNo}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {COPY.submittedOn[lang]}: {app.submittedAt} · {COPY.expectedBy[lang]}:{' '}
                            <span className="font-semibold text-[#0E2033]">
                              {app.expectedDate}
                            </span>
                          </div>
                        </div>

                        <Badge
                          variant={isComplete ? 'emerald' : 'teal'}
                          size="md"
                          dot
                        >
                          {APP_STAGES[stageIdx]?.label[lang] ?? app.stage}
                        </Badge>
                      </div>

                      {/* 4-node progress timeline */}
                      <div className="grid grid-cols-4 gap-2 pt-1">
                        {APP_STAGES.map((node, idx) => {
                          const completed = idx < stageIdx || isComplete;
                          const current = idx === stageIdx && !isComplete;
                          return (
                            <div key={node.id} className="space-y-2">
                              <div className="flex items-center gap-1.5">
                                <div
                                  className={[
                                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                                    completed
                                      ? 'bg-[#0F7A52] text-white'
                                      : current
                                        ? 'bg-[#0E2A47] text-white ring-4 ring-[#E6F4F0]'
                                        : 'bg-[#EEF4F2] text-[#64748B] border border-[#CBD5D1]',
                                  ].join(' ')}
                                >
                                  {completed ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                                </div>
                                {idx < APP_STAGES.length - 1 && (
                                  <div
                                    className={[
                                      'h-1 flex-1 rounded-full transition-colors',
                                      idx < stageIdx ? 'bg-[#0F7A52]' : 'bg-[#DCE8E4]',
                                    ].join(' ')}
                                  />
                                )}
                              </div>
                              <div
                                className={[
                                  'text-xs font-semibold truncate',
                                  completed || current ? 'text-[#0E2A47]' : 'text-[#64748B]',
                                ].join(' ')}
                              >
                                {node.label[lang]}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[12px] bg-[#EEF4F2] border border-[#DCE8E4] px-4 py-3">
                        <div className="text-sm text-[#0E2033]">
                          <strong className="text-[#1E6B5C]">{COPY.nextAction[lang]}:</strong>{' '}
                          {t(app.nextAction, lang)}
                        </div>
                        {!isComplete ? (
                          <Button
                            variant="teal"
                            size="sm"
                            onClick={() => {
                              advanceApplicationStage(app.id);
                              showToast(COPY.simulateNext[lang], 'success');
                            }}
                          >
                            {COPY.simulateNext[lang]}
                          </Button>
                        ) : (
                          <Badge variant="emerald" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                            {COPY.allStagesComplete[lang]}
                          </Badge>
                        )}
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default ServiceExplorer;
