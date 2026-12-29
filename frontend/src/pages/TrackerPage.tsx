import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ListChecks, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  DOCUMENT_CHECKLISTS,
  type ChecklistItemGroup,
  type DocumentChecklistTemplate,
} from '@/data/checklistData';
import { INITIAL_TRACKER_RECORDS } from '@/data/mockCivicData';
import type { ApplicationRecord, ApplicationStatus } from '@/types/civic';
import { generateDocumentChecklist } from '@/services/checklistService';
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
  sourceNote?: string;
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
  const [notice, setNotice] = useState<{ title: string; checklistId: string; message: string } | null>(null);
  const [syncingRecordId, setSyncingRecordId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState('');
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
                    className={`rounded-xl border p-2.5 transition cursor-pointer ${
                      isChecklistChecked
                        ? 'border-[var(--brand-teal)]/50 bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] hover:border-[var(--brand-teal)]'
                        : 'border-[var(--border)] text-[var(--muted)] hover:text-[var(--brand-teal)] hover:border-[var(--brand-teal)]/40'
                    }`}
                  >
                    {syncingRecordId === rec.id ? <span className="text-[10px] font-semibold">AI</span> : <ListChecks className="h-4 w-4" />}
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
