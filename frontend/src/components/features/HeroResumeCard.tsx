import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, FileSearch, ShieldCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Button, ListenButton, ProgressSteps } from '@/components/ui';

export interface HeroResumeCardProps {
  onOpenChecklist: () => void;
}

export function HeroResumeCard({ onOpenChecklist }: HeroResumeCardProps) {
  const { activeJourney, t } = useApp();
  const navigate = useNavigate();

  const readyCount = activeJourney.checklist.filter((i) => i.verified).length;
  const totalCount = activeJourney.checklist.length;
  const missingItem = activeJourney.checklist.find((i) => !i.verified);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="civic-hero-surface relative overflow-hidden rounded-2xl p-6 sm:p-7 space-y-5 border border-white/10"
    >
      {/* Subtle dot texture + ambient depth glows */}
      <div
        aria-hidden="true"
        className="civic-dot-grid pointer-events-none absolute inset-0 opacity-45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-emerald-300/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 h-60 w-60 rounded-full bg-sky-300/12 blur-3xl"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/15 px-3 py-1 text-[11px] font-medium text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              Active Journey
            </span>
            <span className="text-xs text-white/75 tabular-nums">
              {t.home.lastVerified}: {activeJourney.lastVerified}
            </span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
            {activeJourney.title}
          </h2>
          <p className="text-xs text-white/80">{activeJourney.department}</p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="rounded-2xl bg-white/12 backdrop-blur-sm border border-white/20 px-4 py-2.5 text-right shadow-sm">
            <div className="text-xl font-bold leading-none text-white tabular-nums">
              {readyCount}/{totalCount}
            </div>
            <div className="mt-1 text-[11px] text-white/80">{t.home.docsReady}</div>
          </div>
          <ListenButton
            tone="inverted"
            text={`${activeJourney.title}. ${readyCount} of ${totalCount} documents ready. ${
              missingItem ? `Missing: ${missingItem.plainLabel}.` : 'All documents are ready.'
            }`}
          />
        </div>
      </div>

      {/* Missing doc alert */}
      {missingItem && (
        <div className="relative flex flex-wrap items-center gap-2 rounded-xl border border-amber-300/35 bg-amber-500/18 backdrop-blur-sm px-3.5 py-2.5 text-xs text-amber-50">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
          <span>
            <strong className="font-semibold">Pending document:</strong> {missingItem.plainLabel}
          </span>
        </div>
      )}

      {/* 5-step progress */}
      <div className="relative">
        <ProgressSteps
          currentStep={activeJourney.currentStep}
          totalSteps={activeJourney.totalSteps}
          inverted
          label={`Step ${activeJourney.currentStep} of ${activeJourney.totalSteps}`}
        />
      </div>

      {/* CTAs */}
      <div className="relative flex flex-wrap items-center gap-2.5 pt-0.5">
        <Button
          variant="teal"
          rightIcon={<ArrowRight className="h-4 w-4" />}
          onClick={onOpenChecklist}
          className="shadow-sm hover:shadow-md"
        >
          {t.home.resumeChecklist.replace(/\s*→\s*$/, '')}
        </Button>
        <Button
          variant="secondary"
          className="bg-white/12 text-white border-white/25 hover:bg-white/20 hover:border-white/40 backdrop-blur-sm"
          leftIcon={<FileSearch className="h-4 w-4" />}
          onClick={() => navigate('/docscan')}
        >
          {t.home.verifyInDocScan}
        </Button>
      </div>
    </motion.section>
  );
}
