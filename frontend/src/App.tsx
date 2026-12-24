import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileSearch, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  ListenButton,
  Modal,
  ProgressSteps,
  Select,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_LOCALES } from '@/data/locales';
import type { NavLabelKey } from '@/components/layout/navItems';

function Phase3Showcase() {
  const { t, locale, setLocale, activeJourney, toggleChecklistItem, plainWords } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const readyCount = activeJourney.checklist.filter((item) => item.verified).length;
  const totalCount = activeJourney.checklist.length;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
            {t.home.greeting}
          </h1>
          <p className="text-sm text-[var(--muted)]">{t.tagline}</p>
        </div>
        <ListenButton text={`${t.home.greeting}. ${t.tagline}`} />
      </div>

      {/* Hero Preview Card */}
      <section className="civic-hero-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
              <Sparkles className="h-3.5 w-3.5" />
              Phase 3 · Style 11 Shell &amp; UI Kit
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white">{activeJourney.title}</h2>
            <p className="text-xs text-white/80">
              {t.home.lastVerified}: {activeJourney.lastVerified} ·{' '}
              <span className="tabular-nums font-semibold">
                {readyCount}/{totalCount} {t.home.docsReady}
              </span>
            </p>
          </div>
          <ListenButton
            tone="inverted"
            text={`${activeJourney.title}. ${readyCount} of ${totalCount} documents ready.`}
          />
        </div>

        <ProgressSteps
          currentStep={activeJourney.currentStep}
          totalSteps={activeJourney.totalSteps}
          inverted
          label="Application progress"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="teal"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            onClick={() => setModalOpen(true)}
          >
            {t.home.resumeChecklist.replace(/\s*→\s*$/, '')}
          </Button>
          <Button
            variant="secondary"
            className="bg-white/12 text-white border-white/25 hover:bg-white/20 hover:border-white/40"
            leftIcon={<FileSearch className="h-4 w-4" />}
          >
            {t.home.verifyInDocScan}
          </Button>
        </div>
      </section>

      {/* UI Kit Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Buttons &amp; Badges</h3>
            <Badge tone="teal">10 components ready</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm">
              Primary
            </Button>
            <Button variant="teal" size="sm">
              Teal
            </Button>
            <Button variant="secondary" size="sm">
              Secondary
            </Button>
            <Button variant="ghost" size="sm">
              Ghost
            </Button>
            <Button variant="danger" size="sm">
              Danger
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="navy">Navy</Badge>
            <Badge tone="teal">{t.status.ready}</Badge>
            <Badge tone="warning">{t.status.needsReview}</Badge>
            <Badge tone="danger">{t.status.missing}</Badge>
            <Badge tone="info">Info</Badge>
            <Badge tone="neutral">Neutral</Badge>
          </div>
        </Card>

        <Card className="space-y-4">
          <h3 className="text-sm font-semibold">Form Controls</h3>
          <Input
            label="Quick search"
            placeholder="Search Income Certificate, Aadhaar, Ration Card..."
          />
          <Select
            label={t.languageLabel}
            value={locale}
            onChange={(e) => setLocale(e.target.value as typeof locale)}
            options={SUPPORTED_LOCALES.map((loc) => ({
              value: loc.code,
              label: `${loc.nativeName} — ${loc.englishName}`,
            }))}
          />
        </Card>
      </div>

      {/* Checklist + EmptyState Preview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Active Checklist</h3>
            <span className="text-xs font-medium text-[var(--brand-teal)] tabular-nums">
              {readyCount}/{totalCount}
            </span>
          </div>
          <div className="space-y-2">
            {activeJourney.checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleChecklistItem(item.id)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-left hover:border-[var(--border-strong)] transition cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-xs font-medium">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      item.verified ? 'text-[var(--brand-teal)]' : 'text-[var(--muted-subtle)]'
                    }`}
                  />
                  {plainWords ? item.plainLabel : item.label}
                </span>
                <Badge tone={item.verified ? 'teal' : 'warning'}>
                  {item.verified ? t.status.ready : t.status.missing}
                </Badge>
              </button>
            ))}
          </div>
        </Card>

        <EmptyState
          icon={<FileSearch className="h-5 w-5" />}
          title="Next up: Phase 4 & Phase 5"
          description="Auth screens (/login, /signup), flagship Home dashboard, and all 9 product pages slot right into this Style 11 AppShell."
          action={
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>
              Open Modal Preview
            </Button>
          }
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Checklist Quick Summary"
        description="Accessible dialog with Escape-to-close and smooth Framer Motion transitions."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button variant="teal" size="sm" onClick={() => setModalOpen(false)}>
              Looks good
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--muted)]">
          Currently <strong className="text-[var(--text)] tabular-nums">{readyCount}/{totalCount}</strong>{' '}
          documents are verified for <strong className="text-[var(--text)]">{activeJourney.title}</strong>.
        </p>
      </Modal>
    </div>
  );
}

function RoutePlaceholder({ labelKey }: { labelKey: NavLabelKey }) {
  const { t } = useApp();
  return (
    <EmptyState
      icon={<Sparkles className="h-5 w-5" />}
      title={t.nav[labelKey]}
      description="This module route is wired into the Style 11 AppShell and will be implemented in Phase 5."
    />
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Phase3Showcase />} />
        <Route path="/services" element={<RoutePlaceholder labelKey="services" />} />
        <Route path="/schemes" element={<RoutePlaceholder labelKey="schemes" />} />
        <Route path="/voice" element={<RoutePlaceholder labelKey="voice" />} />
        <Route path="/docscan" element={<RoutePlaceholder labelKey="docscan" />} />
        <Route path="/office-ready" element={<RoutePlaceholder labelKey="officeReady" />} />
        <Route path="/form-helper" element={<RoutePlaceholder labelKey="formHelper" />} />
        <Route path="/copilot" element={<RoutePlaceholder labelKey="copilot" />} />
        <Route path="/tracker" element={<RoutePlaceholder labelKey="tracker" />} />
        <Route path="/insights" element={<RoutePlaceholder labelKey="insights" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
