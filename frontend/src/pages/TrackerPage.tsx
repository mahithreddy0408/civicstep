import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { INITIAL_TRACKER_RECORDS } from '@/data/mockCivicData';
import type { ApplicationRecord, ApplicationStatus } from '@/types/civic';
import { Badge, Button, Card, Input, Modal, Select, type BadgeTone } from '@/components/ui';

const STORAGE_KEY = 'civicstep_tracker_records';

const STATUS_META: Record<ApplicationStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Submitted', tone: 'info' },
  under_review: { label: 'Under Review', tone: 'navy' },
  action_required: { label: 'Action Required', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
};

function loadRecords(): ApplicationRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ApplicationRecord[]) : INITIAL_TRACKER_RECORDS;
  } catch {
    return INITIAL_TRACKER_RECORDS;
  }
}

export function TrackerPage() {
  const { t } = useApp();
  const [records, setRecords] = useState<ApplicationRecord[]>(loadRecords);
  const [modalOpen, setModalOpen] = useState(false);
  const [serviceTitle, setServiceTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [nextDeadline, setNextDeadline] = useState('');

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!serviceTitle.trim()) return;
    const item: ApplicationRecord = {
      id: `app_${Date.now().toString(36)}`,
      referenceId: referenceId.trim() || `REF-${Math.floor(10000 + Math.random() * 90000)}`,
      serviceTitle: serviceTitle.trim(),
      department: department.trim() || 'State e-District Portal',
      status: 'submitted',
      submittedAt: new Date().toISOString().slice(0, 10),
      nextDeadline: nextDeadline || undefined,
    };
    setRecords((prev) => [item, ...prev]);
    setServiceTitle('');
    setDepartment('');
    setReferenceId('');
    setNextDeadline('');
    setModalOpen(false);
  }

  function updateStatus(id: string, status: ApplicationStatus) {
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  }

  function removeRecord(id: string) {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{t.nav.tracker}</h1>
          <p className="text-sm text-[var(--muted)]">
            Track reference IDs, current verification stages, and upcoming deadlines.
          </p>
        </div>
        <Button
          variant="teal"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setModalOpen(true)}
        >
          Add application
        </Button>
      </div>

      <div className="space-y-3">
        {records.map((rec) => {
          const meta = STATUS_META[rec.status];
          return (
            <Card key={rec.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold">{rec.serviceTitle}</h2>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    {rec.department} · Ref:{' '}
                    <span className="font-mono text-[var(--text)]">{rec.referenceId}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="w-40">
                    <Select
                      aria-label="Update application status"
                      value={rec.status}
                      onChange={(e) => updateStatus(rec.id, e.target.value as ApplicationStatus)}
                      options={Object.entries(STATUS_META).map(([value, m]) => ({
                        value,
                        label: m.label,
                      }))}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRecord(rec.id)}
                    aria-label="Delete application"
                    className="rounded-xl border border-[var(--border)] p-2.5 text-[var(--muted)] hover:text-[var(--danger)] hover:border-[var(--danger)]/40 transition cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)] tabular-nums">
                <span>Submitted: {rec.submittedAt}</span>
                {rec.nextDeadline && (
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--warning)]">
                    <Calendar className="h-3.5 w-3.5" />
                    Deadline: {rec.nextDeadline}
                  </span>
                )}
              </div>
              {rec.notes && <p className="text-xs text-[var(--muted)]">{rec.notes}</p>}
            </Card>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Application to Tracker"
        description="Stored locally on your device so you never lose a reference number."
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <Input
            label="Service title"
            placeholder="e.g. Caste Certificate Renewal"
            value={serviceTitle}
            onChange={(e) => setServiceTitle(e.target.value)}
            required
          />
          <Input
            label="Department"
            placeholder="e.g. Revenue Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Reference ID"
              placeholder="e.g. CST-2026-1122"
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
            />
            <Input
              label="Next deadline (optional)"
              type="date"
              value={nextDeadline}
              onChange={(e) => setNextDeadline(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="teal" size="sm">
              Save record
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
