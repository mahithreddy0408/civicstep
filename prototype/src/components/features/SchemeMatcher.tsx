import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  Home,
  IndianRupee,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sprout,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { SCHEMES, t } from '../../data';
import { useApp } from '../../context/AppContext';
import type { Language, Scheme } from '../../types/civic';
import { AudioButton, Badge, Button, Card } from '../ui';

type OccupationKey =
  | 'farmer'
  | 'student'
  | 'daily_wage'
  | 'self_employed'
  | 'senior'
  | 'homemaker';

type IncomeBracket = 'below_1l' | '1l_3l' | 'above_3l';

const OCCUPATIONS: {
  key: OccupationKey;
  label: Record<Language, string>;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'farmer', label: { en: 'Farmer', kn: 'ರೈತ', hi: 'किसान' }, icon: Sprout },
  { key: 'student', label: { en: 'Student', kn: 'ವಿದ್ಯಾರ್ಥಿ', hi: 'छात्र' }, icon: GraduationCap },
  { key: 'daily_wage', label: { en: 'Daily Wage', kn: 'ದಿನಗೂಲಿ', hi: 'दिहाड़ी मज़दूर' }, icon: Wrench },
  { key: 'self_employed', label: { en: 'Self-Employed', kn: 'ಸ್ವಯಂ ಉದ್ಯೋಗಿ', hi: 'स्व-रोज़गार' }, icon: Briefcase },
  { key: 'senior', label: { en: 'Senior', kn: 'ಹಿರಿಯ ನಾಗರಿಕ', hi: 'वरिष्ठ नागरिक' }, icon: UserCheck },
  { key: 'homemaker', label: { en: 'Homemaker', kn: 'ಗೃಹಿಣಿ', hi: 'गृहिणी' }, icon: Home },
];

const INCOME_BRACKETS: {
  key: IncomeBracket;
  label: Record<Language, string>;
  desc: Record<Language, string>;
}[] = [
  {
    key: 'below_1l',
    label: { en: 'Below ₹1 Lakh', kn: '₹1 ಲಕ್ಷಕ್ಕಿಂತ ಕಡಿಮೆ', hi: '₹1 लाख से कम' },
    desc: { en: 'BPL / Priority household', kn: 'BPL / ಆದ್ಯತಾ ಕುಟುಂಬ', hi: 'BPL / प्राथमिकता परिवार' },
  },
  {
    key: '1l_3l',
    label: { en: '₹1L – ₹3L', kn: '₹1 ಲಕ್ಷ – ₹3 ಲಕ್ಷ', hi: '₹1 लाख – ₹3 लाख' },
    desc: { en: 'Lower-middle income', kn: 'ಮಧ್ಯಮ-ಕಡಿಮೆ ಆದಾಯ', hi: 'निम्न-मध्यम आय' },
  },
  {
    key: 'above_3l',
    label: { en: 'Above ₹3 Lakh', kn: '₹3 ಲಕ್ಷಕ್ಕಿಂತ ಹೆಚ್ಚು', hi: '₹3 लाख से अधिक' },
    desc: { en: 'General / APL household', kn: 'ಸಾಮಾನ್ಯ / APL ಕುಟುಂಬ', hi: 'सामान्य / APL परिवार' },
  },
];

const AGE_PRESETS = [19, 28, 45, 62];

const COPY = {
  title: {
    en: 'Scheme Matcher',
    kn: 'ಯೋಜನೆ ಹೊಂದಾಣಿಕೆ',
    hi: 'योजना मैचर',
  },
  subtitle: {
    en: 'Answer 3 quick questions to see Karnataka & Central schemes you may qualify for — no login needed.',
    kn: 'ನಿಮಗೆ ಅರ್ಹವಾದ ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಯೋಜನೆಗಳನ್ನು ನೋಡಲು 3 ಸರಳ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ.',
    hi: 'पात्र कर्नाटक और केंद्रीय योजनाएँ देखने के लिए 3 आसान सवालों के जवाब दें।',
  },
  liveMatches: {
    en: 'schemes match so far',
    kn: 'ಯೋಜನೆಗಳು ಹೊಂದಿಕೆಯಾಗಿವೆ',
    hi: 'योजनाएँ मेल खाती हैं',
  },
  stepOf: { en: 'Step', kn: 'ಹಂತ', hi: 'चरण' },
  q1Title: { en: 'How old are you?', kn: 'ನಿಮ್ಮ ವಯಸ್ಸು ಎಷ್ಟು?', hi: 'आपकी उम्र क्या है?' },
  q1Hint: {
    en: 'Age helps us include student scholarships, youth grants, or senior citizen pensions.',
    kn: 'ವಿದ್ಯಾರ್ಥಿವೇತನ, ಯುವ ನಿಧಿ ಅಥವಾ ಹಿರಿಯ ನಾಗರಿಕ ಪಿಂಚಣಿ ಗುರುತಿಸಲು ವಯಸ್ಸು ಸಹಾಯ ಮಾಡುತ್ತದೆ.',
    hi: 'उम्र से छात्रवृत्ति, युवा निधि या वरिष्ठ नागरिक पेंशन पहचानने में मदद मिलती है।',
  },
  years: { en: 'years', kn: 'ವರ್ಷಗಳು', hi: 'वर्ष' },
  q2Title: {
    en: 'What describes your work best?',
    kn: 'ನಿಮ್ಮ ಕೆಲಸ ಯಾವುದು?',
    hi: 'आप क्या काम करते हैं?',
  },
  q2Hint: {
    en: 'Pick the closest match — you can change it anytime.',
    kn: 'ನಿಮಗೆ ಹತ್ತಿರವಾದ ಆಯ್ಕೆಯನ್ನು ಆರಿಸಿ — ಯಾವಾಗ ಬೇಕಾದರೂ ಬದಲಾಯಿಸಬಹುದು.',
    hi: 'सबसे नज़दीकी विकल्प चुनें — आप इसे कभी भी बदल सकते हैं।',
  },
  q3Title: {
    en: 'Annual household income?',
    kn: 'ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ?',
    hi: 'वार्षिक पारिवारिक आय?',
  },
  q3Hint: {
    en: 'Approximate range is enough. Nothing leaves your device.',
    kn: 'ಅಂದಾಜು ಮೊತ್ತ ಸಾಕು. ಯಾವುದೇ ಮಾಹಿತಿ ನಿಮ್ಮ ಫೋನ್ ಬಿಟ್ಟು ಹೊರಹೋಗುವುದಿಲ್ಲ.',
    hi: 'अनुमानित आय काफ़ी है। कोई भी डेटा आपके डिवाइस से बाहर नहीं जाता।',
  },
  back: { en: 'Back', kn: 'ಹಿಂದೆ', hi: 'पीछे' },
  next: { en: 'Continue', kn: 'ಮುಂದುವರಿಯಿರಿ', hi: 'आगे बढ़ें' },
  seeResults: { en: 'Show My Schemes', kn: 'ನನ್ನ ಯೋಜನೆಗಳು ನೋಡಿ', hi: 'मेरी योजनाएँ देखें' },
  reset: { en: 'Start Over', kn: 'ಮತ್ತೆ ಆರಂಭಿಸಿ', hi: 'फिर से शुरू करें' },
  resultsTitle: {
    en: 'Your matched schemes',
    kn: 'ನಿಮಗೆ ಹೊಂದಿಕೆಯಾದ ಯೋಜನೆಗಳು',
    hi: 'आपके लिए मेल खाती योजनाएँ',
  },
  whyMatch: {
    en: 'Matches your',
    kn: 'ಹೊಂದಿಕೆಯ ಕಾರಣ',
    hi: 'मेल का कारण',
  },
  matchAge: { en: 'age', kn: 'ವಯಸ್ಸು', hi: 'उम्र' },
  matchOccupation: { en: 'occupation', kn: 'ವೃತ್ತಿ', hi: 'काम' },
  matchIncome: { en: 'income', kn: 'ಆದಾಯ', hi: 'आय' },
  requiredDocs: { en: 'Documents needed', kn: 'ಅಗತ್ಯ ದಾಖಲೆಗಳು', hi: 'ज़रूरी दस्तावेज़' },
  prepareChecklist: {
    en: 'Prepare Checklist',
    kn: 'ಪಟ್ಟಿ ಸಿದ್ಧಪಡಿಸಿ',
    hi: 'सूची तैयार करें',
  },
  officialPortal: { en: 'Official Portal', kn: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್', hi: 'आधिकारिक पोर्टल' },
  verified: { en: 'Verified', kn: 'ದೃಢೀಕೃತ', hi: 'सत्यापित' },
  fee: { en: 'Fee', kn: 'ಶುಲ್ಕ', hi: 'शुल्क' },
  editAnswers: { en: 'Edit answers', kn: 'ಉತ್ತರ ಬದಲಿಸಿ', hi: 'जवाब बदलें' },
} as const;

type ScoredScheme = {
  scheme: Scheme;
  score: number;
  ageOk: boolean;
  occOk: boolean;
  incOk: boolean;
};

export const SchemeMatcher: React.FC = () => {
  const { lang, plainWords, simpleMode, navigate } = useApp();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [age, setAge] = useState<number>(35);
  const [occupation, setOccupation] = useState<OccupationKey | null>(null);
  const [income, setIncome] = useState<IncomeBracket | null>(null);

  const scored = useMemo<ScoredScheme[]>(() => {
    const items = SCHEMES.map((scheme) => {
      const ageOk = age >= scheme.ageMin && age <= scheme.ageMax;
      const occOk =
        occupation === null
          ? true
          : scheme.occupations.includes('all') || scheme.occupations.includes(occupation);
      const incOk = income === null ? true : scheme.incomeBrackets.includes(income);

      let score = 0;
      if (ageOk) score += 2;
      if (occOk) {
        score += occupation && scheme.occupations.includes(occupation) ? 4 : 2;
      }
      if (incOk) score += 3;

      return { scheme, score, ageOk, occOk, incOk };
    });

    return items
      .filter((item) => item.ageOk && item.occOk && item.incOk)
      .sort((a, b) => b.score - a.score);
  }, [age, occupation, income]);

  const handleReset = () => {
    setAge(35);
    setOccupation(null);
    setIncome(null);
    setStep(1);
  };

  const handlePrepare = (scheme: Scheme) => {
    if (scheme.linkedServiceId) {
      navigate('service-detail', scheme.linkedServiceId);
    } else {
      navigate('services');
    }
  };

  const progressPercent = step === 4 ? 100 : (step / 3) * 100;

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1E6B5C]">
            <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            <span>{COPY.title[lang]}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0E2A47]">
            {step === 4 ? COPY.resultsTitle[lang] : COPY.title[lang]}
          </h1>
          <p className="text-sm sm:text-base text-[#43566A] max-w-2xl leading-relaxed">
            {COPY.subtitle[lang]}
          </p>
        </div>

        {/* Live Match Counter */}
        <motion.div
          key={scored.length}
          initial={{ scale: 0.94 }}
          animate={{ scale: 1 }}
          className="inline-flex items-center gap-2 rounded-full bg-[#E5F5EE] border border-[#BCE3D2] px-4 py-2 self-start sm:self-auto"
        >
          <Sparkles className="h-4 w-4 text-[#0F7A52]" aria-hidden="true" />
          <span className="font-display text-lg font-extrabold text-[#0F7A52] tabular-nums-civic">
            {scored.length}
          </span>
          <span className="text-xs sm:text-sm font-semibold text-[#0E2033]">
            {COPY.liveMatches[lang]}
          </span>
        </motion.div>
      </div>

      {/* Progress Bar */}
      {step < 4 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#43566A]">
            <span>
              {COPY.stepOf[lang]} {step} / 3
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-[#1E6B5C] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {COPY.reset[lang]}
            </button>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8E5]">
            <motion.div
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="h-full rounded-full bg-[#1E6B5C]"
            />
          </div>
        </div>
      )}

      {/* Steps / Results */}
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2 }}
          >
            <Card padding="lg" className="space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-[#0E2A47]">
                  {COPY.q1Title[lang]}
                </h2>
                <p className="text-sm text-[#43566A]">{COPY.q1Hint[lang]}</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-center rounded-[16px] bg-[#EEF4F2] border border-[#DCE8E4] py-5">
                  <span className="font-display text-5xl font-extrabold text-[#0E2A47] tabular-nums-civic">
                    {age}
                  </span>
                  <span className="ml-2 text-base font-semibold text-[#43566A]">
                    {COPY.years[lang]}
                  </span>
                </div>

                <input
                  type="range"
                  min={14}
                  max={85}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  aria-label={COPY.q1Title[lang]}
                  className="w-full accent-[#1E6B5C] h-2 cursor-pointer"
                />

                <div className="flex flex-wrap justify-center gap-2">
                  {AGE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAge(preset)}
                      className={[
                        'civic-touch rounded-full border px-4 py-2 text-sm font-semibold transition-all cursor-pointer tabular-nums-civic',
                        age === preset
                          ? 'bg-[#0E2A47] text-white border-[#0E2A47]'
                          : 'bg-white text-[#43566A] border-[#CBD5D1] hover:bg-[#EEF4F2]',
                      ].join(' ')}
                    >
                      {preset} {COPY.years[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => setStep(2)}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  {COPY.next[lang]}
                </Button>
              </div>
            </Card>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2 }}
          >
            <Card padding="lg" className="space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-[#0E2A47]">
                  {COPY.q2Title[lang]}
                </h2>
                <p className="text-sm text-[#43566A]">{COPY.q2Hint[lang]}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {OCCUPATIONS.map((occ) => {
                  const Icon = occ.icon;
                  const active = occupation === occ.key;
                  return (
                    <button
                      key={occ.key}
                      type="button"
                      onClick={() => setOccupation(occ.key)}
                      className={[
                        'civic-touch flex flex-col items-center justify-center gap-2.5 rounded-[16px] border-2 p-4 sm:p-5 text-center transition-all cursor-pointer',
                        active
                          ? 'bg-[#E6F4F0] border-[#1E6B5C] text-[#0E2A47] shadow-sm'
                          : 'bg-white border-[#E2E8E5] text-[#43566A] hover:border-[#B7DDD3] hover:bg-[#F6F8F7]',
                      ].join(' ')}
                    >
                      <div
                        className={[
                          'flex h-11 w-11 items-center justify-center rounded-xl',
                          active ? 'bg-[#1E6B5C] text-white' : 'bg-[#EEF4F2] text-[#1E6B5C]',
                        ].join(' ')}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="text-sm font-bold">{occ.label[lang]}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setStep(1)}
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                  {COPY.back[lang]}
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  {COPY.next[lang]}
                </Button>
              </div>
            </Card>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div
            key="step-3"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2 }}
          >
            <Card padding="lg" className="space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-[#0E2A47]">
                  {COPY.q3Title[lang]}
                </h2>
                <p className="text-sm text-[#43566A]">{COPY.q3Hint[lang]}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {INCOME_BRACKETS.map((bracket) => {
                  const active = income === bracket.key;
                  return (
                    <button
                      key={bracket.key}
                      type="button"
                      onClick={() => setIncome(bracket.key)}
                      className={[
                        'civic-touch flex flex-col items-start gap-2 rounded-[16px] border-2 p-4 sm:p-5 text-left transition-all cursor-pointer',
                        active
                          ? 'bg-[#E6F4F0] border-[#1E6B5C] shadow-sm'
                          : 'bg-white border-[#E2E8E5] hover:border-[#B7DDD3] hover:bg-[#F6F8F7]',
                      ].join(' ')}
                    >
                      <div
                        className={[
                          'flex h-10 w-10 items-center justify-center rounded-xl',
                          active ? 'bg-[#1E6B5C] text-white' : 'bg-[#EEF4F2] text-[#1E6B5C]',
                        ].join(' ')}
                      >
                        <IndianRupee className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="font-display text-base font-extrabold text-[#0E2A47]">
                        {bracket.label[lang]}
                      </div>
                      <div className="text-xs text-[#43566A]">{bracket.desc[lang]}</div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setStep(2)}
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                  {COPY.back[lang]}
                </Button>
                <Button
                  variant="teal"
                  size="lg"
                  onClick={() => setStep(4)}
                  rightIcon={<Sparkles className="h-4 w-4" />}
                >
                  {COPY.seeResults[lang]} ({scored.length})
                </Button>
              </div>
            </Card>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div
            key="step-4"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            {/* Active filter pills summary */}
            <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="navy" size="sm">
                  {age} {COPY.years[lang]}
                </Badge>
                {occupation && (
                  <Badge variant="teal" size="sm">
                    {OCCUPATIONS.find((o) => o.key === occupation)?.label[lang]}
                  </Badge>
                )}
                {income && (
                  <Badge variant="emerald" size="sm">
                    {INCOME_BRACKETS.find((b) => b.key === income)?.label[lang]}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => setStep(1)}>
                  {COPY.editAnswers[lang]}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  {COPY.reset[lang]}
                </Button>
              </div>
            </Card>

            {/* Matched Scheme Cards */}
            <div className="space-y-4">
              {scored.map(({ scheme }, idx) => {
                const desc = plainWords ? t(scheme.plainSummary, lang) : t(scheme.summary, lang);
                const matchReasons = [
                  COPY.matchAge[lang],
                  occupation ? COPY.matchOccupation[lang] : null,
                  income ? COPY.matchIncome[lang] : null,
                ]
                  .filter(Boolean)
                  .join(', ');

                return (
                  <motion.div
                    key={scheme.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(idx * 0.04, 0.24) }}
                  >
                    <Card padding={simpleMode ? 'lg' : 'md'} className="space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="emerald" size="sm" icon={<CheckCircle2 className="h-3 w-3" />}>
                              {COPY.whyMatch[lang]} {matchReasons}
                            </Badge>
                            {scheme.tags.slice(0, 2).map((tag, i) => (
                              <Badge key={i} variant="neutral" size="sm">
                                {t(tag, lang)}
                              </Badge>
                            ))}
                          </div>
                          <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0E2A47]">
                            {t(scheme.name, lang)}
                          </h3>
                        </div>

                        <div className="shrink-0 rounded-[12px] bg-[#E6F4F0] border border-[#B7DDD3] px-3.5 py-2 text-left sm:text-right">
                          <div className="font-display text-sm sm:text-base font-extrabold text-[#1E6B5C]">
                            {t(scheme.benefit, lang)}
                          </div>
                        </div>
                      </div>

                      <p className="text-sm text-[#43566A] leading-relaxed">{desc}</p>

                      {/* Required Doc Chips */}
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          {COPY.requiredDocs[lang]}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {scheme.requiredDocNames.map((doc, i) => (
                            <span
                              key={i}
                              className="rounded-full bg-[#EEF4F2] border border-[#DCE8E4] px-2.5 py-1 text-xs font-medium text-[#0E2033]"
                            >
                              {t(doc, lang)}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Trust & Actions footer */}
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-[#E2E8E5]">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#0E2033]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#0F7A52]" aria-hidden="true" />
                            {scheme.trust.sourceName}
                          </span>
                          <span>
                            {COPY.verified[lang]}: {scheme.trust.lastUpdated}
                          </span>
                          <span>
                            {COPY.fee[lang]}: <strong className="text-[#0E2033]">{scheme.trust.officialFee}</strong>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <AudioButton
                            text={`${t(scheme.name, lang)}. ${t(scheme.benefit, lang)}. ${desc}`}
                            lang={lang}
                            size="sm"
                          />
                          <a
                            href={scheme.trust.portalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[10px] border border-[#CBD5D1] px-3 py-1.5 text-xs font-semibold text-[#0E2A47] hover:bg-[#EEF4F2]"
                          >
                            {COPY.officialPortal[lang]}
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handlePrepare(scheme)}
                            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                          >
                            {COPY.prepareChecklist[lang]}
                          </Button>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SchemeMatcher;
