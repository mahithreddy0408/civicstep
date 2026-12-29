import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ListChecks,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import {
  DOCUMENT_CHECKLISTS,
  type ChecklistItemGroup,
  type DocumentChecklistTemplate,
} from '@/data/checklistData';
import {
  APPLICATION_STATUS_META,
  applicationService,
  TRACKABLE_SERVICES,
} from '@/services/applicationService';
import type { ApplicationRecord, ApplicationStatus } from '@/types/civic';
import { generateDocumentChecklist } from '@/services/checklistService';
import { Badge, Button, Card, EmptyState, Input, Modal, Select } from '@/components/ui';

const CHECKLIST_STORAGE_KEY = 'civicstep_saved_checklists_v1';

interface SavedChecklistItem {
  id: string;
  label: string;
  plainLabel: string;
  required: boolean;
  note?: string;
  group: ChecklistItemGroup;
  checked: boolean;
  custom?: boolean;
}

interface SavedChecklist {
  id: string;
  templateId: string;
  title: string;
  plainTitle: string;
  category: DocumentChecklistTemplate['category'];
  department: string;
  estimatedTime: string;
  fee: string;
  officialUrl: string;
  summary: string;
  plainSummary: string;
  sourceNote?: string;
  ownerName?: string;
  updatedAt: string;
  items: SavedChecklistItem[];
}

const STATUS_META = APPLICATION_STATUS_META;

function loadSavedChecklists(): SavedChecklist[] {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedChecklist[]) : [];
  } catch {
    return [];
  }
}

function findMatchingTemplate(rec: ApplicationRecord): DocumentChecklistTemplate | null {
  const haystack = rec.serviceTitle.toLowerCase();
  const isVoterUpdate = /\b(voter|epic|electoral roll)\b/.test(haystack) && /\b(correct|correction|update|updated|change|changing|shift|shifting|replacement|replace)\b/.test(haystack);
  if (isVoterUpdate) {
    return DOCUMENT_CHECKLISTS.find((tpl) => tpl.id === 'tpl-voter-id-update') ?? null;
  }
  const byTitle = DOCUMENT_CHECKLISTS.find(
    (tpl) =>
      haystack.includes(tpl.title.toLowerCase()) ||
      haystack.includes(tpl.plainTitle.toLowerCase())
  );
  if (byTitle) return byTitle;

  const byAlias = DOCUMENT_CHECKLISTS.find((tpl) =>
    tpl.aliases.some((alias) => alias.length >= 4 && haystack.includes(alias.toLowerCase()))
  );
  return byAlias ?? null;
}

function getChecklistIdForRecord(rec: ApplicationRecord): string {
  const matched = findMatchingTemplate(rec);
  return matched ? matched.id : `tracker-${rec.id}`;
}

export function TrackerPage() {
  const { t } = useApp();
  const { session } = useAuth();
  const [records, setRecords] = useState<ApplicationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<{ title: string; checklistId: string; message: string } | null>(null);
  const [syncingRecordId, setSyncingRecordId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState(TRACKABLE_SERVICES[0].id);
  const [referenceId, setReferenceId] = useState('');
  const [nextDeadline, setNextDeadline] = useState('');
  const [notes, setNotes] = useState('');

  const loadRemote = async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await applicationService.list();
      setRecords(items);
      const saved = loadSavedChecklists();
      const map: Record<string, boolean> = {};
      for (const r of items) {
        const targetId = getChecklistIdForRecord(r);
        const entry = saved.find((c) => c.id === targetId || c.templateId === targetId);
        if (entry && entry.items.length > 0 && entry.items.every((i) => i.checked)) {
          map[r.id] = true;
        }
      }
      setCheckedIds(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user.id) {
      void loadRemote();
    } else {
      setRecords([]);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id]);

  useEffect(() => {
    if (!success) return;
    const id = window.setTimeout(() => setSuccess(null), 4000);
    return () => window.clearTimeout(id);
  }, [success]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const svc = TRACKABLE_SERVICES.find((s) => s.id === selectedServiceId) ?? TRACKABLE_SERVICES[0];
    const refNo = referenceId.trim();
    if (!refNo) {
      setError('Please enter a reference ID.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const created = await applicationService.create({
        serviceId: svc.id,
        referenceNo: refNo,
        stage: 'submitted',
        submittedAt: today,
        expectedDate: nextDeadline || null,
        notes: notes.trim() || null,
      });
      setRecords((prev) => [created, ...prev]);
      setReferenceId('');
      setNextDeadline('');
      setNotes('');
      setModalOpen(false);
      setSuccess(`Application "${created.referenceId}" added.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save application.');
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: string, status: ApplicationStatus) {
    const previous = records;
    setError(null);
    setSuccess(null);
    setBusyIds((prev) => ({ ...prev, [id]: true }));
    setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    try {
      const updated = await applicationService.update(id, { stage: status });
      setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setSuccess(`Status updated to ${STATUS_META[status].label}.`);
    } catch (err) {
      setRecords(previous);
      setError(err instanceof Error ? err.message : 'Unable to update application status.');
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }

  async function syncToChecklist(rec: ApplicationRecord) {
    if (syncingRecordId) return;
    setSyncingRecordId(rec.id);
    setSyncError('');

    try {
      const matched = findMatchingTemplate(rec);
      const targetId = matched ? matched.id : `tracker-${rec.id}`;
      const saved = loadSavedChecklists();
      const normalizedServiceName = rec.serviceTitle.toLowerCase().replace(/\b(application|document|service|process)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
      const existing = saved.find((entry) => {
        if (entry.id === targetId || entry.templateId === targetId) return true;
        const savedName = entry.title.toLowerCase().replace(/\b(application|document|service|process)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
        return normalizedServiceName.length >= 4 && savedName.length >= 4 && (savedName === normalizedServiceName || savedName.includes(normalizedServiceName) || normalizedServiceName.includes(savedName));
      });

      if (existing) {
        const allChecked = existing.items.length > 0 && existing.items.every((item) => item.checked);
        setCheckedIds((prev) => ({ ...prev, [rec.id]: allChecked }));
        setNotice({
          title: rec.serviceTitle,
          checklistId: existing.id,
          message: allChecked ? 'Your existing checklist is complete.' : 'Your existing checklist is ready to continue.',
        });
        return;
      }

      let created: SavedChecklist;
      if (matched) {
        created = {
          id: matched.id,
          templateId: matched.id,
          title: matched.title,
          plainTitle: matched.plainTitle,
          category: matched.category,
          department: matched.department,
          estimatedTime: matched.estimatedTime,
          fee: matched.fee,
          officialUrl: matched.officialUrl,
          summary: matched.summary,
          plainSummary: matched.plainSummary,
          sourceNote: matched.sourceNote || 'Checklist items are a starting point. Confirm the current requirements on the official portal.',
          updatedAt: new Date().toISOString(),
          items: matched.items.map((item) => ({ ...item, checked: false })),
        };
      } else {
        const generated = await generateDocumentChecklist(rec.serviceTitle);
        created = {
          id: targetId,
          templateId: targetId,
          title: generated.title || rec.serviceTitle,
          plainTitle: generated.title || rec.serviceTitle,
          category: generated.category,
          department: generated.department,
          estimatedTime: generated.estimatedTime,
          fee: generated.fee,
          officialUrl: generated.officialUrl,
          summary: generated.summary,
          plainSummary: generated.plainSummary,
          sourceNote: generated.sourceNote,
          updatedAt: new Date().toISOString(),
          items: generated.items.map((item, index) => ({
            id: `${targetId}-item-${index + 1}`,
            label: item.label,
            plainLabel: item.plainLabel || item.label,
            required: item.required,
            note: item.note,
            group: item.group,
            checked: false,
          })),
        };
      }

      const nextSaved = [created, ...saved];
      try {
        window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(nextSaved));
      } catch {
        // Ignore storage quota errors; the page-level checklist list persists on its next save.
      }
      setCheckedIds((prev) => ({ ...prev, [rec.id]: false }));
      setNotice({
        title: rec.serviceTitle,
        checklistId: created.id,
        message: 'Added to My Documents. Every checklist item starts unchecked.',
      });
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Could not create the checklist. Please try again.');
    } finally {
      setSyncingRecordId(null);
    }
  }

  async function removeRecord(id: string) {
    const previous = records;
    setError(null);
    setSuccess(null);
    setBusyIds((prev) => ({ ...prev, [id]: true }));
    setRecords((prev) => prev.filter((r) => r.id !== id));
    try {
      await applicationService.remove(id);
      setSuccess('Application deleted.');
    } catch (err) {
      setRecords(previous);
      setError(err instanceof Error ? err.message : 'Unable to delete application.');
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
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

      {success && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand-teal)]/35 bg-[var(--brand-teal-soft)] px-4 py-2.5 text-xs text-[var(--text)]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
            {success}
          </span>
          <button
            type="button"
            onClick={() => setSuccess(null)}
            className="text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-4 py-2.5 text-xs text-[var(--danger)]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => void loadRemote()}
            className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}

      {notice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand-teal)]/35 bg-[var(--brand-teal-soft)] px-4 py-2.5 text-xs text-[var(--text)]">
          <span>
            <strong className="font-semibold">{notice.title}</strong> {notice.message}
          </span>
          <Link
            to={`/checklist?open=${encodeURIComponent(notice.checklistId)}`}
            className="font-semibold text-[var(--brand-teal)] hover:underline"
          >
            View checklist →
          </Link>
        </div>
      )}

      {syncError && <p role="alert" className="text-xs text-[var(--danger)]">{syncError}</p>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-sm text-[var(--muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-teal)]" />
          Loading your applications…
        </div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="h-5 w-5" />}
          title="No tracked applications"
          description="Add a submitted government application to track its reference ID and status."
          action={
            <Button
              variant="teal"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setModalOpen(true)}
            >
              Add application
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const meta = STATUS_META[rec.status] ?? STATUS_META.submitted;
            const isBusy = Boolean(busyIds[rec.id]);
            const isChecklistChecked = Boolean(checkedIds[rec.id]);
            return (
              <Card key={rec.id} className={`space-y-3 ${isBusy ? 'opacity-70' : ''}`}>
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
                        disabled={isBusy}
                        onChange={(e) =>
                          void updateStatus(rec.id, e.target.value as ApplicationStatus)
                        }
                        options={Object.entries(STATUS_META).map(([value, m]) => ({
                          value,
                          label: m.label,
                        }))}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void syncToChecklist(rec)}
                      disabled={syncingRecordId !== null}
                      title={
                        isChecklistChecked
                          ? 'Checklist completed'
                          : 'Open or create an unchecked checklist'
                      }
                      aria-label={
                        isChecklistChecked
                          ? `${rec.serviceTitle} checklist is complete`
                          : `Open or create ${rec.serviceTitle} checklist`
                      }
                      className={`rounded-xl border p-2.5 transition cursor-pointer disabled:opacity-50 ${
                        isChecklistChecked
                          ? 'border-[var(--brand-teal)]/50 bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] hover:border-[var(--brand-teal)]'
                          : 'border-[var(--border)] text-[var(--muted)] hover:text-[var(--brand-teal)] hover:border-[var(--brand-teal)]/40'
                      }`}
                    >
                      {syncingRecordId === rec.id ? (
                        <span className="text-[10px] font-semibold">AI</span>
                      ) : (
                        <ListChecks className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void removeRecord(rec.id)}
                      aria-label="Delete application"
                      className="rounded-xl border border-[var(--border)] p-2.5 text-[var(--muted)] hover:text-[var(--danger)] hover:border-[var(--danger)]/40 transition cursor-pointer disabled:opacity-50"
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
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Application to Tracker"
        description="Synced securely to your CivicStep account."
      >
        <form onSubmit={(e) => void handleAdd(e)} className="space-y-3.5">
          <Select
            label="Service"
            value={selectedServiceId}
            onChange={(e) => setSelectedServiceId(e.target.value)}
            options={TRACKABLE_SERVICES.map((svc) => ({
              value: svc.id,
              label: `${svc.label} (${svc.department})`,
            }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Reference ID"
              placeholder="e.g. CST-2026-1122"
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              required
            />
            <Input
              label="Expected date (optional)"
              type="date"
              value={nextDeadline}
              onChange={(e) => setNextDeadline(e.target.value)}
            />
          </div>
          <Input
            label="Notes (optional)"
            placeholder="e.g. Verification scheduled with Tehsildar"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          {error && (
            <p role="alert" className="text-xs font-medium text-[var(--danger)]">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="teal" size="sm" loading={saving}>
              Save record
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
