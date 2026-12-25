import { AlertCircle, BookOpen, Info } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { FORM_FIELDS_DATA } from '@/data/mockCivicData';
import { Badge, Card, ListenButton } from '@/components/ui';

export function FormHelperPage() {
  const { t } = useApp();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t.nav.formHelper}</h1>
          <p className="text-sm text-[var(--muted)]">
            Field-by-field plain-language explanations, acronym meanings, and mistake alerts.
          </p>
        </div>
        <Badge tone="navy">
          <BookOpen className="h-3 w-3" />
          {FORM_FIELDS_DATA.length} common fields
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FORM_FIELDS_DATA.map((field) => (
          <Card key={field.id} className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h2 className="font-display text-base font-bold text-[var(--text)]">
                  {field.fieldLabel}
                </h2>
                {field.acronym && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-navy-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--brand-navy)] dark:text-[#93c5fd]">
                    <Info className="h-3 w-3" />
                    {field.acronym} = {field.acronymMeaning}
                  </span>
                )}
              </div>
              <ListenButton text={`${field.fieldLabel}. ${field.plainExplanation} Common mistake: ${field.commonMistake}`} />
            </div>

            <p className="text-xs leading-relaxed text-[var(--muted)]">{field.plainExplanation}</p>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs">
              <span className="font-semibold text-[var(--text)]">Example: </span>
              <code className="font-mono text-[var(--brand-teal)]">{field.exampleValue}</code>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[var(--warning)]/25 bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--warning)]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>Avoid:</strong> {field.commonMistake}
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
