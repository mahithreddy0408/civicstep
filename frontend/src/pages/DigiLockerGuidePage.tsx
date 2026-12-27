import { useEffect, useMemo, useState } from 'react';
import { Building2, Check, ExternalLink, Search, ShieldCheck, Smartphone } from 'lucide-react';
import { DIGILOCKER_GUIDES, type PortalAvailability } from '@/data/citizenHubData';
import { Badge, Button, Card, Input } from '@/components/ui';

const FETCHED_KEY = 'civicstep_digilocker_fetched_v1';

function loadFetchedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(FETCHED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function DigiLockerGuidePage() {
  const [fetchedIds, setFetchedIds] = useState<string[]>(loadFetchedIds);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | PortalAvailability>('all');

  useEffect(() => {
    try {
      window.localStorage.setItem(FETCHED_KEY, JSON.stringify(fetchedIds));
    } catch {
      // ignore storage errors
    }
  }, [fetchedIds]);

  const toggleFetched = (id: string) => {
    setFetchedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const digitalDocs = DIGILOCKER_GUIDES.filter((d) => d.availability === 'digital');
  const digitalFetchedCount = digitalDocs.filter((d) => fetchedIds.includes(d.id)).length;
  const pct = digitalDocs.length > 0 ? Math.round((digitalFetchedCount / digitalDocs.length) * 100) : 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DIGILOCKER_GUIDES.filter((doc) => {
      if (filter !== 'all' && doc.availability !== filter) return false;
      if (!q) return true;
      return (
        doc.docName.toLowerCase().includes(q) ||
        doc.issuer.toLowerCase().includes(q) ||
        doc.platform.toLowerCase().includes(q) ||
        doc.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">DigiLocker Guide</h1>
          <p className="text-sm text-[var(--muted)]">
            See which documents you can fetch instantly online vs. which require a physical office visit.
          </p>
        </div>
        <a href="https://www.digilocker.gov.in" target="_blank" rel="noreferrer">
          <Button variant="teal" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
            Open DigiLocker
          </Button>
        </a>
      </div>

      {/* Digital Readiness Progress Card */}
      <Card className="space-y-3 bg-[var(--brand-teal-soft)]/50 border-[var(--brand-teal)]/25">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--brand-teal)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[var(--text)]">
                Your Digital Wallet Readiness
              </div>
              <p className="text-xs text-[var(--muted)]">
                Tick off documents you’ve already pulled into DigiLocker / official portals.
              </p>
            </div>
          </div>
          <div className="text-right tabular-nums">
            <div className="text-xl font-bold text-[var(--brand-teal)]">
              {digitalFetchedCount}/{digitalDocs.length}
            </div>
            <div className="text-[11px] font-medium text-[var(--muted)]">
              instant digital docs ({pct}%)
            </div>
          </div>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface)] border border-[var(--border)]">
          <div
            className="h-full rounded-full bg-[var(--brand-teal)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </Card>

      {/* Search & Mode Filters */}
      <Card className="space-y-3">
        <Input
          placeholder="Search Aadhaar, PAN, Driving Licence, Marksheet, Passport..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `All (${DIGILOCKER_GUIDES.length})` },
              { id: 'digital', label: 'Instant Digital' },
              { id: 'hybrid', label: 'Apply Online → Verify' },
              { id: 'office', label: 'Office Visit Required' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                filter === tab.id
                  ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
                  : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Document Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((doc) => {
          const isFetched = fetchedIds.includes(doc.id);
          const isDigital = doc.availability === 'digital';
          const isOffice = doc.availability === 'office';

          return (
            <Card
              key={doc.id}
              className={`flex flex-col justify-between gap-4 ${
                isFetched ? 'border-[var(--brand-teal)]/45 bg-[var(--brand-teal-soft)]/30' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone={isDigital ? 'success' : isOffice ? 'warning' : 'navy'}>
                    {isDigital ? (
                      <span className="inline-flex items-center gap-1">
                        <Smartphone className="h-3 w-3" />
                        Instant Digital
                      </span>
                    ) : isOffice ? (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        Office Visit
                      </span>
                    ) : (
                      'Hybrid (Online + Verify)'
                    )}
                  </Badge>
                  <Badge tone="neutral">{doc.platform}</Badge>
                </div>

                <div>
                  <h2 className="font-display text-base font-bold text-[var(--text)]">
                    {doc.docName}
                  </h2>
                  <p className="text-xs text-[var(--muted)]">Issuer: {doc.issuer}</p>
                </div>
                <p className="text-xs leading-relaxed text-[var(--muted)]">{doc.steps}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                <button
                  type="button"
                  onClick={() => toggleFetched(doc.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    isFetched
                      ? 'border-[var(--brand-teal)] bg-[var(--brand-teal)] text-white'
                      : 'border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--brand-teal)]'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  {isFetched ? 'Saved in DigiLocker' : 'Mark as saved'}
                </button>
                <a
                  href={doc.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
                >
                  Open portal
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
