import { Globe, Menu, Moon, ShieldAlert, Sun, Wifi, WifiOff } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_LOCALES } from '@/data/locales';
import type { LocaleCode } from '@/types/civic';
import { TogglePill } from '@/components/ui';

export interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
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
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur supports-[backdrop-filter]:bg-[var(--surface)]/80 no-print">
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

          <div className="hidden xl:flex min-w-0 max-w-md items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-medium text-[var(--muted)] border border-[var(--border)]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[var(--brand-teal)]" />
            <span className="truncate">{t.govNotice}</span>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <img
              src="/civicstep-logo.png"
              alt="CivicStep"
              className="h-7 w-7 rounded-lg object-contain bg-[var(--surface-subtle)] border border-[var(--border)] p-0.5"
            />
            <span className="font-display text-sm font-bold text-[var(--text)]">{t.appName}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 11-Language Selector */}
          <label className="relative inline-flex items-center">
            <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--brand-teal)]" />
            <span className="sr-only">{t.languageLabel}</span>
            <select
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

      {/* Compact .gov.in notice on smaller screens */}
      <div className="flex xl:hidden items-center gap-1.5 border-t border-[var(--border)] bg-[var(--surface-subtle)]/70 px-4 py-1 text-[11px] text-[var(--muted)]">
        <ShieldAlert className="h-3 w-3 shrink-0 text-[var(--brand-teal)]" />
        <span className="truncate">{t.govNotice}</span>
      </div>
    </header>
  );
}
