import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  loadFamilyProfiles,
  RENEWAL_PRESETS,
  type FamilyMember,
  type RenewalRecord,
} from '@/data/citizenHubData';
import { Badge, Button, Card, EmptyState, Input, Modal } from '@/components/ui';

const STORAGE_KEY = 'civicstep_renewal_alerts_v1';

function addMonthsIso(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function loadRenewals(): RenewalRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RenewalRecord[]) : [];
  } catch {
    return [];
  }
}

export function RenewalAlertsPage() {
  const [records, setRecords] = useState<RenewalRecord[]>(loadRenewals);
  const [familyMembers] = useState<FamilyMember[]>(loadFamilyProfiles);
  const [filter, setFilter] = useState<'all' | 'expired' | 'soon' | 'healthy'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [docName, setDocName] = useState('');
  const [category, setCategory] = useState<RenewalRecord['category']>('Certificate');
  const [ownerName, setOwnerName] = useState('Self');
  const [expiryDate, setExpiryDate] = useState(() => addMonthsIso(1));
  const [note, setNote] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // ignore storage errors
    }
  }, [records]);

  const enriched = useMemo(
    () =>
      records
        .map((r) => ({ ...r, days: daysUntil(r.expiryDate) }))
        .sort((a, b) => a.days - b.days),
    [records]
  );

  const stats = useMemo(
    () => ({
      expired: enriched.filter((r) => r.days < 0).length,
      soon: enriched.filter((r) => r.days >= 0 && r.days <= 30).length,
      upcoming: enriched.filter((r) => r.days > 30 && r.days <= 90).length,
      healthy: enriched.filter((r) => r.days > 90).length,
    }),
    [enriched]
  );

  const visible = useMemo(() => {
    return enriched.filter((r) => {
      if (filter === 'expired') return r.days < 0;
      if (filter === 'soon') return r.days >= 0 && r.days <= 30;
      if (filter === 'healthy') return r.days > 30;
      return true;
    });
  }, [enriched, filter]);

  const openPreset = (preset: (typeof RENEWAL_PRESETS)[number]) => {
    setDocName(preset.docName);
    setCategory(preset.category);
    setExpiryDate(addMonthsIso(preset.defaultMonths));
    setNote(preset.note);
    setOwnerName(familyMembers[0]?.name ?? 'Self');
    setModalOpen(true);
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!docName.trim() || !expiryDate) return;
    const next: RenewalRecord = {
      id: `ren-${Date.now()}`,
      docName: docName.trim(),
      category,
      ownerName: ownerName.trim() || 'Self',
      expiryDate,
      note: note.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    setRecords((prev) => [next, ...prev]);
    setDocName('');
    setNote('');
    setModalOpen(false);
  };

  const markRenewedOneYear = (id: string) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, expiryDate: addMonthsIso(12) } : r
      )
    );
  };

  const removeRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Expiry & Renewals</h1>
          <p className="text-sm text-[var(--muted)]">
            Track expiry dates for certificates, IDs, and insurance so you never miss a renewal.
          </p>
        </div>
        <Button
          variant="teal"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setDocName('');
            setNote('');
            setOwnerName(familyMembers[0]?.name ?? 'Self');
            setExpiryDate(addMonthsIso(1));
            setModalOpen(true);
          }}
        >
          Add document
        </Button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
            Expired
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--danger)]">
            {stats.expired}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
            Due in 30 days
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--warning)]">
            {stats.soon}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
            Due in 90 days
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--info)]">
            {stats.upcoming}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
            Up to date
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--brand-teal)]">
            {stats.healthy}
          </div>
        </Card>
      </div>

      {/* Quick-add Presets */}
      <Card className="space-y-2.5 p-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
          Quick-add common documents
        </div>
        <div className="flex flex-wrap gap-2">
          {RENEWAL_PRESETS.map((preset) => (
            <button
              key={preset.docName}
              type="button"
              onClick={() => openPreset(preset)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition hover:border-[var(--brand-teal)] hover:bg-[var(--brand-teal-soft)] hover:text-[var(--brand-teal)] cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              {preset.docName}
            </button>
          ))}
        </div>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'all', label: `All (${enriched.length})` },
            { id: 'expired', label: `Expired (${stats.expired})` },
            { id: 'soon', label: `Due in 30d (${stats.soon})` },
            { id: 'healthy', label: `Safe (${stats.upcoming + stats.healthy})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              filter === tab.id
                ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Records List */}
      {visible.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-5 w-5" />}
          title="No renewal reminders yet"
          description="Add an Income Certificate, Passport, Driving Licence, or Insurance date to track it privately on this device."
          action={
            <Button
              variant="teal"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setModalOpen(true)}
            >
              Add first reminder
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((item) => {
            const isExpired = item.days < 0;
            const isSoon = item.days >= 0 && item.days <= 30;
            return (
              <Card key={item.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="navy">{item.category}</Badge>
                      <Badge tone={isExpired ? 'danger' : isSoon ? 'warning' : 'success'}>
                        {isExpired ? (
                          <span className="inline-flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Expired {Math.abs(item.days)}d ago
                          </span>
                        ) : isSoon ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Due in {item.days}d
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            {item.days}d left
                          </span>
                        )}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRecord(item.id)}
                      aria-label={`Delete ${item.docName}`}
                      className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--danger)] transition cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--text)]">
                      {item.docName}
                    </h2>
                    <p className="text-xs text-[var(--muted)] tabular-nums">
                      Owner: {item.ownerName} · Expires: {item.expiryDate}
                    </p>
                  </div>
                  {item.note && <p className="text-xs text-[var(--muted)]">{item.note}</p>}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    onClick={() => markRenewedOneYear(item.id)}
                  >
                    +1 year renewed
                  </Button>
                  <Link to={`/checklist?q=${encodeURIComponent(item.docName)}`}>
                    <Button
                      variant="primary"
                      size="sm"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      Renewal checklist
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Reminder Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add renewal reminder"
        description="Stored 100% locally in your browser. Zero uploads."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="teal" size="sm" onClick={handleAdd} disabled={!docName.trim() || !expiryDate}>
              Save reminder
            </Button>
          </>
        }
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <Input
            label="Document name"
            placeholder="e.g., Income Certificate, Passport"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--text)]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RenewalRecord['category'])}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
              >
                <option value="Certificate">Certificate</option>
                <option value="Identity">Identity</option>
                <option value="Vehicle">Vehicle</option>
                <option value="Health">Health</option>
                <option value="Education">Education</option>
                <option value="Other">Other</option>
              </select>
            </label>
            {familyMembers.length > 0 ? (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text)]">Owner (Family member)</span>
                <select
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
                >
                  <option value="Self">Self</option>
                  {familyMembers.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name} ({m.relation})
                    </option>
                  ))}
                  {ownerName &&
                    ownerName !== 'Self' &&
                    !familyMembers.some((m) => m.name === ownerName) && (
                      <option value={ownerName}>{ownerName}</option>
                    )}
                </select>
              </label>
            ) : (
              <Input
                label="Owner (Family member)"
                placeholder="Self, Dad, Mom..."
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
              />
            )}
          </div>
          <Input
            label="Expiry / Renewal date"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            required
          />
          <Input
            label="Note (optional)"
            placeholder="e.g., Renew before scholarship deadline"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
