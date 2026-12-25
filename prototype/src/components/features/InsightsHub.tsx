import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  GitBranch,
  GraduationCap,
  Heart,
  Layers,
  Lightbulb,
  MessageSquareQuote,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
  Users,
  Wrench,
  AlertTriangle,
  Hand,
  Brain,
  Smile,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AFFINITY_PILLARS,
  EMPATHY_MAP,
  FISHBONE_BRANCHES,
  HMW_QUESTIONS,
  ORIGINAL_PROTOTYPE_SCREENS,
  PERSONAS,
  PHASE5_USABILITY,
  POV_STATEMENTS,
  RESEARCH_CREDITS,
  SURVEY_STATS,
  UI_COPY,
  t,
} from '../../data';
import type { AppRoute, Language, LocalizedText } from '../../types/civic';
import { Badge, Button, Card } from '../ui';

type InsightsTab = 'empathy' | 'define' | 'prototype' | 'usability' | 'team';

const PHASE_LABELS: Record<
  InsightsTab,
  { step: string; short: LocalizedText; full: LocalizedText }
> = {
  empathy: {
    step: '01',
    short: { en: 'Empathy', kn: 'ಸಹಾನುಭೂತಿ', hi: 'एम्पैथी' },
    full: { en: 'Empathy & Survey', kn: 'ಸಹಾನುಭೂತಿ ಮತ್ತು ಸಮೀಕ್ಷೆ', hi: 'एम्पैथी व सर्वे' },
  },
  define: {
    step: '02',
    short: { en: 'Define', kn: 'ವ್ಯಾಖ್ಯಾನ', hi: 'परिभाषा' },
    full: { en: 'Define & Root Causes', kn: 'ಮೂಲ ಕಾರಣ ವಿಶ್ಲೇಷಣೆ', hi: 'परिभाषा व मूल कारण' },
  },
  prototype: {
    step: '03–04',
    short: { en: 'Ideate & Prototype', kn: 'ಕಲ್ಪನೆ & ಮಾದರಿ', hi: 'विचार व प्रोटोटाइप' },
    full: { en: '9 Prototype Screens', kn: '9 ಮಾದರಿ ಪರದೆಗಳು', hi: '9 प्रोटोटाइप स्क्रीन' },
  },
  usability: {
    step: '05',
    short: { en: 'Test & Impact', kn: 'ಪರೀಕ್ಷೆ & ಪ್ರಭಾವ', hi: 'परीक्षण व प्रभाव' },
    full: { en: 'Phase 5 Redesigns', kn: 'ಹಂತ 5 ಸುಧಾರಣೆಗಳು', hi: 'चरण 5 सुधार' },
  },
  team: {
    step: 'Team',
    short: { en: 'Credits', kn: 'ತಂಡ', hi: 'टीम' },
    full: { en: 'Team & Mentorship', kn: 'ತಂಡ ಮತ್ತು ಮಾರ್ಗದರ್ಶನ', hi: 'टीम व मार्गदर्शन' },
  },
};

const DONUT_COLORS = ['#0E2A47', '#0D9488', '#C5D3CE'];

const AFFINITY_FLOW_TAGS: {
  id: string;
  from: LocalizedText;
  to: LocalizedText;
  accent: string;
}[] = [
  {
    id: 'clarity',
    from: { en: 'Documents', kn: 'ದಾಖಲೆಗಳು', hi: 'दस्तावेज़' },
    to: { en: 'Checklist', kn: 'ಪಟ್ಟಿ', hi: 'चेकलिस्ट' },
    accent: 'bg-[#E6F4F0] text-[#1E6B5C] border-[#B7DDD3]',
  },
  {
    id: 'one-visit',
    from: { en: 'Eligibility', kn: 'ಅರ್ಹತೆ', hi: 'पात्रता' },
    to: { en: 'Pre-check', kn: 'ಪೂರ್ವ-ಪರಿಶೀಲನೆ', hi: 'पूर्व-जाँच' },
    accent: 'bg-[#EEF2F6] text-[#0E2A47] border-[#CBD5E1]',
  },
  {
    id: 'inclusive',
    from: { en: 'Procedure', kn: 'ಪ್ರಕ್ರಿಯೆ', hi: 'प्रक्रिया' },
    to: { en: 'Step guide', kn: 'ಹಂತದ ಮಾರ್ಗದರ್ಶಿ', hi: 'चरण गाइड' },
    accent: 'bg-[#FEF3E2] text-[#B45309] border-[#F2D199]',
  },
  {
    id: 'trust-safety',
    from: { en: 'Language', kn: 'ಭಾಷೆ', hi: 'भाषा' },
    to: { en: 'Local language', kn: 'ಸ್ಥಳೀಯ ಭಾಷೆ', hi: 'स्थानीय भाषा' },
    accent: 'bg-[#E5F5EE] text-[#0F7A52] border-[#BCE3D2]',
  },
];

const PROTOTYPE_ROUTE_MAP: Record<number, { route: AppRoute; label: LocalizedText }> = {
  1: { route: 'home', label: { en: 'Home arrival', kn: 'ಮುಖಪುಟ', hi: 'होम पेज' } },
  2: { route: 'home', label: { en: 'Guest-first entry', kn: 'ಅತಿಥಿ ಪ್ರವೇಶ', hi: 'गेस्ट प्रवेश' } },
  3: { route: 'home', label: { en: 'Home Dashboard', kn: 'ಮುಖಪುಟ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', hi: 'होम डैशबोर्ड' } },
  4: { route: 'voice', label: { en: 'Sahaya Voice', kn: 'ಸಹಾಯ ಧ್ವನಿ', hi: 'सहाय वॉइस' } },
  5: { route: 'schemes', label: { en: 'Scheme Matcher', kn: 'ಯೋಜನೆ ಹೊಂದಾಣಿಕೆ', hi: 'योजना मैचर' } },
  6: { route: 'scan', label: { en: 'DocScan AI', kn: 'ಡಾಕ್‌ಸ್ಕ್ಯಾನ್', hi: 'डॉकस्कैन' } },
  7: { route: 'office-ready', label: { en: 'Office-Ready', kn: 'ಕಚೇರಿ ಸಿದ್ಧ', hi: 'ऑफिस-रेडी' } },
  8: { route: 'form-helper', label: { en: 'Form Helper', kn: 'ಫಾರ್ಮ್ ಸಹಾಯಕ', hi: 'फ़ॉर्म सहायक' } },
  9: { route: 'copilot', label: { en: 'Co-Pilot', kn: 'ಸಹ-ಸಹಾಯಕ', hi: 'को-पायलट' } },
};

const SERVICE_BAR_ROUTE_MAP: Record<string, string> = {
  'Aadhaar Card': 'aadhaar',
  'PAN Card': 'pan',
  'Income Certificate': 'income-cert',
  'Ration Card': 'ration-card',
  Passport: 'passport',
  'Caste Certificate': 'caste-cert',
  'Driving License': 'driving-license',
  'Voter ID': 'voter-id',
  Scholarship: 'scholarship',
};

const NEGATIVE_ROUTE_LABELS: Record<string, LocalizedText> = {
  home: { en: 'Test on Home', kn: 'ಮುಖಪುಟದಲ್ಲಿ ಪರೀಕ್ಷಿಸಿ', hi: 'होम पर जाँचें' },
  services: { en: 'See Trust Card', kn: 'ವಿಶ್ವಾಸ ಕಾರ್ಡ್ ನೋಡಿ', hi: 'ट्रस्ट कार्ड देखें' },
  scan: { en: 'Open DocScan', kn: 'ಡಾಕ್‌ಸ್ಕ್ಯಾನ್ ತೆರೆಯಿರಿ', hi: 'डॉकस्कैन खोलें' },
  'office-ready': { en: 'Open Office-Ready', kn: 'ಕಚೇರಿ ಸಿದ್ಧ ತೆರೆಯಿರಿ', hi: 'ऑफिस-रेडी खोलें' },
};

function DifficultyDonut({ lang }: { lang: Language }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const slices = useMemo(() => {
    const data = SURVEY_STATS.facedDifficulty;
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return data.map((item, idx) => {
      const length = (item.percent / 100) * circumference;
      const slice = {
        ...item,
        color: DONUT_COLORS[idx] ?? '#64748B',
        dashArray: `${length} ${circumference}`,
        dashOffset: -offset,
        localizedLabel:
          item.label === 'Yes'
            ? { en: 'Yes, faced difficulty', kn: 'ಹೌದು, ತೊಂದರೆಯಾಯಿತು', hi: 'हाँ, कठिनाई हुई' }
            : item.label === 'Sometimes'
              ? { en: 'Sometimes', kn: 'ಕೆಲವೊಮ್ಮೆ', hi: 'कभी-कभी' }
              : { en: 'No difficulty', kn: 'ತೊಂದರೆ ಇಲ್ಲ', hi: 'कोई कठिनाई नहीं' },
      };
      offset += length;
      return slice;
    });
  }, []);

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-44 w-44 shrink-0">
        <svg
          viewBox="0 0 180 180"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label="Difficulty faced by survey respondents: 66.9% Yes, 24.1% Sometimes, 9.0% No"
        >
          <circle
            cx="90"
            cy="90"
            r="64"
            fill="none"
            stroke="#EEF4F2"
            strokeWidth="22"
          />
          {slices.map((slice, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <circle
                key={slice.label}
                cx="90"
                cy="90"
                r="64"
                fill="none"
                stroke={slice.color}
                strokeWidth={isHovered ? 27 : 22}
                strokeDasharray={slice.dashArray}
                strokeDashoffset={slice.dashOffset}
                strokeLinecap="butt"
                className="cursor-pointer transition-all duration-200 ease-out"
                style={{ opacity: hoveredIdx === null || isHovered ? 1 : 0.45 }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                tabIndex={0}
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <span className="text-3xl font-extrabold text-[#0E2033] tabular-nums-civic leading-none">
            {activeSlice ? `${activeSlice.percent}%` : '91%'}
          </span>
          <span className="mt-1 text-[11px] font-semibold text-[#43566A] leading-tight">
            {activeSlice
              ? activeSlice.label
              : lang === 'kn'
                ? 'ತೊಂದರೆ ಅನುಭವ'
                : lang === 'hi'
                  ? 'कठिनाई हुई'
                  : 'Yes + Sometimes'}
          </span>
          {activeSlice && (
            <span className="mt-0.5 text-[10px] text-[#64748B] tabular-nums-civic">
              n = {activeSlice.count}
            </span>
          )}
        </div>
      </div>

      <div className="w-full space-y-2.5">
        {slices.map((slice, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <button
              key={slice.label}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              className={[
                'w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                isHovered
                  ? 'bg-[#EEF4F2] border-[#9FB6AE] shadow-xs'
                  : 'bg-white border-[#E2E8E5] hover:bg-[#F6F8F7]',
              ].join(' ')}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: slice.color }}
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold text-[#0E2033] truncate">
                  {t(slice.localizedLabel, lang)}
                </span>
              </span>
              <span className="flex items-baseline gap-1.5 shrink-0 tabular-nums-civic">
                <span className="text-sm font-bold text-[#0E2A47]">
                  {slice.percent}%
                </span>
                <span className="text-xs text-[#64748B]">({slice.count})</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const InsightsHub: React.FC = () => {
  const { lang, applyPersona, navigate, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<InsightsTab>('usability');
  const [selectedBranchIdx, setSelectedBranchIdx] = useState<number>(0);

  const maxServiceCount = Math.max(
    ...SURVEY_STATS.hardestServices.map((s) => s.count),
    1
  );

  const empathyQuadrants = useMemo(
    () => [
      {
        key: 'says',
        title: { en: 'SAYS', kn: 'ಹೇಳುವುದು (SAYS)', hi: 'कहते हैं (SAYS)' },
        icon: MessageSquareQuote,
        items: EMPATHY_MAP.says,
        tint: 'bg-[#E6F4F0]/65 border-[#B7DDD3]',
        badgeColor: 'text-[#1E6B5C] bg-white border-[#B7DDD3]',
      },
      {
        key: 'thinks',
        title: { en: 'THINKS', kn: 'ಯೋಚಿಸುವುದು (THINKS)', hi: 'सोचते हैं (THINKS)' },
        icon: Brain,
        items: EMPATHY_MAP.thinks,
        tint: 'bg-[#EEF2F6]/70 border-[#CBD5E1]',
        badgeColor: 'text-[#0E2A47] bg-white border-[#CBD5E1]',
      },
      {
        key: 'does',
        title: { en: 'DOES', kn: 'ಮಾಡುವುದು (DOES)', hi: 'करते हैं (DOES)' },
        icon: Hand,
        items: EMPATHY_MAP.does,
        tint: 'bg-[#FEF3E2]/60 border-[#F2D199]',
        badgeColor: 'text-[#B45309] bg-white border-[#F2D199]',
      },
      {
        key: 'feels',
        title: { en: 'FEELS', kn: 'ಅನಿಸುವುದು (FEELS)', hi: 'महसूस करते हैं (FEELS)' },
        icon: Smile,
        items: EMPATHY_MAP.feels,
        tint: 'bg-[#FDECEC]/60 border-[#F3BFBF]',
        badgeColor: 'text-[#B91C1C] bg-white border-[#F3BFBF]',
      },
    ],
    []
  );

  const handleJump = (route: AppRoute, label?: string) => {
    navigate(route);
    if (label) {
      showToast(
        lang === 'kn'
          ? `${label} ತೆರೆಯಲಾಗಿದೆ`
          : lang === 'hi'
            ? `${label} खोला गया`
            : `Opened ${label}`,
        'info'
      );
    }
  };

  const selectedBranch = FISHBONE_BRANCHES[selectedBranchIdx] ?? FISHBONE_BRANCHES[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header & Project Origin */}
      <section className="civic-card overflow-hidden border-[#D3E0DC] bg-white">
        <div className="bg-gradient-to-br from-[#0E2A47] via-[#123557] to-[#1E6B5C] px-5 py-6 sm:px-8 sm:py-8 text-white">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-xs font-semibold text-teal-100 backdrop-blur-xs">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              BMSCE Bengaluru · Autonomous under VTU
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488]/30 border border-teal-200/30 px-3 py-1 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Design Thinking Lab Showcase
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold tracking-tight text-white">
            CivicStep — Design Thinking Journey
          </h1>
          <p className="mt-2 max-w-3xl text-sm sm:text-base text-slate-200 leading-relaxed">
            {t(UI_COPY.insights.subtitle, lang)}
          </p>

          {/* 5-phase flow strip */}
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
            {(
              [
                ['empathy', 'Empathy'],
                ['define', 'Define'],
                ['prototype', 'Ideate'],
                ['prototype', 'Prototype'],
                ['usability', 'Test'],
              ] as [InsightsTab, string][]
            ).map(([tab, label], idx, arr) => (
              <React.Fragment key={`${label}-${idx}`}>
                <button
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={[
                    'rounded-full px-3 py-1.5 border transition-colors cursor-pointer',
                    activeTab === tab
                      ? 'bg-white text-[#0E2A47] border-white shadow-xs'
                      : 'bg-white/10 text-white border-white/20 hover:bg-white/20',
                  ].join(' ')}
                >
                  {label}
                </button>
                {idx < arr.length - 1 && (
                  <ArrowRight
                    className="h-3.5 w-3.5 text-teal-200 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Interactive section tabs */}
        <div
          className="flex overflow-x-auto border-t border-[#E2E8E5] bg-[#F8FAF9] px-3 sm:px-6"
          role="tablist"
          aria-label="Design Thinking phases"
        >
          {(
            ['empathy', 'define', 'prototype', 'usability', 'team'] as InsightsTab[]
          ).map((tab) => {
            const isActive = activeTab === tab;
            const meta = PHASE_LABELS[tab];
            return (
              <button
                key={tab}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab)}
                className={[
                  'relative shrink-0 px-3.5 sm:px-4 py-3.5 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2',
                  isActive
                    ? 'text-[#0E2A47]'
                    : 'text-[#64748B] hover:text-[#0E2033]',
                ].join(' ')}
              >
                <span
                  className={[
                    'inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums-civic',
                    isActive
                      ? tab === 'usability'
                        ? 'bg-[#0F7A52] text-white'
                        : 'bg-[#0E2A47] text-white'
                      : 'bg-[#E2E8E5] text-[#43566A]',
                  ].join(' ')}
                >
                  {meta.step}
                </span>
                <span>{t(meta.short, lang)}</span>
                {tab === 'usability' && !isActive && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0F7A52]" aria-hidden="true" />
                )}
                {isActive && (
                  <motion.span
                    layoutId="insights-active-tab-line"
                    className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#1E6B5C]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      <AnimatePresence mode="wait">
        {/* PHASE 1 — EMPATHY */}
        {activeTab === 'empathy' && (
          <motion.div
            key="tab-empathy"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            {/* KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card padding="md" className="border-l-4 border-l-[#0E2A47]">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  {lang === 'kn' ? 'ಸಮೀಕ್ಷಾ ಪ್ರತಿಕ್ರಿಯೆಗಳು' : lang === 'hi' ? 'सर्वे प्रतिक्रियाएँ' : 'Survey Responses'}
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#0E2A47] tabular-nums-civic">
                    {SURVEY_STATS.totalResponses}
                  </span>
                  <span className="text-xs font-medium text-[#43566A]">
                    Bengaluru citizens
                  </span>
                </div>
              </Card>

              <Card padding="md" tint="teal" className="border-l-4 border-l-[#1E6B5C]">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1E6B5C]">
                  {lang === 'kn' ? 'ತೊಂದರೆ ಅನುಭವಿಸಿದವರು' : lang === 'hi' ? 'कठिनाई का सामना करने वाले' : 'Faced Difficulty'}
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#0E2A47] tabular-nums-civic">
                    91%
                  </span>
                  <span className="text-xs font-semibold text-[#1E6B5C] tabular-nums-civic">
                    66.9% Yes + 24.1% Sometimes
                  </span>
                </div>
              </Card>

              <Card padding="md" className="border-l-4 border-l-[#0F7A52]">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  {lang === 'kn' ? 'ಹಿಂದೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿದವರು' : lang === 'hi' ? 'पहले आवेदन किया था' : 'Applied Before'}
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#0F7A52] tabular-nums-civic">
                    85.7%
                  </span>
                  <span className="text-xs font-medium text-[#43566A] tabular-nums-civic">
                    114 Yes · 19 No
                  </span>
                </div>
              </Card>
            </div>
            <p className="-mt-3 px-1 text-[11px] text-[#64748B]">
              * {t(SURVEY_STATS.roundingNote, lang)}
            </p>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card padding="lg" className="lg:col-span-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <BarChart3 className="h-4 w-4 text-[#1E6B5C]" aria-hidden="true" />
                    <h2 className="text-base sm:text-lg font-bold text-[#0E2033]">
                      {lang === 'kn'
                        ? 'ಸರ್ಕಾರಿ ಸೇವೆಗಳಲ್ಲಿ ತೊಂದರೆ'
                        : lang === 'hi'
                          ? 'सरकारी सेवाओं में कठिनाई'
                          : 'Did Citizens Face Difficulty?'}
                    </h2>
                  </div>
                  <p className="text-xs text-[#64748B] mb-5">
                    {lang === 'kn'
                      ? 'ವಿವರ ನೋಡಲು ಚಾರ್ಟ್ ಅಥವಾ ಪಟ್ಟಿಯ ಮೇಲೆ ಹೋವರ್ ಮಾಡಿ.'
                      : lang === 'hi'
                        ? 'विवरण देखने के लिए चार्ट या सूची पर होवर करें।'
                        : 'Hover or focus any slice or legend item to inspect counts.'}
                  </p>
                </div>
                <DifficultyDonut lang={lang} />
              </Card>

              <Card padding="lg" className="lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-[#0E2033]">
                      {lang === 'kn'
                        ? 'ಅತ್ಯಂತ ಕಷ್ಟಕರ 10 ಸೇವೆಗಳು'
                        : lang === 'hi'
                          ? 'सबसे कठिन 10 सरकारी सेवाएँ'
                          : '10 Hardest Services Reported'}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {lang === 'kn'
                        ? 'ಸಮೀಕ್ಷೆಯ ಉಲ್ಲೇಖಗಳ ಸಂಖ್ಯೆ — ಮಾರ್ಗದರ್ಶಿ ತೆರೆಯಲು ಸೇವೆಯ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.'
                        : lang === 'hi'
                          ? 'सर्वे उल्लेख संख्या — गाइड खोलने के लिए सेवा पर क्लिक करें।'
                          : 'Survey mentions count. Click a service to open its live CivicStep guide.'}
                    </p>
                  </div>
                  <Badge variant="teal" size="sm">
                    Top: Aadhaar (46)
                  </Badge>
                </div>

                <div className="space-y-2.5">
                  {SURVEY_STATS.hardestServices.map((item, idx) => {
                    const widthPct = Math.max((item.count / maxServiceCount) * 100, 3);
                    const linkedId = SERVICE_BAR_ROUTE_MAP[item.service];
                    const barColor =
                      idx === 0
                        ? '#0E2A47'
                        : idx < 4
                          ? '#1E6B5C'
                          : idx < 8
                            ? '#0D9488'
                            : '#94A3B8';

                    return (
                      <div key={item.service} className="group flex items-center gap-3">
                        {linkedId ? (
                          <button
                            type="button"
                            onClick={() => navigate('service-detail', linkedId)}
                            className="w-32 sm:w-36 shrink-0 text-left text-xs sm:text-sm font-medium text-[#0E2033] hover:text-[#1E6B5C] hover:underline truncate cursor-pointer"
                            title={`Open ${item.service} guide`}
                          >
                            {item.service}
                          </button>
                        ) : (
                          <span className="w-32 sm:w-36 shrink-0 text-xs sm:text-sm font-medium text-[#64748B] truncate">
                            {item.service}
                          </span>
                        )}

                        <div className="flex-1 h-6 rounded-full bg-[#EEF4F2] overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${widthPct}%` }}
                            transition={{
                              duration: 0.55,
                              delay: idx * 0.04,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="h-full rounded-full transition-opacity group-hover:opacity-90"
                            style={{ backgroundColor: barColor }}
                          />
                        </div>

                        <span className="w-7 text-right text-xs sm:text-sm font-bold text-[#0E2A47] tabular-nums-civic shrink-0">
                          {item.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>

            {/* Top 7 Public Problems */}
            <Card padding="lg">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#0E2033]">
                    {lang === 'kn'
                      ? 'ಜನರ ಪ್ರಮುಖ 7 ಸಮಸ್ಯೆಗಳು'
                      : lang === 'hi'
                        ? 'जनता की शीर्ष 7 समस्याएँ'
                        : 'Top 7 Public Problems Identified'}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {lang === 'kn'
                      ? `${SURVEY_STATS.problemSampleSize} ವಿವರವಾದ ಪ್ರತಿಕ್ರಿಯೆಗಳಿಂದ ಸಂಗ್ರಹಿಸಲಾಗಿದೆ`
                      : lang === 'hi'
                        ? `${SURVEY_STATS.problemSampleSize} विस्तृत प्रतिक्रियाओं से संकलित`
                        : `Distilled from ${SURVEY_STATS.problemSampleSize} open-ended citizen responses`}
                  </p>
                </div>
                <Badge variant="neutral" size="sm">
                  n = {SURVEY_STATS.problemSampleSize}
                </Badge>
              </div>

              <ol className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {SURVEY_STATS.top7Problems.map((prob) => (
                  <li
                    key={prob.rank}
                    className="flex items-start gap-3 rounded-xl border border-[#E2E8E5] bg-[#F8FAF9] p-3.5"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0E2A47] text-xs font-bold text-white tabular-nums-civic">
                      {prob.rank}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#0E2033] leading-snug">
                        {t(prob.label, lang)}
                      </p>
                      <span className="mt-1 inline-block text-[11px] font-semibold text-[#1E6B5C] tabular-nums-civic">
                        {prob.count}{' '}
                        {prob.count === 1 ? 'mention' : 'mentions'}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>

            {/* Interactive Empathy Map */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Heart className="h-4.5 w-4.5 text-[#1E6B5C]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0E2033]">
                  {lang === 'kn'
                    ? 'ಸಹಾನುಭೂತಿ ನಕ್ಷೆ (Empathy Map)'
                    : lang === 'hi'
                      ? 'एम्पैथी मैप (Empathy Map)'
                      : 'Empathy Map — Understanding Citizen Reality'}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {empathyQuadrants.map((quad) => {
                  const Icon = quad.icon;
                  return (
                    <div
                      key={quad.key}
                      className={`rounded-2xl border p-4 sm:p-5 ${quad.tint}`}
                    >
                      <div className="mb-3 flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold tracking-wide ${quad.badgeColor}`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          {t(quad.title, lang)}
                        </span>
                      </div>
                      <ul className="space-y-2.5">
                        {quad.items.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 text-sm text-[#0E2033] leading-relaxed"
                          >
                            <span
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0E2A47]/50"
                              aria-hidden="true"
                            />
                            <span>{t(item, lang)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 3 Personas */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#0E2033]">
                    {lang === 'kn'
                      ? '3 ನೈಜ ಬಳಕೆದಾರ ಮಾದರಿಗಳು (Personas)'
                      : lang === 'hi'
                        ? '3 मुख्य नागरिक पर्सोना'
                        : '3 Research Personas — Try Their Journey'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#43566A]">
                    {lang === 'kn'
                      ? 'ಭಾಷೆ, ಸರಳ ಮೋಡ್ ಮತ್ತು ದಾಖಲೆ ಪಟ್ಟಿಯನ್ನು ತಕ್ಷಣ ಬದಲಾಯಿಸಲು ಕೆಳಗಿನ ಬಟನ್ ಒತ್ತಿ.'
                      : lang === 'hi'
                        ? 'भाषा, सरल मोड और दस्तावेज़ सूची तुरंत देखने के लिए नीचे बटन दबाएँ।'
                        : 'Switch instantly into any persona’s language, Simple Mode, and pre-checked documents.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {PERSONAS.map((persona) => (
                  <Card
                    key={persona.id}
                    padding="lg"
                    className="flex flex-col justify-between gap-4 border-t-4"
                    style={{ borderTopColor: persona.accentColor }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-base font-extrabold text-white shadow-xs"
                          style={{ backgroundColor: persona.accentColor }}
                        >
                          {persona.initials}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-[#0E2033] truncate">
                            {persona.name}, {persona.age}
                          </h3>
                          <p className="text-xs font-medium text-[#43566A] truncate">
                            {t(persona.role, lang)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="neutral" size="sm">
                          {persona.preferredLang.toUpperCase()}
                        </Badge>
                        {persona.simpleMode && (
                          <Badge variant="teal" size="sm">
                            Simple Mode
                          </Badge>
                        )}
                      </div>

                      <blockquote className="rounded-xl bg-[#F6F8F7] border border-[#E2E8E5] px-3.5 py-2.5 text-xs sm:text-sm italic text-[#0E2033] leading-relaxed">
                        “{t(persona.quote, lang)}”
                      </blockquote>

                      <div className="space-y-2 text-xs text-[#43566A] leading-relaxed">
                        <p>
                          <strong className="text-[#0E2033]">Challenge:</strong>{' '}
                          {t(persona.challenge, lang)}
                        </p>
                        <p>
                          <strong className="text-[#0E2033]">Need:</strong>{' '}
                          {t(persona.need, lang)}
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      leftIcon={<UserCheck className="h-4 w-4" />}
                      onClick={() => applyPersona(persona.id)}
                    >
                      Try CivicStep as {persona.name.split(' ')[0]}
                    </Button>
                  </Card>
                ))}
              </div>
            </section>
          </motion.div>
        )}

        {/* PHASE 2 — DEFINE */}
        {activeTab === 'define' && (
          <motion.div
            key="tab-define"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            {/* POV Statements */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Target className="h-4.5 w-4.5 text-[#0E2A47]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0E2033]">
                  4 Point-of-View (POV) Statements
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {POV_STATEMENTS.map((pov, idx) => (
                  <Card key={pov.id} padding="md" className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="navy" size="sm">
                        POV {idx + 1}
                      </Badge>
                      <span className="text-xs font-semibold text-[#1E6B5C]">
                        {pov.user}
                      </span>
                    </div>
                    <p className="text-sm text-[#0E2033] leading-relaxed">
                      {t(pov.statement, lang)}
                    </p>
                  </Card>
                ))}
              </div>
            </section>

            {/* HMW Questions */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4.5 w-4.5 text-[#B45309]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0E2033]">
                  5 “How Might We” (HMW) Questions
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {HMW_QUESTIONS.map((q, idx) => (
                  <Card
                    key={idx}
                    padding="md"
                    tint="teal"
                    className="flex flex-col gap-2"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E6B5C]">
                      HMW #{idx + 1}
                    </span>
                    <p className="text-sm font-medium text-[#0E2033] leading-relaxed">
                      {t(q, lang)}
                    </p>
                  </Card>
                ))}
              </div>
            </section>

            {/* Interactive Fishbone (Cause-and-Effect) Explorer */}
            <Card padding="lg" className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4.5 w-4.5 text-[#1E6B5C]" aria-hidden="true" />
                    <h2 className="text-lg font-bold text-[#0E2033]">
                      Interactive Fishbone (Cause & Effect) Explorer
                    </h2>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-[#43566A]">
                    Select any of the 6 root-cause categories to reveal why citizens face{' '}
                    <strong className="text-[#0E2A47]">Confusion & Repeat Visits</strong>.
                  </p>
                </div>
                <Badge variant="amber" size="sm">
                  <MousePointerClick className="h-3 w-3" aria-hidden="true" />
                  6 Categories × 3 Causes
                </Badge>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                {/* 6 clickable categories */}
                <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                  {FISHBONE_BRANCHES.map((branch, idx) => {
                    const isSelected = idx === selectedBranchIdx;
                    return (
                      <button
                        key={branch.category}
                        type="button"
                        onClick={() => setSelectedBranchIdx(idx)}
                        className={[
                          'rounded-xl border px-3.5 py-3 text-left transition-all cursor-pointer flex items-center justify-between gap-2',
                          isSelected
                            ? 'bg-[#0E2A47] text-white border-[#0E2A47] shadow-sm'
                            : 'bg-[#F6F8F7] text-[#0E2033] border-[#D7E2DE] hover:bg-[#EEF4F2] hover:border-[#9FB6AE]',
                        ].join(' ')}
                      >
                        <span className="text-sm font-semibold truncate">
                          {t(branch.localized, lang)}
                        </span>
                        <ArrowRight
                          className={[
                            'h-3.5 w-3.5 shrink-0 transition-transform',
                            isSelected ? 'text-[#5EEAD4] translate-x-0.5' : 'text-[#64748B]',
                          ].join(' ')}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Spine connector + Selected causes panel */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selectedBranch.category}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.18 }}
                      className="rounded-2xl border-2 border-[#1E6B5C]/30 bg-[#E6F4F0]/55 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#1E6B5C]">
                          Root Causes · {selectedBranch.category}
                        </span>
                        <Badge variant="teal" size="sm">
                          3 findings
                        </Badge>
                      </div>
                      <ul className="space-y-2.5">
                        {selectedBranch.causes.map((cause, cIdx) => (
                          <li
                            key={cIdx}
                            className="flex items-start gap-2.5 rounded-xl bg-white border border-[#D3E5DF] px-3.5 py-2.5 text-sm text-[#0E2033]"
                          >
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E6F4F0] text-[11px] font-bold text-[#1E6B5C]">
                              {cIdx + 1}
                            </span>
                            <span className="leading-snug">{t(cause, lang)}</span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  </AnimatePresence>

                  {/* Visual arrow to Fishbone head / effect */}
                  <div className="flex items-center gap-3">
                    <div className="hidden sm:block flex-1 h-0.5 bg-gradient-to-r from-[#1E6B5C]/30 to-[#B91C1C]/70" />
                    <div className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl border-2 border-[#F3BFBF] bg-[#FDECEC] px-5 py-3 text-sm font-extrabold text-[#B91C1C]">
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Effect: Confusion & Repeat Visits</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Affinity Diagram Flow */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4.5 w-4.5 text-[#0E2A47]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0E2033]">
                  Affinity Diagram Flow — From Problems to Solutions
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {AFFINITY_PILLARS.map((pillar) => {
                  const flowTag = AFFINITY_FLOW_TAGS.find((f) => f.id === pillar.id);
                  return (
                    <Card key={pillar.id} padding="md" className="space-y-3">
                      {flowTag && (
                        <div
                          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold ${flowTag.accent}`}
                        >
                          <span>{t(flowTag.from, lang)}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t(flowTag.to, lang)}</span>
                        </div>
                      )}
                      <div>
                        <h3 className="text-base font-bold text-[#0E2033]">
                          {t(pillar.pillar, lang)}
                        </h3>
                        <p className="text-xs text-[#43566A] mt-0.5">
                          {t(pillar.theme, lang)}
                        </p>
                      </div>
                      <ul className="space-y-1.5 pt-1">
                        {pillar.solutions.map((sol, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs sm:text-sm text-[#0E2033]"
                          >
                            <CheckCircle2
                              className="h-4 w-4 text-[#0F7A52] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span className="leading-snug">{t(sol, lang)}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  );
                })}
              </div>
            </section>
          </motion.div>
        )}

        {/* PHASE 3 & 4 — IDEATE & PROTOTYPE */}
        {activeTab === 'prototype' && (
          <motion.div
            key="tab-prototype"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            <Card padding="lg" tint="teal" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Compass className="h-4.5 w-4.5 text-[#1E6B5C]" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[#0E2033]">
                    Original 9 Prototype Screens → Live Web App
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-[#43566A] max-w-2xl">
                  Every screen from the BMSCE Figma/PDF prototype was re-evaluated after usability testing and rebuilt as an interactive route inside this web app.
                </p>
              </div>
              <Badge variant="emerald" size="md">
                9 / 9 Screens Live
              </Badge>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ORIGINAL_PROTOTYPE_SCREENS.map((screen) => {
                const mapping = PROTOTYPE_ROUTE_MAP[screen.number] ?? {
                  route: 'home' as AppRoute,
                  label: { en: 'Open', kn: 'ತೆರೆಯಿರಿ', hi: 'खोलें' },
                };
                return (
                  <Card
                    key={screen.number}
                    padding="md"
                    interactive
                    className="flex flex-col justify-between gap-4"
                    onClick={() => handleJump(mapping.route, t(mapping.label, lang))}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0E2A47] text-xs font-extrabold text-white tabular-nums-civic">
                          0{screen.number}
                        </span>
                        <Badge variant="neutral" size="sm">
                          Screen #{screen.number}
                        </Badge>
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#0E2033]">
                          {screen.name}
                        </h3>
                        <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                          {t(screen.summary, lang)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#E6F4F0]/60 border border-[#B7DDD3] px-3 py-2 text-xs text-[#0E2033]">
                        <span className="font-semibold text-[#1E6B5C]">
                          Web App:
                        </span>{' '}
                        {t(screen.webMapping, lang)}
                      </div>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleJump(mapping.route, t(mapping.label, lang));
                      }}
                    >
                      Open live screen
                    </Button>
                  </Card>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* PHASE 5 — USABILITY TESTING & REDESIGN IMPACT (HERO SECTION) */}
        {activeTab === 'usability' && (
          <motion.div
            key="tab-usability"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            {/* Hero banner */}
            <Card padding="lg" tint="navy" className="relative overflow-hidden">
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="emerald" size="sm">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      5 Strengths Kept
                    </Badge>
                    <Badge variant="teal" size="sm">
                      <Wrench className="h-3 w-3" aria-hidden="true" />
                      5 Issues Resolved
                    </Badge>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                    Phase 5 — Usability Testing & Redesign Impact
                  </h2>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    Instead of stopping at a static prototype, every negative usability finding became a concrete engineering improvement you can click and test live in this web app.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button
                    variant="soft-emerald"
                    size="sm"
                    onClick={() => setActiveTab('empathy')}
                  >
                    View 132-Response Survey
                  </Button>
                </div>
              </div>
            </Card>

            {/* Side-by-side Kept vs Resolved */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* 5 Positive Findings Kept */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E5F5EE] text-[#0F7A52]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-[#0E2033]">
                      {t(UI_COPY.insights.keptLabel, lang)}
                    </h3>
                  </div>
                  <Badge variant="emerald" size="sm">
                    Validated
                  </Badge>
                </div>

                {PHASE5_USABILITY.positiveKept.map((item) => (
                  <Card
                    key={item.id}
                    padding="md"
                    tint="emerald"
                    className="space-y-2 border-l-4 border-l-[#0F7A52]"
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="h-4.5 w-4.5 text-[#0F7A52] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <h4 className="text-sm sm:text-base font-bold text-[#0E2033] leading-snug">
                        {t(item.title, lang)}
                      </h4>
                    </div>
                    <p className="pl-7 text-xs sm:text-sm text-[#43566A] leading-relaxed">
                      {t(item.finding, lang)}
                    </p>
                    <div className="ml-7 rounded-xl bg-white/85 border border-[#BCE3D2] px-3 py-2 text-xs text-[#0E2033] leading-relaxed">
                      <span className="font-bold text-[#0F7A52]">
                        Kept & enhanced:
                      </span>{' '}
                      {t(item.civicStepAction, lang)}
                    </div>
                  </Card>
                ))}
              </div>

              {/* 5 Negative Findings Resolved */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F4F0] text-[#1E6B5C]">
                      <Wrench className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-[#0E2033]">
                      {t(UI_COPY.insights.fixedLabel, lang)}
                    </h3>
                  </div>
                  <Badge variant="teal" size="sm">
                    Redesigned
                  </Badge>
                </div>

                {PHASE5_USABILITY.negativeFixed.map((item) => {
                  const route = (item.routeHint || 'home') as AppRoute;
                  const jumpLabel = NEGATIVE_ROUTE_LABELS[route] ?? {
                    en: 'Test live fix',
                    kn: 'ಪರೀಕ್ಷಿಸಿ',
                    hi: 'जाँचें',
                  };
                  return (
                    <Card
                      key={item.id}
                      padding="md"
                      className="space-y-2.5 border-l-4 border-l-[#1E6B5C]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h4 className="text-sm sm:text-base font-bold text-[#0E2033] leading-snug">
                          {t(item.title, lang)}
                        </h4>
                        <Badge variant="teal" size="sm">
                          Fixed
                        </Badge>
                      </div>

                      <div className="rounded-xl bg-[#FEF3E2]/70 border border-[#F2D199] px-3 py-2 text-xs text-[#0E2033] leading-relaxed">
                        <span className="font-bold text-[#B45309]">
                          Prototype issue:
                        </span>{' '}
                        {t(item.finding, lang)}
                      </div>

                      <div className="rounded-xl bg-[#E6F4F0]/70 border border-[#B7DDD3] px-3 py-2 text-xs text-[#0E2033] leading-relaxed">
                        <span className="font-bold text-[#1E6B5C]">
                          Web app fix:
                        </span>{' '}
                        {t(item.civicStepAction, lang)}
                      </div>

                      <div className="pt-0.5 flex justify-end">
                        <Button
                          variant="secondary"
                          size="sm"
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                          onClick={() => handleJump(route, t(jumpLabel, lang))}
                        >
                          {t(jumpLabel, lang)}
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* TEAM & MENTORSHIP CREDITS */}
        {activeTab === 'team' && (
          <motion.div
            key="tab-team"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            <Card padding="lg" tint="teal" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <Badge variant="navy" size="sm">
                    {RESEARCH_CREDITS.course}
                  </Badge>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0E2033]">
                    {RESEARCH_CREDITS.institution}
                  </h2>
                  <p className="text-sm text-[#43566A]">
                    {RESEARCH_CREDITS.affiliation} · Department of Computer Science & Engineering
                  </p>
                </div>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0E2A47] text-white shadow-sm">
                  <GraduationCap className="h-7 w-7" aria-hidden="true" />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-white border border-[#B7DDD3] p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F0] text-[#1E6B5C]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E6B5C]">
                    Faculty Mentor & Guide
                  </p>
                  <p className="text-base font-bold text-[#0E2033]">
                    {RESEARCH_CREDITS.guide}
                  </p>
                  <p className="text-xs text-[#43566A]">
                    Department of Mechanical Engineering · BMS College of Engineering
                  </p>
                </div>
              </div>
            </Card>

            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Users className="h-4.5 w-4.5 text-[#0E2A47]" aria-hidden="true" />
                <h3 className="text-lg font-bold text-[#0E2033]">
                  Project Team (Dept. of CSE)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {RESEARCH_CREDITS.members.map((member) => {
                  const initials = member.name
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((n) => n[0]?.toUpperCase())
                    .join('');

                  return (
                    <Card key={member.usn} padding="md" className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0E2A47] text-sm font-extrabold text-white">
                        {initials}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h4 className="text-sm font-bold text-[#0E2033] leading-snug">
                          {member.name}
                        </h4>
                        <p className="inline-block rounded-md bg-[#EEF4F2] px-2 py-0.5 text-[11px] font-mono font-semibold text-[#1E6B5C] tabular-nums-civic">
                          {member.usn}
                        </p>
                        <p className="text-xs text-[#43566A] leading-snug">
                          {member.role}
                        </p>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>

            <Card padding="md" className="flex items-start gap-3 bg-[#F8FAF9]">
              <BookOpen className="h-4.5 w-4.5 text-[#64748B] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-[#43566A] leading-relaxed">
                <strong className="text-[#0E2033]">Methodology note:</strong>{' '}
                CivicStep is an independent student Design Thinking project grounded in 132 citizen survey responses, 30 problem narratives, and 3 persona journeys from Bengaluru. Always verify final fees, deadlines, and document rules on official <span className="font-mono">.gov.in</span> portals.
              </p>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InsightsHub;
