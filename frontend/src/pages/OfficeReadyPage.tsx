import { CheckCircle2, ClipboardCheck, Printer } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { Badge, Button, Card } from '@/components/ui';

export function OfficeReadyPage() {
  const { activeJourney, t, plainWords, toggleChecklistItem } = useApp();
  const { user } = useAuth();
  const readyCount = activeJourney.checklist.filter((i) => i.verified).length;
  const totalCount = activeJourney.checklist.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t.nav.officeReady}</h1>
          <p className="text-sm text-[var(--muted)]">
            Print or save a clean one-visit folder checklist before going to the government office.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<Printer className="h-4 w-4" />}
          onClick={() => window.print()}
        >
          Print pack
        </Button>
      </div>

      <Card className="space-y-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--brand-teal)] uppercase tracking-wider">
              <ClipboardCheck className="h-4 w-4" />
              CivicStep Office-Ready Pack
            </div>
            <h2 className="font-display text-xl font-bold text-[var(--text)]">
              {activeJourney.title}
            </h2>
            <p className="text-xs text-[var(--muted)]">
              {activeJourney.department} · Applicant: {user?.fullName || 'Citizen'}
            </p>
          </div>
          <Badge tone={readyCount === totalCount ? 'success' : 'warning'}>
            {readyCount}/{totalCount} {t.home.docsReady}
          </Badge>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
            Required documents (originals + 1 self-attested photocopy)
          </h3>
          {activeJourney.checklist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleChecklistItem(item.id)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-left transition hover:border-[var(--border-strong)] cursor-pointer"
            >
              <span className="flex items-center gap-3 text-xs font-medium">
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    item.verified ? 'text-[var(--brand-teal)]' : 'text-[var(--muted-subtle)]'
                  }`}
                />
                <span>{plainWords ? item.plainLabel : item.label}</span>
              </span>
              <Badge tone={item.verified ? 'teal' : 'warning'}>
                {item.verified ? t.status.ready : t.status.missing}
              </Badge>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs">
          <div className="space-y-1">
            <div className="font-semibold text-[var(--text)]">One-visit reminders</div>
            <ul className="list-disc pl-4 space-y-1 text-[var(--muted)]">
              <li>Carry a black/blue pen and 2 extra passport photos.</li>
              <li>Sign and date photocopies only in the blank bottom corner.</li>
              <li>Keep your Aadhaar-linked mobile phone handy for OTPs.</li>
            </ul>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-[var(--text)]">Office verification note</div>
            <p className="text-[var(--muted)]">{t.govNotice}</p>
            <p className="text-[var(--muted)] tabular-nums">
              Generated: {new Date().toLocaleDateString('en-IN')}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
