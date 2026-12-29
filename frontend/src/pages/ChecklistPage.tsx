import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FilePlus2,
  FileSearch,
  FolderKanban,
  IndianRupee,
  ListChecks,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import {
  buildSmsShareUrl,
  buildWhatsAppShareUrl,
  isChecklistLabelInDigiLocker,
  loadFamilyProfiles,
  loadFetchedDigiLockerIds,
  type FamilyMember,
} from '@/data/citizenHubData';
import {
  CHECKLIST_CATEGORIES,
  DOCUMENT_CHECKLISTS,
  QUICK_SEARCH_CHIPS,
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
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  ListenButton,
  Modal,
  Select,
} from '@/components/ui';

const STORAGE_KEY = 'civicstep_saved_checklists_v1';

const STATUS_META = APPLICATION_STATUS_META;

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

type FilterMode = 'all' | 'pending' | 'ready';

const GROUP_ORDER: ChecklistItemGroup[] = [
  'Documents to carry',
  'Before you go',
  'At the counter',
];

function loadSavedChecklists(): SavedChecklist[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedChecklist[]) : [];
  } catch {
    return [];
  }
}

function buildSavedFromTemplate(tpl: DocumentChecklistTemplate): SavedChecklist {
  return {
    id: tpl.id,
    templateId: tpl.id,
    title: tpl.title,
    plainTitle: tpl.plainTitle,
    category: tpl.category,
    department: tpl.department,
    estimatedTime: tpl.estimatedTime,
    fee: tpl.fee,
    officialUrl: tpl.officialUrl,
    summary: tpl.summary,
    plainSummary: tpl.plainSummary,
    sourceNote: tpl.sourceNote || 'Checklist items are a starting point. Requirements can vary by state and issuing authority; verify them on the official portal.',
    updatedAt: new Date().toISOString(),
    items: tpl.items.map((item) => ({
      ...item,
      checked: false,
    })),
  };
}

export function ChecklistPage() {
  const { plainWords } = useApp();
  const { session } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [savedList, setSavedList] = useState<SavedChecklist[]>(loadSavedChecklists);
  const [trackerRecords, setTrackerRecords] = useState<ApplicationRecord[]>([]);
  const [trackerLoading, setTrackerLoading] = useState(true);
  const [trackerError, setTrackerError] = useState<string | null>(null);
  const [trackerSuccess, setTrackerSuccess] = useState<string | null>(null);
  const [trackerSaving, setTrackerSaving] = useState(false);
  const [busyRecordIds, setBusyRecordIds] = useState<Record<string, boolean>>({});
  const [trackerNotice, setTrackerNotice] = useState<{ title: string; checklistId: string } | null>(null);
  const [trackerModalOpen, setTrackerModalOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState(TRACKABLE_SERVICES[0].id);
  const [referenceId, setReferenceId] = useState('');
  const [nextDeadline, setNextDeadline] = useState('');
  const [trackerNotes, setTrackerNotes] = useState('');
  const [createDocumentModalOpen, setCreateDocumentModalOpen] = useState(false);
  const [documentName, setDocumentName] = useState('');
  const [generatingChecklist, setGeneratingChecklist] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const routeActionHandled = useRef('');
  const [familyMembers] = useState<FamilyMember[]>(loadFamilyProfiles);
  const [digiLockerIds] = useState<string[]>(loadFetchedDigiLockerIds);
  const [activeId, setActiveId] = useState<string | null>(() => searchParams.get('open'));
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [category, setCategory] = useState<string>('All');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [newItemText, setNewItemText] = useState('');
  const [newItemRequired, setNewItemRequired] = useState(true);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    const openParam = searchParams.get('open');
    if (openParam) setActiveId(openParam);

    const createParam = searchParams.get('create');
    const templateParam = searchParams.get('template');
    const routeToken = createParam ? `create:${createParam}` : templateParam ? `template:${templateParam}` : '';
    if (!routeToken || routeActionHandled.current === routeToken) return;
    routeActionHandled.current = routeToken;

    const params = new URLSearchParams(searchParams);
    params.delete('create');
    params.delete('template');
    setSearchParams(params, { replace: true });

    if (createParam) {
      setDocumentName(createParam);
      setCreateDocumentModalOpen(true);
      void createGeneratedChecklist(createParam);
      return;
    }

    const template = DOCUMENT_CHECKLISTS.find((item) => item.id === templateParam);
    if (template) addTemplateToMyDocuments(template);
  }, [searchParams]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedList));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedList]);

  const loadRemoteApplications = async () => {
    setTrackerLoading(true);
    setTrackerError(null);
    try {
      const items = await applicationService.list();
      setTrackerRecords(items);
    } catch (err) {
      setTrackerError(
        err instanceof Error ? err.message : 'Unable to load applications from server.'
      );
    } finally {
      setTrackerLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user.id) {
      void loadRemoteApplications();
    } else {
      setTrackerRecords([]);
      setTrackerLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id]);

  useEffect(() => {
    if (!trackerSuccess) return;
    const id = window.setTimeout(() => setTrackerSuccess(null), 4000);
    return () => window.clearTimeout(id);
  }, [trackerSuccess]);



  const handleAddTrackerRecord = async (e: FormEvent) => {
    e.preventDefault();
    const svc = TRACKABLE_SERVICES.find((s) => s.id === selectedServiceId) ?? TRACKABLE_SERVICES[0];
    const refNo = referenceId.trim();
    if (!refNo) {
      setTrackerError('Please enter a reference ID.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);

    setTrackerSaving(true);
    setTrackerError(null);
    setTrackerSuccess(null);
    try {
      const created = await applicationService.create({
        serviceId: svc.id,
        referenceNo: refNo,
        stage: 'submitted',
        submittedAt: today,
        expectedDate: nextDeadline || null,
        notes: trackerNotes.trim() || null,
      });
      setTrackerRecords((prev) => [created, ...prev]);
      setReferenceId('');
      setNextDeadline('');
      setTrackerNotes('');
      setTrackerModalOpen(false);
      setTrackerSuccess(`Application "${created.referenceId}" added.`);
    } catch (err) {
      setTrackerError(err instanceof Error ? err.message : 'Unable to save application.');
    } finally {
      setTrackerSaving(false);
    }
  };

  const updateTrackerStatus = async (id: string, status: ApplicationStatus) => {
    const previous = trackerRecords;
    setTrackerError(null);
    setTrackerSuccess(null);
    setBusyRecordIds((prev) => ({ ...prev, [id]: true }));
    setTrackerRecords((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    try {
      const updated = await applicationService.update(id, { stage: status });
      setTrackerRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setTrackerSuccess(`Status updated to ${STATUS_META[status].label}.`);
    } catch (err) {
      setTrackerRecords(previous);
      setTrackerError(err instanceof Error ? err.message : 'Unable to update application status.');
    } finally {
      setBusyRecordIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const removeTrackerRecord = async (id: string) => {
    const previous = trackerRecords;
    setTrackerError(null);
    setTrackerSuccess(null);
    setBusyRecordIds((prev) => ({ ...prev, [id]: true }));
    setTrackerRecords((prev) => prev.filter((r) => r.id !== id));
    try {
      await applicationService.remove(id);
      setTrackerSuccess('Application deleted.');
    } catch (err) {
      setTrackerRecords(previous);
      setTrackerError(err instanceof Error ? err.message : 'Unable to delete application.');
    } finally {
      setBusyRecordIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const syncToChecklist = (rec: ApplicationRecord) => {
    const matched = findMatchingTemplate(rec);
    const targetId = matched ? matched.id : `tracker-${rec.id}`;
    let openedId = targetId;

    setSavedList((prev) => {
      const existing = prev.find((item) => item.id === targetId || item.templateId === targetId);
      if (existing) {
        openedId = existing.id;
        return prev;
      }

      if (matched) {
        const created = buildSavedFromTemplate(matched);
        return [created, ...prev];
      }
      return prev;
    });

    if (matched) {
      setTrackerNotice({ title: rec.serviceTitle, checklistId: openedId });
      return;
    }

    // Unmatched tracker services use the same Sarvam-generated checklist flow as manual creation.
    setDocumentName(rec.serviceTitle);
    void createGeneratedChecklist(rec.serviceTitle).then((generatedId) => {
      if (generatedId) setTrackerNotice({ title: rec.serviceTitle, checklistId: generatedId });
    });
  };

  const activeChecklist = useMemo(
    () => savedList.find((c) => c.id === activeId) ?? null,
    [savedList, activeId]
  );

  const filteredTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DOCUMENT_CHECKLISTS.filter((tpl) => {
      if (category !== 'All' && tpl.category !== category) return false;
      if (!q) return true;
      return (
        tpl.title.toLowerCase().includes(q) ||
        tpl.plainTitle.toLowerCase().includes(q) ||
        tpl.department.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.aliases.some((alias) => alias.toLowerCase().includes(q)) ||
        tpl.items.some((item) => item.label.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  const addTemplateToMyDocuments = (tpl: DocumentChecklistTemplate) => {
    const existing = savedList.find((item) => item.templateId === tpl.id || item.id === tpl.id);
    if (existing) {
      setActiveId(existing.id);
    } else {
      const created = buildSavedFromTemplate(tpl);
      setSavedList((prev) => prev.some((item) => item.templateId === tpl.id) ? prev : [created, ...prev]);
      setActiveId(created.id);
    }
    setFilterMode('all');
    setCopied(false);
  };

  async function createGeneratedChecklist(name: string): Promise<string | null> {
    const clean = name.trim();
    if (clean.length < 2) {
      setGenerationError('Enter a document name with at least 2 characters.');
      setCreateDocumentModalOpen(true);
      return null;
    }

    const normalizedName = clean.toLowerCase().replace(/\b(application|document|service|process)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const existing = savedList.find((item) => {
      const candidate = `${item.title} ${item.plainTitle}`.toLowerCase().replace(/\b(application|document|service|process)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
      return normalizedName.length >= 3 && candidate.length >= 3 && (candidate === normalizedName || candidate.includes(normalizedName) || normalizedName.includes(candidate));
    });
    if (existing) {
      setActiveId(existing.id);
      setCreateDocumentModalOpen(false);
      setGenerationError('');
      return existing.id;
    }

    setGeneratingChecklist(true);
    setGenerationError('');
    try {
      const generated = await generateDocumentChecklist(clean);
      const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36) || 'document';
      const id = `ai-${slug}-${Date.now()}`;
      const created: SavedChecklist = {
        id,
        templateId: id,
        title: generated.title || clean,
        plainTitle: generated.title || clean,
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
          id: `${id}-item-${index + 1}`,
          label: item.label,
          plainLabel: item.plainLabel || item.label,
          required: item.required,
          note: item.note,
          group: item.group,
          checked: false,
        })),
      };
      setSavedList((prev) => [created, ...prev]);
      setActiveId(id);
      setFilterMode('all');
      setQuery('');
      setCreateDocumentModalOpen(false);
      setDocumentName('');
      setCopied(false);
      return id;
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : 'Could not generate the checklist. Please try again.');
      setCreateDocumentModalOpen(true);
      return null;
    } finally {
      setGeneratingChecklist(false);
    }
  }

  const openCreateDocumentModal = (prefill = '') => {
    setDocumentName(prefill);
    setGenerationError('');
    setCreateDocumentModalOpen(true);
  };

  const handleCreateDocumentSubmit = (event: FormEvent) => {
    event.preventDefault();
    void createGeneratedChecklist(documentName);
  };

  const updateActive = (updater: (current: SavedChecklist) => SavedChecklist) => {
    if (!activeId) return;
    setSavedList((prev) =>
      prev.map((c) =>
        c.id === activeId ? { ...updater(c), updatedAt: new Date().toISOString() } : c
      )
    );
  };

  const toggleItem = (itemId: string) => {
    updateActive((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item
      ),
    }));
  };

  const addCustomItem = (event: FormEvent) => {
    event.preventDefault();
    const label = newItemText.trim();
    if (!label) return;
    updateActive((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          id: `custom-item-${Date.now()}`,
          label,
          plainLabel: label,
          required: newItemRequired,
          group: 'Documents to carry',
          checked: false,
          custom: true,
        },
      ],
    }));
    setNewItemText('');
    setNewItemRequired(true);
  };

  const removeItem = (itemId: string) => {
    updateActive((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== itemId),
    }));
  };

  const resetChecks = () => {
    updateActive((current) => ({
      ...current,
      items: current.items.map((item) => ({ ...item, checked: false })),
    }));
  };

  const deleteSavedChecklist = (id: string) => {
    setSavedList((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
    }
  };

  const buildFormattedShareText = () => {
    if (!activeChecklist) return '';
    const title = plainWords ? activeChecklist.plainTitle : activeChecklist.title;
    const ownerLine = activeChecklist.ownerName ? `For: ${activeChecklist.ownerName}\n` : '';
    const lines = [
      `*${title} — CivicStep Checklist*`,
      `${ownerLine}Department: ${activeChecklist.department}`,
      `Fee: ${activeChecklist.fee} | Time: ${activeChecklist.estimatedTime}`,
      '',
      ...GROUP_ORDER.flatMap((group) => {
        const items = activeChecklist.items.filter((i) => i.group === group);
        if (items.length === 0) return [];
        return [
          `*${group}:*`,
          ...items.map((i) => {
            const label = plainWords ? i.plainLabel : i.label;
            const req = i.required ? ' (Required)' : ' (Optional)';
            return `${i.checked ? '✅' : '⬜'} ${label}${req}`;
          }),
          '',
        ];
      }),
      `Official portal: ${activeChecklist.officialUrl}`,
    ];
    return lines.join('\n');
  };

  const copyChecklist = async () => {
    if (!activeChecklist) return;
    try {
      await navigator.clipboard.writeText(buildFormattedShareText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (activeChecklist) {
    const totalCount = activeChecklist.items.length;
    const readyCount = activeChecklist.items.filter((i) => i.checked).length;
    const requiredTotal = activeChecklist.items.filter((i) => i.required).length;
    const requiredReady = activeChecklist.items.filter((i) => i.required && i.checked).length;
    const progressPct = totalCount > 0 ? Math.round((readyCount / totalCount) * 100) : 0;
    const allRequiredReady = requiredTotal > 0 && requiredReady === requiredTotal;

    const displayTitle = plainWords ? activeChecklist.plainTitle : activeChecklist.title;
    const displaySummary = plainWords ? activeChecklist.plainSummary : activeChecklist.summary;

    const visibleItems = activeChecklist.items.filter((item) => {
      if (filterMode === 'pending') return !item.checked;
      if (filterMode === 'ready') return item.checked;
      return true;
    });

    const speechText = `${displayTitle}. ${readyCount} of ${totalCount} items ready. ${activeChecklist.items
      .filter((i) => !i.checked)
      .slice(0, 5)
      .map((i) => (plainWords ? i.plainLabel : i.label))
      .join(', ')}`;

    return (
      <div className="space-y-5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => setActiveId(null)}
          >
            All documents
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <ListenButton text={speechText} />
            <Button
              variant="teal"
              size="sm"
              leftIcon={<Share2 className="h-3.5 w-3.5" />}
              onClick={() => setShareOpen(true)}
            >
              Share
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              onClick={copyChecklist}
            >
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={resetChecks}
            >
              Reset
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Printer className="h-3.5 w-3.5" />}
              onClick={() => window.print()}
            >
              Print
            </Button>
          </div>
        </div>

        {/* Summary & Progress Header */}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="navy">{activeChecklist.category}</Badge>
                <Badge tone={allRequiredReady ? 'success' : 'warning'}>
                  {allRequiredReady
                    ? 'All required docs ready'
                    : `${requiredTotal - requiredReady} required remaining`}
                </Badge>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
                {displayTitle}
              </h1>
              <p className="text-xs text-[var(--muted)]">{activeChecklist.department}</p>
              <p className="text-sm text-[var(--muted)] max-w-2xl">{displaySummary}</p>
              {activeChecklist.sourceNote && (
                <p className="max-w-2xl text-[11px] leading-relaxed text-[var(--muted-subtle)]">{activeChecklist.sourceNote}</p>
              )}
            </div>

            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <div className="text-2xl font-bold tabular-nums text-[var(--brand-teal)]">
                {readyCount}/{totalCount}
              </div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--muted-subtle)]">
                items ready ({progressPct}%)
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)] border border-[var(--border)]">
            <motion.div
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-[var(--brand-teal)]"
            />
          </div>

          {/* Metadata Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                {activeChecklist.estimatedTime}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <IndianRupee className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                {activeChecklist.fee}
              </span>
              {familyMembers.length > 0 && (
                <label className="inline-flex items-center gap-1.5 no-print">
                  <Users className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                  <select
                    value={activeChecklist.ownerName ?? ''}
                    onChange={(e) =>
                      updateActive((curr) => ({
                        ...curr,
                        ownerName: e.target.value || undefined,
                      }))
                    }
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text)] cursor-pointer"
                  >
                    <option value="">Assign member...</option>
                    {familyMembers.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name} ({m.relation})
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <a
              href={activeChecklist.officialUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--brand-teal)] hover:underline no-print"
            >
              Official .gov.in portal
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </Card>

        {/* Filter Tabs + Add Custom Item */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 no-print">
          <div className="lg:col-span-5 flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${totalCount})` },
                { id: 'pending', label: `Pending (${totalCount - readyCount})` },
                { id: 'ready', label: `Ready (${readyCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  filterMode === tab.id
                    ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={addCustomItem}
            className="lg:col-span-7 flex flex-wrap sm:flex-nowrap items-center gap-2"
          >
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Add custom item (e.g., Blue pen, Old receipt)..."
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                leftIcon={<Plus className="h-4 w-4" />}
              />
            </div>
            <button
              type="button"
              onClick={() => setNewItemRequired((prev) => !prev)}
              className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                newItemRequired
                  ? 'border-[var(--warning)]/40 bg-[var(--warning-soft)] text-[var(--warning)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
              }`}
              title="Toggle whether this custom item is required"
            >
              {newItemRequired ? 'Required' : 'Optional'}
            </button>
            <Button
              type="submit"
              variant="teal"
              size="sm"
              disabled={!newItemText.trim()}
            >
              Add item
            </Button>
          </form>
        </div>

        {/* Grouped Checklist Items */}
        {visibleItems.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-5 w-5" />}
            title={filterMode === 'pending' ? 'Everything is checked off!' : 'No items match this filter'}
            description={
              filterMode === 'pending'
                ? 'You have completed all items on your checklist.'
                : 'Switch back to All to see your full checklist.'
            }
            action={
              <Button variant="secondary" size="sm" onClick={() => setFilterMode('all')}>
                Show all items
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {GROUP_ORDER.map((group) => {
              const items = visibleItems.filter((item) => item.group === group);
              if (items.length === 0) return null;
              const groupDone = items.filter((i) => i.checked).length;

              return (
                <Card key={group} className="space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
                      {group}
                    </h2>
                    <span className="text-[11px] font-medium tabular-nums text-[var(--muted)]">
                      {groupDone}/{items.length} ready
                    </span>
                  </div>

                  <div className="space-y-2">
                    <AnimatePresence initial={false}>
                      {items.map((item) => {
                        const label = plainWords ? item.plainLabel : item.label;
                        return (
                          <motion.div
                            key={item.id}
                            layout
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.16 }}
                            className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 transition ${
                              item.checked
                                ? 'border-[var(--brand-teal)]/35 bg-[var(--brand-teal-soft)]/45'
                                : 'border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleItem(item.id)}
                              aria-pressed={item.checked}
                              className="flex flex-1 items-start gap-3 text-left cursor-pointer min-w-0"
                            >
                              <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                                  item.checked
                                    ? 'border-[var(--brand-teal)] bg-[var(--brand-teal)] text-white'
                                    : 'border-[var(--border-strong)] bg-[var(--surface)]'
                                }`}
                              >
                                {item.checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                              </span>
                              <div className="min-w-0 space-y-1">
                                <div
                                  className={`text-sm font-medium leading-snug ${
                                    item.checked
                                      ? 'line-through text-[var(--muted)]'
                                      : 'text-[var(--text)]'
                                  }`}
                                >
                                  {label}
                                </div>
                                {item.note && (
                                  <p className="text-xs text-[var(--muted)]">{item.note}</p>
                                )}
                              </div>
                            </button>

                            <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                              {isChecklistLabelInDigiLocker(item.label, digiLockerIds) && (
                                <Badge tone="success">
                                  <span className="inline-flex items-center gap-1">
                                    <ShieldCheck className="h-3 w-3" />
                                    DigiLocker
                                  </span>
                                </Badge>
                              )}
                              <Badge tone={item.checked ? 'teal' : item.required ? 'warning' : 'neutral'}>
                                {item.checked ? 'Ready' : item.required ? 'Required' : 'Optional'}
                              </Badge>
                              {item.custom && (
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.id)}
                                  aria-label={`Remove ${label}`}
                                  className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--danger)] transition cursor-pointer no-print"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Helpful Footer Shortcuts */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 no-print">
          <Card className="flex items-center justify-between gap-3 bg-[var(--brand-teal-soft)]/50 border-[var(--brand-teal)]/25 p-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileSearch className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text)]">Check scan clarity</div>
                <div className="text-[11px] text-[var(--muted)] truncate">Zero-upload DocScan</div>
              </div>
            </div>
            <Link to="/docscan">
              <Button variant="secondary" size="sm">Open</Button>
            </Link>
          </Card>

          <Card className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text)]">DigiLocker ready?</div>
                <div className="text-[11px] text-[var(--muted)] truncate">Skip office visit</div>
              </div>
            </div>
            <Link to="/digilocker">
              <Button variant="secondary" size="sm">Guide</Button>
            </Link>
          </Card>

          <Card className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <MapPin className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text)]">Find a Center</div>
                <div className="text-[11px] text-[var(--muted)] truncate">Maps & timings</div>
              </div>
            </div>
            <Link to="/offices">
              <Button variant="secondary" size="sm">Locate</Button>
            </Link>
          </Card>
        </div>

        {/* WhatsApp / SMS Share Pack Modal */}
        <Modal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          title="Share checklist pack"
          description="Send this ready-to-go checklist and official .gov.in link to family members."
          footer={
            <>
              <Button variant="secondary" size="sm" onClick={() => setShareOpen(false)}>
                Close
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                onClick={copyChecklist}
              >
                {copied ? 'Copied' : 'Copy text'}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={buildWhatsAppShareUrl(buildFormattedShareText())}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] transition"
              >
                <MessageCircle className="h-4 w-4" />
                Share on WhatsApp
              </a>
              <a
                href={buildSmsShareUrl(buildFormattedShareText())}
                className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] hover:border-[var(--brand-teal)] transition"
              >
                <Smartphone className="h-4 w-4 text-[var(--brand-teal)]" />
                Send via SMS
              </a>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
                Message preview
              </div>
              <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-xs font-mono text-[var(--text)]">
                {buildFormattedShareText()}
              </pre>
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Document Checklists</h1>
          <p className="text-sm text-[var(--muted)]">
            Keep your own document checklists together, or start from a government-service template.
          </p>
        </div>
        <Button
          variant="teal"
          leftIcon={<FilePlus2 className="h-4 w-4" />}
          onClick={() => openCreateDocumentModal(query)}
        >
          Create a document
        </Button>
      </div>

      {/* User-created and saved documents always appear first. */}
      <section id="my-documents" className="space-y-3 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold uppercase tracking-wide text-[var(--text)]">
              My Documents
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Documents you created with AI or added from the default checklists.
            </p>
          </div>
          <Badge tone="teal">{savedList.length} saved</Badge>
        </div>

        {savedList.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 px-5 py-8 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]">
              <FolderKanban className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-[var(--text)]">Your documents will appear here</h3>
              <p className="max-w-md text-xs leading-relaxed text-[var(--muted)]">
                Create a checklist for any document with Sarvam AI, or add one of the default government checklists below.
              </p>
            </div>
            <Button variant="teal" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => openCreateDocumentModal(query)}>
              Create your first document
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {savedList.map((saved) => {
              const done = saved.items.filter((item) => item.checked).length;
              const total = saved.items.length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <Card key={saved.id} className="flex flex-col justify-between gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => { setActiveId(saved.id); setFilterMode('all'); }}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <div className="mb-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone="navy">{saved.category}</Badge>
                        {saved.id.startsWith('ai-') && <Badge tone="teal">AI generated</Badge>}
                      </div>
                      <h3 className="truncate text-sm font-bold text-[var(--text)]">
                        {plainWords ? saved.plainTitle : saved.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[var(--muted)]">{saved.department}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedChecklist(saved.id)}
                      aria-label={`Delete ${saved.title}`}
                      className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
                      <span>{done} of {total} items checked</span>
                      <span className="font-semibold tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                      <div className="h-full rounded-full bg-[var(--brand-teal)] transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => { setActiveId(saved.id); setFilterMode('all'); }}
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      Open checklist
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Default documents remain visible below My Documents. */}
      <section id="default-documents" className="space-y-4 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-2 border-t border-[var(--border)] pt-6">
          <div>
            <h2 className="font-display text-lg font-bold uppercase tracking-wide text-[var(--text)]">
              Default Documents
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Ready-made checklists. Add any one to My Documents to track your progress.
            </p>
          </div>
          <Badge tone="navy">{DOCUMENT_CHECKLISTS.length} templates</Badge>
        </div>

        <Card className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-[220px] flex-1">
              <Input
                placeholder="Search a document (e.g. Passport, PAN, e-Shram, Vehicle RC)..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                rightSlot={query ? (
                  <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="rounded-md p-0.5 text-[var(--muted)] hover:text-[var(--text)]">
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : undefined}
              />
            </div>
            {query.trim().length > 1 && (
              <Button variant="teal" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => openCreateDocumentModal(query.trim())}>
                Generate with AI
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">Popular:</span>
            {QUICK_SEARCH_CHIPS.map((chip) => (
              <button key={chip} type="button" onClick={() => setQuery(chip)} className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text)] transition hover:border-[var(--brand-teal)] hover:bg-[var(--brand-teal-soft)] hover:text-[var(--brand-teal)]">
                {chip}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3">
            {CHECKLIST_CATEGORIES.map((cat) => (
              <button key={cat} type="button" onClick={() => setCategory(cat)} className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${category === cat ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]' : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'}`}>
                {cat}
              </button>
            ))}
          </div>
        </Card>

        {filteredTemplates.length === 0 ? (
          <EmptyState
            icon={<ListChecks className="h-5 w-5" />}
            title={query.trim() ? `No default checklist for “${query.trim()}”` : 'No documents in this category'}
            description={query.trim() ? 'Create a document checklist with Sarvam AI. You can add your own items after it is generated.' : 'Choose another category to browse available document checklists.'}
            action={query.trim() ? (
              <Button variant="teal" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => openCreateDocumentModal(query.trim())}>
                Create with AI
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => setCategory('All')}>Show all categories</Button>
            )}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredTemplates.map((tpl) => {
              const title = plainWords ? tpl.plainTitle : tpl.title;
              const summary = plainWords ? tpl.plainSummary : tpl.summary;
              const requiredCount = tpl.items.filter((item) => item.required).length;
              const saved = savedList.find((item) => item.templateId === tpl.id || item.id === tpl.id);
              const savedDone = saved ? saved.items.filter((item) => item.checked).length : 0;
              return (
                <Card key={tpl.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="navy">{tpl.category}</Badge>
                      <span className="text-[11px] font-medium text-[var(--muted-subtle)]">{requiredCount} required items</span>
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[var(--text)]">{title}</h3>
                      <p className="text-xs text-[var(--muted)]">{tpl.department}</p>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--muted)]">{summary}</p>
                  </div>
                  <div className="space-y-3 border-t border-[var(--border)] pt-3">
                    <div className="flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[var(--brand-teal)]" />{tpl.estimatedTime}</span>
                      <span className="inline-flex items-center gap-1"><IndianRupee className="h-3.5 w-3.5 text-[var(--brand-teal)]" />{tpl.fee}</span>
                    </div>
                    {saved && <p className="text-[11px] font-medium text-[var(--brand-teal)]">In My Documents · {savedDone}/{saved.items.length} checked</p>}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Button variant={saved ? 'secondary' : 'teal'} size="sm" leftIcon={<ListChecks className="h-3.5 w-3.5" />} onClick={() => addTemplateToMyDocuments(tpl)}>
                        {saved ? 'Open in My Documents' : 'Add to My Documents'}
                      </Button>
                      <a href={tpl.officialUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]">
                        Official portal <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Application tracker is synced with Supabase backend separately from document creation. */}
      <section className="space-y-3 border-t border-[var(--border)] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text)]">My Applications &amp; Status</h2>
            <p className="text-xs text-[var(--muted)]">Track submitted applications synced to your CivicStep account.</p>
          </div>
          <Button variant="secondary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setTrackerModalOpen(true)}>
            Add application record
          </Button>
        </div>

        {trackerSuccess && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand-teal)]/35 bg-[var(--brand-teal-soft)] px-4 py-2.5 text-xs text-[var(--text)]"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
              {trackerSuccess}
            </span>
            <button
              type="button"
              onClick={() => setTrackerSuccess(null)}
              className="text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {trackerError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-4 py-2.5 text-xs text-[var(--danger)]"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {trackerError}
            </span>
            <button
              type="button"
              onClick={() => void loadRemoteApplications()}
              className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        {trackerNotice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand-teal)]/35 bg-[var(--brand-teal-soft)] px-4 py-2.5 text-xs text-[var(--text)]">
            <span><strong className="font-semibold">{trackerNotice.title}</strong> added to My Documents. Its checklist starts with every item unchecked.</span>
            <button type="button" onClick={() => { setActiveId(trackerNotice.checklistId); setFilterMode('all'); }} className="font-semibold text-[var(--brand-teal)] hover:underline cursor-pointer">Open checklist →</button>
          </div>
        )}

        {trackerLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-sm text-[var(--muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-teal)]" />
            Loading your applications…
          </div>
        ) : trackerRecords.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="No tracked applications"
            description="Add a submitted government application to keep its reference ID and status right alongside your checklists."
            action={
              <Button
                variant="teal"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setTrackerModalOpen(true)}
              >
                Add application
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {trackerRecords.map((rec) => {
              const meta = STATUS_META[rec.status] ?? STATUS_META.submitted;
              const isBusy = Boolean(busyRecordIds[rec.id]);
              const targetId = getChecklistIdForRecord(rec);
              const entry = savedList.find((item) => item.id === targetId || item.templateId === targetId);
              return (
                <Card key={rec.id} className={`space-y-3 ${isBusy ? 'opacity-70' : ''}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2"><h3 className="font-display text-base font-bold">{rec.serviceTitle}</h3><Badge tone={meta.tone}>{meta.label}</Badge></div>
                      <p className="text-xs text-[var(--muted)]">{rec.department} · Ref: <span className="font-mono text-[var(--text)]">{rec.referenceId}</span></p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-40">
                        <Select
                          aria-label="Update application status"
                          value={rec.status}
                          disabled={isBusy}
                          onChange={(event) => void updateTrackerStatus(rec.id, event.target.value as ApplicationStatus)}
                          options={Object.entries(STATUS_META).map(([value, item]) => ({ value, label: item.label }))}
                        />
                      </div>
                      <button type="button" onClick={() => syncToChecklist(rec)} title={entry ? 'Open checklist in My Documents' : 'Add an unchecked checklist to My Documents'} aria-label={entry ? `Open ${rec.serviceTitle} checklist` : `Add ${rec.serviceTitle} checklist to My Documents`} className={`rounded-xl border p-2.5 transition cursor-pointer ${entry ? 'border-[var(--brand-teal)]/50 bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]' : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--brand-teal)]/40 hover:text-[var(--brand-teal)]'}`}>
                        <ListChecks className="h-4 w-4" />
                      </button>
                      <button type="button" disabled={isBusy} onClick={() => void removeTrackerRecord(rec.id)} aria-label="Delete application record" className="rounded-xl border border-[var(--border)] p-2.5 text-[var(--muted)] transition hover:border-[var(--danger)]/40 hover:text-[var(--danger)] cursor-pointer disabled:opacity-50">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)] tabular-nums">
                    <span>Submitted: {rec.submittedAt}</span>
                    {rec.nextDeadline && <span className="inline-flex items-center gap-1 font-medium text-[var(--warning)]"><Calendar className="h-3.5 w-3.5" />Deadline: {rec.nextDeadline}</span>}
                  </div>
                  {rec.notes && <p className="text-xs text-[var(--muted)]">{rec.notes}</p>}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        open={createDocumentModalOpen}
        onClose={() => { if (!generatingChecklist) setCreateDocumentModalOpen(false); }}
        title="Create a document checklist"
        description="Enter only the document name. Sarvam AI will generate a starter checklist for it."
      >
        <form onSubmit={handleCreateDocumentSubmit} className="space-y-3.5">
          <Input
            label="Document name"
            placeholder="e.g. Encumbrance Certificate"
            value={documentName}
            onChange={(event) => setDocumentName(event.target.value)}
            maxLength={100}
            required
            disabled={generatingChecklist}
            autoFocus
          />
          <p className="text-[11px] leading-relaxed text-[var(--muted)]">The checklist opens with every item unchecked. You can add your own checklist items after it is created.</p>
          {generationError && <p role="alert" className="text-xs text-[var(--danger)]">{generationError}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={() => setCreateDocumentModalOpen(false)} disabled={generatingChecklist}>Cancel</Button>
            <Button type="submit" variant="teal" size="sm" loading={generatingChecklist} disabled={!documentName.trim() || generatingChecklist}>
              {generatingChecklist ? 'Generating with Sarvam...' : 'Generate checklist'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={trackerModalOpen}
        onClose={() => { if (!trackerSaving) setTrackerModalOpen(false); }}
        title="Add Application to My Documents"
        description="Synced securely to your CivicStep account."
      >
        <form onSubmit={(e) => void handleAddTrackerRecord(e)} className="space-y-3.5">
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
            value={trackerNotes}
            onChange={(e) => setTrackerNotes(e.target.value)}
          />
          {trackerError && (
            <p role="alert" className="text-xs font-medium text-[var(--danger)]">
              {trackerError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" disabled={trackerSaving} onClick={() => setTrackerModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="teal" size="sm" loading={trackerSaving}>
              Save record
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
