import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ListChecks, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  createCustomChecklistTemplate,
  DOCUMENT_CHECKLISTS,
  type ChecklistItemGroup,
  type DocumentChecklistTemplate,
} from '@/data/checklistData';
import { INITIAL_TRACKER_RECORDS } from '@/data/mockCivicData';
import type { ApplicationRecord, ApplicationStatus } from '@/types/civic';
import { Badge, Button, Card, Input, Modal, Select, type BadgeTone } from '@/components/ui';

const STORAGE_KEY = 'civicstep_tracker_records';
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
  ownerName?: string;
  updatedAt: string;
  items: SavedChecklistItem[];
}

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
  const [records, setRecords] = useState<ApplicationRecord[]>(loadRecords);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => {
    const saved = loadSavedChecklists();
    const map: Record<string, boolean> = {};
    for (const r of loadRecords()) {
      const targetId = getChecklistIdForRecord(r);
      const entry = saved.find((c) => c.id === targetId || c.templateId === targetId);
      if (entry && entry.items.length > 0 && entry.items.every((i) => i.checked)) {
        map[r.id] = true;
      }
    }
    return map;
  });
  const [notice, setNotice] = useState<{ title: string; checklistId: string } | null>(null);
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

  function syncToChecklistChecked(rec: ApplicationRecord) {
    const matched = findMatchingTemplate(rec);
    const targetId = matched ? matched.id : `tracker-${rec.id}`;
    const saved = loadSavedChecklists();
    const existingIndex = saved.findIndex(
      (c) => c.id === targetId || c.templateId === targetId
    );
    const now = new Date().toISOString();

    let nextSaved: SavedChecklist[];
    let openedId = targetId;

    if (existingIndex >= 0) {
      const existing = saved[existingIndex];
      openedId = existing.id;
      const updated: SavedChecklist = {
        ...existing,
        updatedAt: now,
        items: existing.items.map((item) => ({ ...item, checked: true })),
      };
      nextSaved = saved.map((c, idx) => (idx === existingIndex ? updated : c));
    } else {
      const tpl = matched ?? createCustomChecklistTemplate(rec.serviceTitle);
      const created: SavedChecklist = {
        id: targetId,
        templateId: targetId,
        title: tpl.title,
        plainTitle: tpl.plainTitle,
        category: tpl.category,
        department: rec.department || tpl.department,
        estimatedTime: tpl.estimatedTime,
        fee: tpl.fee,
        officialUrl: tpl.officialUrl,
        summary: tpl.summary,
        plainSummary: tpl.plainSummary,
        updatedAt: now,
        items: tpl.items.map((item) => ({ ...item, checked: true })),
      };
      nextSaved = [created, ...saved];
    }

    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(nextSaved));
    } catch {
      // Ignore storage quota errors
    }

    setCheckedIds((prev) => ({ ...prev, [rec.id]: true }));
    setNotice({ title: rec.serviceTitle, checklistId: openedId });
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

      {notice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand-teal)]/35 bg-[var(--brand-teal-soft)] px-4 py-2.5 text-xs text-[var(--text)]">
          <span>
            <strong className="font-semibold">{notice.title}</strong> updated in Checklist and
            marked checked.
          </span>
          <Link
            to={`/checklist?open=${encodeURIComponent(notice.checklistId)}`}
            className="font-semibold text-[var(--brand-teal)] hover:underline"
          >
            View checklist →
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {records.map((rec) => {
          const meta = STATUS_META[rec.status];
          const isChecklistChecked = Boolean(checkedIds[rec.id]);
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
                    onClick={() => syncToChecklistChecked(rec)}
                    title={
                      isChecklistChecked
                        ? 'Updated & checked in Checklist'
                        : 'Update & mark checked in Checklist'
                    }
                    aria-label={
                      isChecklistChecked
                        ? `${rec.serviceTitle} checked in Checklist`
                        : `Add ${rec.serviceTitle} to Checklist as checked`
                    }
                    className={`rounded-xl border p-2.5 transition cursor-pointer ${
                      isChecklistChecked
                        ? 'border-[var(--brand-teal)]/50 bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] hover:border-[var(--brand-teal)]'
                        : 'border-[var(--border)] text-[var(--muted)] hover:text-[var(--brand-teal)] hover:border-[var(--brand-teal)]/40'
                    }`}
                  >
                    <ListChecks className="h-4 w-4" />
                  </button>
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
