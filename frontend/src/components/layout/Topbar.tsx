import { Globe, Menu, Moon, PanelLeft, Search, Sun, Wifi, WifiOff } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_LOCALES } from '@/data/locales';
import type { LocaleCode } from '@/types/civic';
import { BrandLogo, TogglePill } from '@/components/ui';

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
    plainWords,
    togglePlainWords,
    simpleMode,
    toggleSimpleMode,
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

          {/* Plain Words & Simple Mode */}
          <TogglePill
            active={plainWords}
            onClick={togglePlainWords}
            label={t.plainWords}
          />
          <span className="hidden sm:inline-flex">
            <TogglePill
              active={simpleMode}
              onClick={toggleSimpleMode}
              label={t.simpleMode}
            />
          </span>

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

          {/* Online Pill */}
          <span
            className={`hidden md:inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium ${
              isOnline
                ? 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
                : 'bg-[var(--danger-soft)] text-[var(--danger)]'
            }`}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            <span>{isOnline ? t.online : t.offline}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
