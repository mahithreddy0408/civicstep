import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileSpreadsheet,
  FolderCheck,
  GraduationCap,
  HeartHandshake,
  IdCard,
  Mic,
  Plane,
  ScanLine,
  Search,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  PERSONAS,
  SERVICES,
  SERVICES_BY_ID,
  UI_COPY,
  t,
} from '../../data';
import type { JourneyStage } from '../../types/civic';
import { AudioButton, Badge, Button, Card } from '../ui';

const STAGES: JourneyStage[] = ['find', 'check', 'prepare', 'apply', 'track'];

const LIFE_SITUATIONS = [
  {
    key: 'need-id',
    icon: IdCard,
    label: {
      en: 'Lost ID / Address',
      kn: 'ಗುರುತು / ವಿಳಾಸ',
      hi: 'पहचान / पता सुधार',
    },
  },
  {
    key: 'student-scholarship',
    icon: GraduationCap,
    label: {
      en: 'College Scholarship',
      kn: 'ವಿದ್ಯಾರ್ಥಿವೇತನ',
      hi: 'छात्रवृत्ति',
    },
  },
  {
    key: 'family-benefits',
    icon: HeartHandshake,
    label: {
      en: 'Ration & Food',
      kn: 'ರೇಷನ್ ಮತ್ತು ಆಹಾರ',
      hi: 'राशन व खाद्य',
    },
  },
  {
    key: 'income-proof',
    icon: Wallet,
    label: {
      en: 'Income & Wage Proof',
      kn: 'ಆದಾಯ ಪ್ರಮಾಣ',
      hi: 'आय प्रमाण',
    },
  },
  {
    key: 'senior-support',
    icon: Briefcase,
    label: {
      en: 'Senior Pension',
      kn: 'ಹಿರಿಯರ ಪಿಂಚಣಿ',
      hi: 'वरिष्ठ पेंशन',
    },
  },
  {
    key: 'travel-driving',
    icon: Plane,
    label: {
      en: 'Passport & Driving',
      kn: 'ಪಾಸ್‌ಪೋರ್ಟ್ / ಡಿಎಲ್',
      hi: 'पासपोर्ट व लाइसेंस',
    },
  },
] as const;

const TOP_SERVICE_IDS = ['aadhaar', 'pan', 'income-cert', 'ration-card'] as const;

const STAGE_BADGE_VARIANT = {
  submitted: 'neutral',
  verification: 'amber',
  approval: 'teal',
  ready: 'emerald',
} as const;

export const HomeHub: React.FC = () => {
  const {
    lang,
    simpleMode,
    plainWords,
    userName,
    activePersona,
    activeServiceId,
    navigate,
    openService,
    getDocStatus,
    completedSteps,
    applications,
    setActiveSituationKey,
    setServiceSearchQuery,
  } = useApp();

  const reducedMotion = useReducedMotion();
  const activeService = SERVICES_BY_ID[activeServiceId] ?? SERVICES[2] ?? SERVICES[0];
  const currentPersona = PERSONAS.find((p) => p.id === activePersona);

  // Compute progress for the active service
  const requiredDocs = activeService.documents.filter((d) => d.required);
  const docsReadyCount = requiredDocs.filter(
    (d) => getDocStatus(activeService.id, d.id) === 'have'
  ).length;
  const firstMissingDoc = activeService.documents.find(
    (d) => getDocStatus(activeService.id, d.id) !== 'have'
  );
  const allDocsReady =
    requiredDocs.length > 0 && docsReadyCount === requiredDocs.length;

  const stepsDoneCount = activeService.steps.filter(
    (s) => completedSteps[`${activeService.id}:${s.id}`]
  ).length;

  // Determine current 5-stage journey highlight
  let activeStageIndex = 1; // check
  if (stepsDoneCount === activeService.steps.length && activeService.steps.length > 0) {
    activeStageIndex = 4; // track
  } else if (allDocsReady && stepsDoneCount > 0) {
    activeStageIndex = 3; // apply
  } else if (docsReadyCount > 0) {
    activeStageIndex = 2; // prepare
  }

  const displayName =
    currentPersona?.name.split(' ')[0] || userName || (lang === 'kn' ? 'ಮಿತ್ರ' : lang === 'hi' ? 'मित्र' : 'Citizen');

  const greetingHeading =
    lang === 'kn'
      ? `ನಮಸ್ಕಾರ, ${displayName} — ${t(UI_COPY.home.greeting, lang)}`
      : lang === 'hi'
        ? `नमस्ते, ${displayName} — ${t(UI_COPY.home.greeting, lang)}`
        : `Welcome back, ${displayName}`;

  const summarySpeech = `${greetingHeading}. Active service: ${t(activeService.name, lang)}. ${
    firstMissingDoc
      ? `Missing document: ${t(plainWords ? firstMissingDoc.plainName : firstMissingDoc.name, lang)}.`
      : 'All required documents are ready.'
  }`;

  const handleSituationJump = (situationKey: string) => {
    setActiveSituationKey(situationKey);
    setServiceSearchQuery('');
    navigate('services');
  };

  const popularServices = TOP_SERVICE_IDS.map((id) => SERVICES_BY_ID[id]).filter(Boolean);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="teal" size="sm" dot>
              {t(UI_COPY.home.surveyBadge, lang)}
            </Badge>
            {simpleMode && (
              <Badge variant="navy" size="sm">
                Simple Mode
              </Badge>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0E2A47] tracking-tight">
            {greetingHeading}
          </h1>
          <p className="text-sm sm:text-base text-[#43566A]">
            {t(UI_COPY.home.greeting, lang)}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <AudioButton text={summarySpeech} lang={lang} size="md" />
        </div>
      </div>

      {/* Hero "Your Next Step" Editorial Card */}
      <motion.section
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-[20px] bg-[#0E2A47] text-white p-5 sm:p-7 shadow-[0_14px_34px_rgba(14,42,71,0.18)] relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-[#0D9488]/25 blur-3xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/12 text-[#99F6E4] border border-white/15">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t(UI_COPY.common.lastVerified, lang)}: {activeService.trust.lastUpdated}
              </span>
              <span className="text-xs font-medium text-white/75">
                {t(UI_COPY.home.resumeBannerTitle, lang)}
              </span>
            </div>

            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-snug">
                {t(activeService.name, lang)}
              </h2>
              <p className="mt-1 text-sm text-white/80 max-w-2xl leading-relaxed">
                {plainWords
                  ? t(activeService.plainSummary, lang)
                  : t(activeService.summary, lang)}
              </p>
            </div>

            {/* Missing Doc Highlight Pill */}
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              {firstMissingDoc ? (
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#FEF3E2] text-[#92400E] px-3 py-1.5 text-xs sm:text-sm font-bold">
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                  <span>
                    {lang === 'kn' ? 'ಬಾಕಿ ಇರುವ ದಾಖಲೆ: ' : lang === 'hi' ? 'बाकी दस्तावेज़: ' : 'Missing: '}
                    {t(
                      plainWords ? firstMissingDoc.plainName : firstMissingDoc.name,
                      lang
                    )}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#E5F5EE] text-[#0F7A52] px-3 py-1.5 text-xs sm:text-sm font-bold">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {lang === 'kn'
                      ? 'ಎಲ್ಲಾ ಅಗತ್ಯ ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗಿವೆ!'
                      : lang === 'hi'
                        ? 'सभी ज़रूरी दस्तावेज़ तैयार हैं!'
                        : 'All required documents ready!'}
                  </span>
                </div>
              )}

              <span className="text-xs font-semibold text-white/80 tabular-nums-civic">
                {docsReadyCount}/{requiredDocs.length} docs ready
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <Button
              variant="teal"
              size="lg"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={() =>
                allDocsReady
                  ? navigate('office-ready', activeService.id)
                  : openService(activeService.id)
              }
              className="bg-[#0D9488] hover:bg-[#0F766E] border-[#0D9488] text-white whitespace-nowrap"
            >
              {allDocsReady
                ? lang === 'kn'
                  ? 'ಕಚೇರಿ-ಸಿದ್ಧ ಫೋಲ್ಡರ್'
                  : lang === 'hi'
                    ? 'ऑफिस-रेडी पैकेट देखें'
                    : 'View Office-Ready'
                : t(UI_COPY.home.resumeCta, lang)}
            </Button>
            {!allDocsReady && (
              <button
                type="button"
                onClick={() => navigate('scan', activeService.id)}
                className="text-xs font-semibold text-[#99F6E4] hover:text-white underline underline-offset-4 text-center py-1 cursor-pointer"
              >
                {lang === 'kn'
                  ? 'ಈ ದಾಖಲೆ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ'
                  : lang === 'hi'
                    ? 'दस्तावेज़ जाँचें'
                    : 'Verify doc in DocScan'}
              </button>
            )}
          </div>
        </div>

        {/* Animated 5-Stage Progress Rail: Find -> Check -> Prepare -> Apply -> Track */}
        <div className="relative z-10 mt-6 pt-5 border-t border-white/15">
          <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
            {STAGES.map((stage, idx) => {
              const completed = idx < activeStageIndex;
              const current = idx === activeStageIndex;
              return (
                <div key={stage} className="flex flex-col gap-1.5">
                  <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: completed || current ? '100%' : '0%' }}
                      transition={{ duration: reducedMotion ? 0 : 0.45, delay: idx * 0.06 }}
                      className={`h-full rounded-full ${
                        completed ? 'bg-[#5EEAD4]' : current ? 'bg-[#0D9488]' : 'bg-transparent'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10px] sm:text-xs font-semibold truncate ${
                      current
                        ? 'text-white font-bold'
                        : completed
                          ? 'text-[#99F6E4]'
                          : 'text-white/50'
                    }`}
                  >
                    {idx + 1}. {t(UI_COPY.stages[stage].label, lang)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* 3 Large Task-First Primary Journey Cards (Replacing the confusing 6-icon grid) */}
      <section aria-label="Primary actions" className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Find a service & check schemes */}
          <Card
            interactive
            padding="lg"
            onClick={() => navigate('schemes')}
            className="flex flex-col justify-between gap-4 border-[#BDD1C9] hover:border-[#1E6B5C]"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="h-12 w-12 rounded-[14px] bg-[#E6F4F0] text-[#1E6B5C] flex items-center justify-center border border-[#B7DDD3]">
                  <Compass className="h-6 w-6" aria-hidden="true" />
                </div>
                <AudioButton
                  text="Find a service and check schemes you qualify for."
                  lang={lang}
                  size="sm"
                />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#0E2A47] leading-snug">
                  {lang === 'kn'
                    ? 'ಸೇವೆ ಮತ್ತು ಯೋಜನೆ ಹುಡುಕಿ'
                    : lang === 'hi'
                      ? 'सेवा व योजनाएँ खोजें'
                      : 'Find a service & check schemes'}
                </h3>
                <p className="mt-1 text-sm text-[#43566A] leading-relaxed">
                  {lang === 'kn'
                    ? 'ನಿಮ್ಮ ವಯಸ್ಸು ಮತ್ತು ಆದಾಯಕ್ಕೆ ಸರಿಹೊಂದುವ ಯೋಜನೆಗಳನ್ನು 1 ನಿಮಿಷದಲ್ಲಿ ತಿಳಿಯಿರಿ.'
                    : lang === 'hi'
                      ? 'अपनी उम्र और आय के अनुसार सही सरकारी योजना 1 मिनट में जानें।'
                      : 'Match schemes to your profile or browse all 9 essential services.'}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#E2E8E5]">
              <span className="text-xs font-bold text-[#1E6B5C] inline-flex items-center gap-1">
                {lang === 'kn' ? 'ಯೋಜನೆ ಪರೀಕ್ಷಿಸಿ' : lang === 'hi' ? 'पात्रता जाँचें' : 'Check eligibility'}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('services');
                }}
                className="text-xs font-semibold text-[#64748B] hover:text-[#0E2A47] underline cursor-pointer"
              >
                {t(UI_COPY.home.viewAllServices, lang)}
              </button>
            </div>
          </Card>

          {/* Card 2: Check my documents */}
          <Card
            interactive
            padding="lg"
            onClick={() => navigate('scan')}
            className="flex flex-col justify-between gap-4 border-[#CBD5D1] hover:border-[#0E2A47]"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="h-12 w-12 rounded-[14px] bg-[#0E2A47] text-[#5EEAD4] flex items-center justify-center">
                  <ScanLine className="h-6 w-6" aria-hidden="true" />
                </div>
                <AudioButton
                  text="Check my documents locally before visiting the office."
                  lang={lang}
                  size="sm"
                />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#0E2A47] leading-snug">
                  {lang === 'kn'
                    ? 'ನನ್ನ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ'
                    : lang === 'hi'
                      ? 'मेरे दस्तावेज़ जाँचें'
                      : 'Check my documents'}
                </h3>
                <p className="mt-1 text-sm text-[#43566A] leading-relaxed">
                  {lang === 'kn'
                    ? 'ಫೈಲ್ ಗಾತ್ರ, ಪ್ರಕಾರ ಮತ್ತು ಕೊನೆಯ ದಿನಾಂಕವನ್ನು ಸಾಧನದಲ್ಲೇ ಪರಿಶೀಲಿಸಿ (ಅಪ್‌ಲೋಡ್ ಇಲ್ಲ).'
                    : lang === 'hi'
                      ? 'फ़ाइल साइज, प्रकार और वैधता की जाँच यहीं करें — बिना कहीं अपलोड किए।'
                      : 'Validate file size, format, and expiry privately on this device.'}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#E2E8E5]">
              <span className="text-xs font-bold text-[#0E2A47] inline-flex items-center gap-1">
                {lang === 'kn' ? 'ಡಾಕ್‌ಸ್ಕ್ಯಾನ್ ತೆರೆಯಿರಿ' : lang === 'hi' ? 'डॉकस्कैन खोलें' : 'Open DocScan AI'}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <Badge variant="emerald" size="sm">On-Device</Badge>
            </div>
          </Card>

          {/* Card 3: Talk to Sahaya voice helper */}
          <Card
            interactive
            padding="lg"
            onClick={() => navigate('voice')}
            className="flex flex-col justify-between gap-4 border-[#B7DDD3] bg-[#E6F4F0]/45 hover:border-[#1E6B5C]"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="h-12 w-12 rounded-[14px] bg-[#1E6B5C] text-white flex items-center justify-center">
                  <Mic className="h-6 w-6" aria-hidden="true" />
                </div>
                <AudioButton
                  text="Talk to Sahaya voice helper in English, Kannada, or Hindi."
                  lang={lang}
                  size="sm"
                />
              </div>
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#0E2A47] leading-snug">
                  {lang === 'kn'
                    ? 'ಸಹಾಯ ಧ್ವನಿ ಸಹಾಯಕನೊಂದಿಗೆ ಮಾತನಾಡಿ'
                    : lang === 'hi'
                      ? 'सहाय वॉइस सहायक से बात करें'
                      : 'Talk to Sahaya voice helper'}
                </h3>
                <p className="mt-1 text-sm text-[#43566A] leading-relaxed">
                  {lang === 'kn'
                    ? 'ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸರಳವಾಗಿ ಕೇಳಿ ಮತ್ತು ಧ್ವನಿ ಉತ್ತರ ಪಡೆಯಿರಿ.'
                    : lang === 'hi'
                      ? 'हिन्दी, कन्नड़ या अंग्रेज़ी में बोलकर पूछें और आसान जवाब सुनें।'
                      : 'Ask paperwork questions in English, Kannada, or Hindi with read-aloud answers.'}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#B7DDD3]/70">
              <span className="text-xs font-bold text-[#1E6B5C] inline-flex items-center gap-1">
                {lang === 'kn' ? 'ಸಹಾಯ ಆರಂಭಿಸಿ' : lang === 'hi' ? 'सहाय शुरू करें' : 'Ask Sahaya'}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <Badge variant="teal" size="sm">EN · ಕನ್ನಡ · हिन्दी</Badge>
            </div>
          </Card>
        </div>
      </section>

      {/* Life-Situation Quick Finder */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-[#0E2A47] flex items-center gap-2">
            <Search className="h-4 w-4 text-[#1E6B5C]" aria-hidden="true" />
            {t(UI_COPY.home.lifeSituationsTitle, lang)}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {LIFE_SITUATIONS.map((sit) => {
            const Icon = sit.icon;
            return (
              <button
                key={sit.key}
                type="button"
                onClick={() => handleSituationJump(sit.key)}
                className="civic-touch inline-flex items-center gap-2 rounded-full border border-[#CBD5D1] bg-white hover:bg-[#E6F4F0] hover:border-[#1E6B5C] hover:text-[#1E6B5C] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0E2033] transition-colors cursor-pointer"
              >
                <Icon className="h-4 w-4 text-[#1E6B5C] shrink-0" aria-hidden="true" />
                <span>{t(sit.label, lang)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Services Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-[#0E2A47]">
            {t(UI_COPY.home.popularServicesTitle, lang)}
          </h2>
          <button
            type="button"
            onClick={() => {
              setActiveSituationKey(null);
              navigate('services');
            }}
            className="text-xs sm:text-sm font-bold text-[#1E6B5C] hover:text-[#0E2A47] inline-flex items-center gap-1 cursor-pointer"
          >
            {t(UI_COPY.home.viewAllServices, lang)}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {popularServices.map((svc) => {
            const reqDocs = svc.documents.filter((d) => d.required);
            const doneDocs = reqDocs.filter((d) => getDocStatus(svc.id, d.id) === 'have').length;
            return (
              <Card
                key={svc.id}
                interactive
                padding="sm"
                onClick={() => openService(svc.id)}
                className="flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="neutral" size="sm">
                      {svc.surveyMentions} mentions
                    </Badge>
                    <span className="text-[11px] font-bold text-[#1E6B5C] tabular-nums-civic">
                      {doneDocs}/{reqDocs.length}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0E2A47] leading-snug">
                    {t(svc.shortName, lang)}
                  </h3>
                  <p className="text-xs text-[#43566A] line-clamp-2 leading-relaxed">
                    {t(svc.tagline, lang)}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#E2E8E5] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F7A52] truncate">
                    {t(svc.trust.officialFee, lang)}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* More Helpful Tools (Secondary Row — streamlined in Simple Mode) */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-extrabold text-[#0E2A47]">
          {t(UI_COPY.home.quickToolsTitle, lang)}
        </h2>
        <div className={`grid grid-cols-1 ${simpleMode ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-3`}>
          <Card
            interactive
            padding="sm"
            onClick={() => navigate('office-ready')}
            className="flex items-center gap-3"
          >
            <div className="h-10 w-10 rounded-xl bg-[#E5F5EE] text-[#0F7A52] flex items-center justify-center shrink-0">
              <FolderCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0E2A47] truncate">
                {t(UI_COPY.nav.office, lang)}
              </p>
              <p className="text-xs text-[#64748B] truncate">Printable 1-visit packet</p>
            </div>
          </Card>

          <Card
            interactive
            padding="sm"
            onClick={() => navigate('copilot')}
            className="flex items-center gap-3"
          >
            <div className="h-10 w-10 rounded-xl bg-[#FEF3E2] text-[#B45309] flex items-center justify-center shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0E2A47] truncate">
                {t(UI_COPY.nav.copilot, lang)}
              </p>
              <p className="text-xs text-[#64748B] truncate">Safe helper token</p>
            </div>
          </Card>

          {!simpleMode && (
            <>
              <Card
                interactive
                padding="sm"
                onClick={() => navigate('form-helper')}
                className="flex items-center gap-3"
              >
                <div className="h-10 w-10 rounded-xl bg-[#E6F4F0] text-[#1E6B5C] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0E2A47] truncate">
                    {t(UI_COPY.nav.form, lang)}
                  </p>
                  <p className="text-xs text-[#64748B] truncate">Draft kept across EN/KN/HI</p>
                </div>
              </Card>

              <Card
                interactive
                padding="sm"
                onClick={() => navigate('insights')}
                className="flex items-center gap-3"
              >
                <div className="h-10 w-10 rounded-xl bg-[#EEF4F2] text-[#0E2A47] flex items-center justify-center shrink-0">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0E2A47] truncate">
                    {t(UI_COPY.nav.insights, lang)}
                  </p>
                  <p className="text-xs text-[#64748B] truncate">132-response BMSCE study</p>
                </div>
              </Card>
            </>
          )}
        </div>
      </section>

      {/* Active Application Tracker Compact Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-[#0E2A47] flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-[#1E6B5C]" aria-hidden="true" />
            {t(UI_COPY.home.activeApplicationsTitle, lang)}
          </h2>
          <button
            type="button"
            onClick={() => navigate('office-ready')}
            className="text-xs font-bold text-[#1E6B5C] hover:text-[#0E2A47] cursor-pointer"
          >
            {lang === 'kn' ? 'ವಿವರ ನೋಡಿ' : lang === 'hi' ? 'विवरण देखें' : 'Manage'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {applications.map((app) => {
            const svc = SERVICES_BY_ID[app.serviceId];
            const stageLabelKey =
              app.stage === 'submitted'
                ? 'stageSubmitted'
                : app.stage === 'verification'
                  ? 'stageVerification'
                  : app.stage === 'approval'
                    ? 'stageApproval'
                    : 'stageReady';

            return (
              <Card
                key={app.id}
                padding="sm"
                interactive
                onClick={() => openService(app.serviceId)}
                className="space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0E2A47] truncate">
                      {svc ? t(svc.shortName, lang) : app.serviceId}
                    </p>
                    <p className="text-[11px] font-mono text-[#64748B] truncate">
                      {app.referenceNo}
                    </p>
                  </div>
                  <Badge variant={STAGE_BADGE_VARIANT[app.stage]} size="sm" dot>
                    {t(UI_COPY.common[stageLabelKey], lang)}
                  </Badge>
                </div>
                <p className="text-xs text-[#43566A] line-clamp-2 leading-relaxed">
                  {t(app.nextAction, lang)}
                </p>
                <p className="text-[11px] font-medium text-[#64748B] tabular-nums-civic">
                  {t(UI_COPY.common.expectedBy, lang)}: {app.expectedDate}
                </p>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default HomeHub;
