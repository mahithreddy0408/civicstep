import { useMemo, useState } from 'react';
import { Clock, ExternalLink, FileCheck2, IndianRupee, Search } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SERVICES_DATA } from '@/data/mockCivicData';
import type { Service } from '@/types/civic';
import { Badge, Button, Card, EmptyState, Input, ListenButton, Modal } from '@/components/ui';

const CATEGORIES = [
  'All',
  'Certificates',
  'Identity & IDs',
  'Welfare & Benefits',
  'Health',
  'Education & Jobs',
  'Housing & Land',
] as const;

export function ServicesPage() {
  const { t, plainWords } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [selected, setSelected] = useState<Service | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SERVICES_DATA.filter((svc) => {
      if (category !== 'All' && svc.category !== category) return false;
      if (!q) return true;
      return (
        svc.title.toLowerCase().includes(q) ||
        svc.plainTitle.toLowerCase().includes(q) ||
        svc.department.toLowerCase().includes(q) ||
        svc.requiredDocs.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t.nav.services}</h1>
          <p className="text-sm text-[var(--muted)]">
            Search verified checklists, fees, timelines, and official `.gov.in` links.
          </p>
        </div>
        <Badge tone="teal">{filtered.length} services</Badge>
      </div>

      <Card className="space-y-3">
        <Input
          placeholder="Search Aadhaar, Income Certificate, Scholarship, Ration Card..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                category === cat
                  ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
                  : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching services"
          description="Try clearing your search or choosing a different category."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((svc) => {
            const title = plainWords ? svc.plainTitle : svc.title;
            const summary = plainWords ? svc.plainSummary : svc.summary;
            return (
              <Card key={svc.id} interactive className="flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Badge tone="navy">{svc.category}</Badge>
                    <ListenButton text={`${title}. ${summary}`} />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--text)]">{title}</h2>
                    <p className="text-xs text-[var(--muted)]">{svc.department}</p>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--muted)]">{summary}</p>
                </div>

                <div className="space-y-3 border-t border-[var(--border)] pt-3">
                  <div className="flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                      {svc.estimatedTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <IndianRupee className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                      {svc.fee}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<FileCheck2 className="h-3.5 w-3.5" />}
                      onClick={() => setSelected(svc)}
                    >
                      View required docs
                    </Button>
                    <a
                      href={svc.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
                    >
                      Official site
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? (plainWords ? selected.plainTitle : selected.title) : ''}
        description={selected?.department}
        footer={
          selected && (
            <>
              <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>
                Close
              </Button>
              <a href={selected.officialUrl} target="_blank" rel="noreferrer">
                <Button variant="teal" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                  Open .gov.in portal
                </Button>
              </a>
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--muted)]">
              {plainWords ? selected.plainSummary : selected.summary}
            </p>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-subtle)] mb-2">
                Documents to carry ({selected.requiredDocs.length})
              </h3>
              <ul className="space-y-1.5">
                {selected.requiredDocs.map((doc) => (
                  <li
                    key={doc}
                    className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-medium"
                  >
                    <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-[var(--brand-teal)]" />
                    {doc}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
