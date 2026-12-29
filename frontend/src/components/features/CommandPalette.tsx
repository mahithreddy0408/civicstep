import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckSquare,
  FileSearch,
  FileText,
  Home,
  LayoutGrid,
  ListChecks,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { DOCUMENT_CHECKLISTS } from '@/data/checklistData';
import { OFFICE_TYPES } from '@/data/citizenHubData';

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  group: 'Pages' | 'Checklists' | 'Centers';
  to: string;
  icon: LucideIcon;
  keywords: string;
}

const STATIC_ITEMS: CommandItem[] = [
  { id: 'p-home', title: 'Home', subtitle: 'AI Co-Pilot & quick hub', group: 'Pages', to: '/', icon: Home, keywords: 'home copilot ask start' },
  { id: 'p-services', title: 'Public Services', subtitle: 'Fees, timelines, official links', group: 'Pages', to: '/services', icon: LayoutGrid, keywords: 'services directory guides' },
  { id: 'p-form', title: 'Form Helper', subtitle: 'Plain explanations for form fields', group: 'Pages', to: '/form-helper', icon: FileText, keywords: 'form helper ifsc ews vid' },
  { id: 'p-checklist', title: 'Checklist', subtitle: 'Prepare & share document lists', group: 'Pages', to: '/checklist', icon: CheckSquare, keywords: 'checklist documents carry' },
  { id: 'p-mydocs', title: 'My Documents', subtitle: 'Saved checklists & application status tracker', group: 'Pages', to: '/checklist?tab=my-documents', icon: ListChecks, keywords: 'my documents tracker status application saved' },
  { id: 'p-docscan', title: 'DocScan', subtitle: 'Zero-upload local clarity check', group: 'Pages', to: '/docscan', icon: FileSearch, keywords: 'docscan scan blur photo' },
  { id: 'p-digi', title: 'DigiLocker Guide', subtitle: 'Instant digital vs office visit', group: 'Pages', to: '/digilocker', icon: ShieldCheck, keywords: 'digilocker wallet online' },
  { id: 'p-renewals', title: 'Expiry & Renewals', subtitle: 'Track renewal dates locally', group: 'Pages', to: '/renewals', icon: CalendarClock, keywords: 'expiry renewal alert date' },
  { id: 'p-family', title: 'Family Profiles', subtitle: 'Household members & tags', group: 'Pages', to: '/family', icon: Users, keywords: 'family profile member parent child' },
  { id: 'p-offices', title: 'Find a Center', subtitle: 'Nearest offices & Google Maps', group: 'Pages', to: '/offices', icon: MapPin, keywords: 'find center office map nearby' },
  { id: 'p-insights', title: 'Insights', subtitle: 'CivicStep usage overview', group: 'Pages', to: '/insights', icon: BarChart3, keywords: 'insights overview stats' },
];

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const allItems = useMemo<CommandItem[]>(() => {
    const checklists: CommandItem[] = DOCUMENT_CHECKLISTS.map((tpl) => ({
      id: `chk-${tpl.id}`,
      title: tpl.title,
      subtitle: `${tpl.department} · ${tpl.fee}`,
      group: 'Checklists',
      to: `/checklist?q=${encodeURIComponent(tpl.title)}`,
      icon: CheckSquare,
      keywords: `${tpl.title} ${tpl.aliases.join(' ')} ${tpl.department}`,
    }));
    const offices: CommandItem[] = OFFICE_TYPES.map((off) => ({
      id: `off-${off.id}`,
      title: off.name,
      subtitle: off.timings,
      group: 'Centers',
      to: '/offices',
      icon: MapPin,
      keywords: `${off.name} ${off.services.join(' ')} ${off.category}`,
    }));
    return [...STATIC_ITEMS, ...checklists, ...offices];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return STATIC_ITEMS;
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [query, allItems]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(filtered.length, 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + Math.max(filtered.length, 1)) % Math.max(filtered.length, 1));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        navigate(filtered[selectedIndex].to);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, selectedIndex, navigate, onClose]);

  const goTo = (to: string) => {
    navigate(to);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Quick search">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--shadow-hero)]"
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any page, document checklist, or center..."
                className="flex-1 bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--muted-subtle)] outline-none focus-visible:!outline-none focus-visible:!shadow-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick search"
                className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                  No matches for “{query}”. Try *Passport*, *DigiLocker*, or *RTO*.
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => goTo(item.to)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                        active
                          ? 'bg-[var(--brand-teal-soft)] text-[var(--brand-navy)] dark:text-[var(--text)]'
                          : 'text-[var(--text)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                            active
                              ? 'border-[var(--brand-teal)]/30 bg-[var(--surface)] text-[var(--brand-teal)]'
                              : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{item.title}</div>
                          <div className="truncate text-[11px] text-[var(--muted)]">{item.subtitle}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
                          {item.group}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[var(--muted-subtle)]" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface-subtle)]/60 px-4 py-2 text-[11px] text-[var(--muted)]">
              <span>Use ↑ ↓ to navigate · Enter to open</span>
              <span>ESC to close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
