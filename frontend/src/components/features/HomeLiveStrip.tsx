import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckSquare,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  daysUntilDate,
  DIGILOCKER_GUIDES,
  loadFamilyProfiles,
  loadFetchedDigiLockerIds,
  loadRenewalRecords,
  loadSavedChecklistSummaries,
} from '@/data/citizenHubData';
import { Badge, Card } from '@/components/ui';

export function HomeLiveStrip() {
  const data = useMemo(() => {
    const checklists = loadSavedChecklistSummaries();
    const renewals = loadRenewalRecords();
    const digiLockerIds = loadFetchedDigiLockerIds();
    const family = loadFamilyProfiles();

    const latestChecklist = checklists[0] ?? null;
    const dueRenewals = renewals.filter((r) => daysUntilDate(r.expiryDate) <= 30);
    const expiredCount = renewals.filter((r) => daysUntilDate(r.expiryDate) < 0).length;
    const digitalTotal = DIGILOCKER_GUIDES.filter((d) => d.availability === 'digital').length;
    const digitalReady = DIGILOCKER_GUIDES.filter(
      (d) => d.availability === 'digital' && digiLockerIds.includes(d.id)
    ).length;

    return {
      latestChecklist,
      checklistsCount: checklists.length,
      dueRenewalsCount: dueRenewals.length,
      expiredCount,
      renewalsCount: renewals.length,
      digitalReady,
      digitalTotal,
      familyCount: family.length,
    };
  }, []);

  const hasAnyActivity =
    data.checklistsCount > 0 ||
    data.renewalsCount > 0 ||
    data.digitalReady > 0 ||
    data.familyCount > 0;

  if (!hasAnyActivity) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--muted-subtle)]">
          Your personal hub
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {data.latestChecklist && (() => {
          const done = data.latestChecklist.items.filter((i) => i.checked).length;
          const total = data.latestChecklist.items.length;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;
          return (
            <Link to={`/checklist?open=${encodeURIComponent(data.latestChecklist.id)}`}>
              <Card interactive className="h-full p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <CheckSquare className="h-4 w-4 text-[var(--brand-teal)]" />
                  <Badge tone="teal">{pct}%</Badge>
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[var(--text)]">
                    {data.latestChecklist.title}
                  </div>
                  <div className="text-[11px] text-[var(--muted)] tabular-nums">
                    {done}/{total} ready
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--brand-teal)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Card>
            </Link>
          );
        })()}

        {data.renewalsCount > 0 && (
          <Link to="/renewals">
            <Card interactive className="h-full p-4 space-y-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <CalendarClock
                  className={`h-4 w-4 ${
                    data.expiredCount > 0
                      ? 'text-[var(--danger)]'
                      : data.dueRenewalsCount > 0
                        ? 'text-[var(--warning)]'
                        : 'text-[var(--brand-teal)]'
                  }`}
                />
                <Badge
                  tone={
                    data.expiredCount > 0
                      ? 'danger'
                      : data.dueRenewalsCount > 0
                        ? 'warning'
                        : 'success'
                  }
                >
                  {data.expiredCount > 0
                    ? `${data.expiredCount} expired`
                    : data.dueRenewalsCount > 0
                      ? `${data.dueRenewalsCount} due soon`
                      : 'All safe'}
                </Badge>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text)]">Expiry & Renewals</div>
                <div className="inline-flex items-center gap-1 text-[11px] text-[var(--muted)]">
                  {data.renewalsCount} tracked <ArrowRight className="h-3 w-3" />
                </div>
              </div>
            </Card>
          </Link>
        )}

        {data.digitalReady > 0 && (
          <Link to="/digilocker">
            <Card interactive className="h-full p-4 space-y-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--brand-teal)]" />
                <Badge tone="navy">
                  {data.digitalReady}/{data.digitalTotal}
                </Badge>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text)]">DigiLocker Wallet</div>
                <div className="text-[11px] text-[var(--muted)]">
                  {data.digitalReady === data.digitalTotal
                    ? 'All instant docs saved'
                    : 'Instant digital docs'}
                </div>
              </div>
            </Card>
          </Link>
        )}

        {data.familyCount > 0 && (
          <Link to="/family">
            <Card interactive className="h-full p-4 space-y-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <Users className="h-4 w-4 text-[var(--brand-navy)] dark:text-[#93c5fd]" />
                <Badge tone="neutral">{data.familyCount}</Badge>
              </div>
              <div>
                <div className="text-xs font-bold text-[var(--text)]">Family Profiles</div>
                <div className="text-[11px] text-[var(--muted)]">
                  {data.familyCount === 1 ? '1 member saved' : `${data.familyCount} members saved`}
                </div>
              </div>
            </Card>
          </Link>
        )}
      </div>
    </section>
  );
}
