import { Globe, Menu, Moon, PanelLeft, Search, Sun } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_LOCALES } from '@/data/locales';
import type { LocaleCode } from '@/types/civic';
import { BrandLogo } from '@/components/ui';

export interface TopbarProps {
  onOpenMobileMenu: () => void;
  onOpenCommand?: () => void;
  sidebarPinned?: boolean;
  onToggleSidebar?: () => void;
}

export function Topbar({
  onOpenMobileMenu,
  onOpenCommand,
  sidebarPinned,
  onToggleSidebar,
}: TopbarProps) {
  const {
    theme,
    toggleTheme,
    locale,
    setLocale,
    t,
    isOnline,
  } = useApp();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface-chrome)]/95 backdrop-blur supports-[backdrop-filter]:bg-[var(--surface-chrome)]/85 no-print">
      {/* Main toolbar */}
      <div className="flex min-h-[var(--topbar-height)] items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--border-strong)] lg:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title={sidebarPinned ? 'Collapse sidebar (hover to open)' : 'Pin sidebar open'}
              aria-label={sidebarPinned ? 'Collapse sidebar' : 'Pin sidebar open'}
              className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)] transition cursor-pointer"
            >
              <PanelLeft className={`h-4 w-4 ${sidebarPinned ? 'text-[var(--brand-teal)]' : ''}`} />
            </button>
          )}

          {onOpenCommand && (
            <button
              type="button"
              onClick={onOpenCommand}
              className="hidden md:inline-flex h-8 w-56 items-center justify-between gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 text-xs text-[var(--muted)] hover:border-[var(--brand-teal)] hover:text-[var(--text)] transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Search className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                <span>Quick jump...</span>
              </span>
              <kbd className="rounded border border-[var(--border-strong)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--muted-subtle)]">
                Ctrl K
              </kbd>
            </button>
          )}

          <div className="flex items-center gap-2 lg:hidden">
            <BrandLogo size="sm" />
            <span className="font-display text-sm font-bold text-[var(--text)]">{t.appName}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 11-Language Selector */}
          <label className="relative inline-flex items-center">
            <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--brand-teal)]" />
            <span className="sr-only">{t.languageLabel}</span>
            <select
              data-no-translate
              value={locale}
              onChange={(e) => setLocale(e.target.value as LocaleCode)}
              aria-label={t.languageLabel}
              className="h-8 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] pl-8 pr-6 text-xs leading-normal font-medium text-[var(--text)] hover:border-[var(--border-strong)] transition cursor-pointer"
            >
              {SUPPORTED_LOCALES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.nativeName} · {item.shortLabel}
                </option>
              ))}
            </select>
          </label>

          {/* Light / Dark Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] transition cursor-pointer"
          >
            {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">
              {theme === 'light' ? t.darkMode : t.lightMode}
            </span>
          </button>

          {/* Online Glowing Indicator Dot */}
          <div className="relative inline-flex group">
            <button
              type="button"
              role="status"
              aria-label={isOnline ? 'Website is online' : 'Website is offline'}
              title={isOnline ? 'Website is online' : 'Website is offline'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] transition cursor-default"
            >
              <span className="relative flex h-2.5 w-2.5">
                {isOnline && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                    isOnline
                      ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.9)]'
                      : 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.85)]'
                  }`}
                />
              </span>
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full z-40 mt-2 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
            >
              {isOnline ? 'Website is online' : 'Website is offline'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
