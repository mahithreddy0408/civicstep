import { useNavigate } from 'react-router-dom';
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
    <section className="civic-hero-surface relative overflow-hidden rounded-2xl p-6 sm:p-7 space-y-5">
      {/* Subtle accent glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-300/12 blur-3xl"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-white">
              <ShieldCheck className="h-3.5 w-3.5" />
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
          <div className="rounded-xl bg-white/12 border border-white/15 px-3.5 py-2 text-right">
            <div className="text-lg font-bold leading-none text-white tabular-nums">
              {readyCount}/{totalCount}
            </div>
            <div className="mt-1 text-[11px] text-white/75">{t.home.docsReady}</div>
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
        <div className="relative flex flex-wrap items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-100">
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
        >
          {t.home.resumeChecklist.replace(/\s*→\s*$/, '')}
        </Button>
        <Button
          variant="secondary"
          className="bg-white/12 text-white border-white/25 hover:bg-white/20 hover:border-white/40"
          leftIcon={<FileSearch className="h-4 w-4" />}
          onClick={() => navigate('/docscan')}
        >
          {t.home.verifyInDocScan}
        </Button>
      </div>
    </section>
  );
}
