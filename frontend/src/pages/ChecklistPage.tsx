import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileSearch,
  IndianRupee,
  ListChecks,
  MapPin,
  MessageCircle,
  Plus,
  Printer,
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
  createCustomChecklistTemplate,
  DOCUMENT_CHECKLISTS,
  QUICK_SEARCH_CHIPS,
  type ChecklistItemGroup,
  type DocumentChecklistTemplate,
} from '@/data/checklistData';
import { Badge, Button, Card, EmptyState, Input, ListenButton, Modal } from '@/components/ui';

const STORAGE_KEY = 'civicstep_saved_checklists_v1';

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
    updatedAt: new Date().toISOString(),
    items: tpl.items.map((item) => ({
      ...item,
      checked: false,
    })),
  };
}

export function ChecklistPage() {
  const { plainWords } = useApp();
  const [searchParams] = useSearchParams();
  const [savedList, setSavedList] = useState<SavedChecklist[]>(loadSavedChecklists);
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
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedList));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedList]);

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

  const openTemplate = (tpl: DocumentChecklistTemplate) => {
    setSavedList((prev) => {
      const existing = prev.find((c) => c.templateId === tpl.id);
      if (existing) {
        return prev;
      }
      return [buildSavedFromTemplate(tpl), ...prev];
    });
    const existing = savedList.find((c) => c.templateId === tpl.id);
    setActiveId(existing ? existing.id : tpl.id);
    setFilterMode('all');
    setCopied(false);
  };

  const createCustomChecklist = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const tpl = createCustomChecklistTemplate(clean);
    const created = buildSavedFromTemplate(tpl);
    setSavedList((prev) => [created, ...prev]);
    setActiveId(created.id);
    setFilterMode('all');
    setQuery('');
    setCopied(false);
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
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Document Checklist</h1>
          <p className="text-sm text-[var(--muted)]">
            Search any government document or service to prepare your step-by-step checklist.
          </p>
        </div>
        <Badge tone="teal">{DOCUMENT_CHECKLISTS.length} templates ready</Badge>
      </div>

      {/* Search Box + Quick Suggestions + Category Filters */}
      <Card className="space-y-4">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <div className="flex-1 min-w-[220px]">
            <Input
              placeholder="Search document (e.g., Passport, Income Certificate, PAN, DL, Ration Card)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              rightSlot={
                query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="rounded-md p-0.5 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : undefined
              }
            />
          </div>
          {query.trim().length > 1 && (
            <Button
              variant="teal"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => createCustomChecklist(query)}
            >
              Custom list
            </Button>
          )}
        </div>

        {/* Quick Pick Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
            Popular:
          </span>
          {QUICK_SEARCH_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setQuery(chip)}
              className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text)] transition hover:border-[var(--brand-teal)] hover:bg-[var(--brand-teal-soft)] hover:text-[var(--brand-teal)] cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3">
          {CHECKLIST_CATEGORIES.map((cat) => (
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

      {/* Saved / In-Progress Checklists */}
      {savedList.length > 0 && !query.trim() && category === 'All' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
              Your saved checklists ({savedList.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedList.map((saved) => {
              const done = saved.items.filter((i) => i.checked).length;
              const total = saved.items.length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <Card
                  key={saved.id}
                  interactive
                  className="flex flex-col justify-between gap-3 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(saved.id);
                        setFilterMode('all');
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="text-sm font-bold text-[var(--text)] truncate">
                        {plainWords ? saved.plainTitle : saved.title}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] truncate">
                        {done}/{total} ready · {pct}%
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedChecklist(saved.id)}
                      aria-label={`Delete ${saved.title}`}
                      className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--danger)] transition cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--brand-teal)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setActiveId(saved.id);
                      setFilterMode('all');
                    }}
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    Resume checklist
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Search Results Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
            {query.trim()
              ? `Matching documents (${filteredTemplates.length})`
              : 'Choose a document to prepare'}
          </h2>
        </div>

        {filteredTemplates.length === 0 ? (
          <EmptyState
            icon={<ListChecks className="h-5 w-5" />}
            title={`No preset checklist for "${query.trim()}"`}
            description="You can still create a custom checklist right now and add the exact documents you need."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="teal"
                  size="sm"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => createCustomChecklist(query)}
                >
                  Create checklist for "{query.trim()}"
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setCategory('All');
                  }}
                >
                  Reset search
                </Button>
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTemplates.map((tpl) => {
              const title = plainWords ? tpl.plainTitle : tpl.title;
              const summary = plainWords ? tpl.plainSummary : tpl.summary;
              const reqCount = tpl.items.filter((i) => i.required).length;
              const saved = savedList.find((s) => s.templateId === tpl.id);
              const savedDone = saved ? saved.items.filter((i) => i.checked).length : 0;

              return (
                <Card key={tpl.id} interactive className="flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="navy">{tpl.category}</Badge>
                        {saved && (
                          <Badge tone="teal">
                            Saved · {savedDone}/{saved.items.length}
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-[var(--muted-subtle)] tabular-nums shrink-0">
                        {reqCount} required
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[var(--text)]">
                        {title}
                      </h3>
                      <p className="text-xs text-[var(--muted)]">{tpl.department}</p>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--muted)]">{summary}</p>
                  </div>

                  <div className="space-y-3 border-t border-[var(--border)] pt-3">
                    <div className="flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                        {tpl.estimatedTime}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <IndianRupee className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                        {tpl.fee}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        variant={saved ? 'teal' : 'primary'}
                        size="sm"
                        leftIcon={<ListChecks className="h-3.5 w-3.5" />}
                        onClick={() => openTemplate(tpl)}
                      >
                        {saved ? 'Open saved checklist' : 'Prepare checklist'}
                      </Button>
                      <a
                        href={tpl.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
                      >
                        .gov.in
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
