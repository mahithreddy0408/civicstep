import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  Globe2,
  ListChecks,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { Badge, Button, Card, ListenButton, Modal } from '@/components/ui';
import { HeroResumeCard } from '@/components/features/HeroResumeCard';
import { ActionCardsGrid } from '@/components/features/ActionCardsGrid';

export function HomePage() {
  const { user } = useAuth();
  const { t, activeJourney, toggleChecklistItem, plainWords, localeInfo } = useApp();
  const [checklistOpen, setChecklistOpen] = useState(false);

  const firstName = user?.fullName?.split(/\s+/)[0] || '';
  const greetingText = firstName ? `${t.home.greeting}, ${firstName}` : t.home.greeting;
  const readyCount = activeJourney.checklist.filter((item) => item.verified).length;
  const totalCount = activeJourney.checklist.length;
  const pct = totalCount > 0 ? Math.round((readyCount / totalCount) * 100) : 0;

  const stats = [
    {
      label: 'Readiness score',
      value: `${pct}%`,
      sub: `${readyCount}/${totalCount} ${t.home.docsReady}`,
      icon: CheckCircle2,
      tone: 'text-[var(--brand-teal)] bg-[var(--brand-teal-soft)]',
    },
    {
      label: 'Active tracked',
      value: '3',
      sub: '1 needs quick action',
      icon: ListChecks,
      tone: 'text-[var(--brand-navy)] dark:text-[#93c5fd] bg-[var(--brand-navy-soft)]',
    },
    {
      label: 'Next deadline',
      value: 'Dec 28',
      sub: 'Scholarship renewal',
      icon: CalendarClock,
      tone: 'text-[var(--warning)] bg-[var(--warning-soft)]',
    },
    {
      label: 'Language active',
      value: localeInfo.shortLabel,
      sub: `${localeInfo.nativeName} · 11 total`,
      icon: Globe2,
      tone: 'text-[var(--info)] bg-[var(--info-soft)]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Personalized Greeting */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[var(--text)]">
            {greetingText}
          </h1>
          <p className="text-sm text-[var(--muted)]">{t.tagline}</p>
        </div>
        <ListenButton text={`${greetingText}. ${t.tagline}`} />
      </div>

      {/* Navy -> Teal Hero Active Journey Card */}
      <HeroResumeCard onOpenChecklist={() => setChecklistOpen(true)} />

      {/* Product Overview Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.05 + idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
            >
              <Card className="p-4 flex items-center gap-3 hover:border-[var(--border-strong)] transition">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[var(--muted)] truncate">
                    {stat.label}
                  </div>
                  <div className="font-display text-lg font-bold leading-tight text-[var(--text)] tabular-nums">
                    {stat.value}
                  </div>
                  <div className="text-[10px] text-[var(--muted-subtle)] truncate">{stat.sub}</div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* 3 Core Action Cards */}
      <ActionCardsGrid />

      {/* Compact Checklist Preview + Office-Ready Link */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[var(--text)]">
              Document readiness snapshot
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Tap any item to update your checklist status on this device.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={readyCount === totalCount ? 'success' : 'warning'}>
              {readyCount}/{totalCount} {t.home.docsReady}
            </Badge>
            <Link
              to="/office-ready"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] transition"
            >
              <ClipboardCheck className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
              Office-Ready Pack
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {activeJourney.checklist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleChecklistItem(item.id)}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-left hover:border-[var(--border-strong)] transition cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-xs font-medium min-w-0">
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    item.verified ? 'text-[var(--brand-teal)]' : 'text-[var(--muted-subtle)]'
                  }`}
                />
                <span className="truncate">{plainWords ? item.plainLabel : item.label}</span>
              </span>
              <Badge tone={item.verified ? 'teal' : 'warning'}>
                {item.verified ? t.status.ready : t.status.missing}
              </Badge>
            </button>
          ))}
        </div>
      </Card>

      {/* Checklist Resume Modal */}
      <Modal
        open={checklistOpen}
        onClose={() => setChecklistOpen(false)}
        title={activeJourney.title}
        description={`${readyCount}/${totalCount} ${t.home.docsReady} · ${t.home.lastVerified}: ${activeJourney.lastVerified}`}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setChecklistOpen(false)}>
              Close
            </Button>
            <Link to="/docscan" onClick={() => setChecklistOpen(false)}>
              <Button variant="teal" size="sm" leftIcon={<FileSearch className="h-3.5 w-3.5" />}>
                {t.home.verifyInDocScan}
              </Button>
            </Link>
          </>
        }
      >
        <div className="space-y-2">
          {activeJourney.checklist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleChecklistItem(item.id)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-3 text-left hover:border-[var(--border-strong)] transition cursor-pointer"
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
      </Modal>
    </div>
  );
}
