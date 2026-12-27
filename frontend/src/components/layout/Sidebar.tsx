import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LogIn,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { BrandLogo } from '@/components/ui';
import { NAV_GROUPS } from './navItems';

export interface SidebarProps {
  onNavigate?: () => void;
  onCloseMobile?: () => void;
  /** When false, renders as compact icon rail (desktop hover-collapsed mode). */
  expanded?: boolean;
  /** Whether the desktop sidebar is pinned open. */
  pinned?: boolean;
  /** Toggle pin/collapse state on desktop. */
  onTogglePin?: () => void;
}

export function Sidebar({
  onNavigate,
  onCloseMobile,
  expanded = true,
  pinned = true,
  onTogglePin,
}: SidebarProps) {
  const { t, simpleMode } = useApp();
  const { user, isAuthenticated, logout } = useAuth();

  const visibleGroups = simpleMode ? NAV_GROUPS.filter((g) => g.key !== 'overview') : NAV_GROUPS;

  const initials = user?.fullName
    ? user.fullName
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('')
    : 'CS';

  return (
    <aside className="flex h-full w-full flex-col border-r border-[var(--border)] bg-[var(--surface-chrome)] overflow-hidden select-none">
      {/* Brand Header */}
      <div
        className={`flex h-[var(--topbar-height)] items-center border-b border-[var(--border)] ${
          expanded ? 'justify-between gap-2 px-4' : 'justify-center px-2'
        }`}
      >
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0 rounded-lg focus-visible:outline-none"
          title={t.appName}
        >
          <BrandLogo size="md" />
          {expanded && (
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold tracking-tight text-[var(--text)]">
                {t.appName}
              </div>
              <div className="truncate text-[11px] text-[var(--muted)]">Public Services Guide</div>
            </div>
          )}
        </NavLink>

        {expanded && onTogglePin && (
          <button
            type="button"
            onClick={onTogglePin}
            title={pinned ? 'Collapse sidebar (hover to open)' : 'Pin sidebar open'}
            aria-label={pinned ? 'Collapse sidebar' : 'Pin sidebar open'}
            className="hidden lg:inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] transition cursor-pointer"
          >
            {pinned ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4 text-[var(--brand-teal)]" />
            )}
          </button>
        )}

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label="Primary navigation"
        className={`flex-1 overflow-y-auto overflow-x-hidden py-4 space-y-5 ${
          expanded ? 'px-3' : 'px-2'
        }`}
      >
        {visibleGroups.map((group) => (
          <div key={group.key} className="space-y-1">
            {expanded ? (
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)] truncate">
                {t.groups[group.key]}
              </div>
            ) : (
              <div className="mx-auto my-1 h-px w-6 bg-[var(--border)]" />
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={onNavigate}
                    title={!expanded ? t.nav[item.labelKey] : undefined}
                    className={({ isActive }) =>
                      `relative flex items-center rounded-xl py-2 text-[13px] font-medium transition-colors ${
                        expanded ? 'gap-2.5 px-2.5' : 'justify-center px-2'
                      } ${
                        isActive
                          ? 'text-[var(--brand-navy)] dark:text-[#f1f5f9]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="sidebarActivePill"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            className="absolute inset-0 rounded-xl bg-[var(--brand-teal-soft)] border border-[var(--brand-teal)]/20"
                          />
                        )}
                        <Icon
                          className={`relative z-10 h-4 w-4 shrink-0 ${
                            isActive ? 'text-[var(--brand-teal)]' : 'text-[var(--muted-subtle)]'
                          }`}
                        />
                        {expanded && (
                          <span className="relative z-10 truncate">{t.nav[item.labelKey]}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User Card + Privacy Badge */}
      <div className="space-y-2.5 border-t border-[var(--border)] p-3">
        {expanded && (
          <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--brand-teal-soft)]/70 px-3 py-2 text-[11px] leading-snug text-[var(--brand-navy)] dark:text-[var(--text)]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand-teal)]" />
            <span>{t.auth.privacyBadge}</span>
          </div>
        )}

        {isAuthenticated && user ? (
          expanded ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand-navy)] text-[11px] font-bold text-white">
                  {initials}
                </div>
                <div className="min-w-0" data-no-translate>
                  <div className="truncate text-xs font-semibold text-[var(--text)]">
                    {user.fullName}
                  </div>
                  <div className="truncate text-[11px] text-[var(--muted)]">{user.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                title={t.auth.signOut}
                aria-label={t.auth.signOut}
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--danger)] transition cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex justify-center" title={user.fullName}>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--brand-navy)] text-[11px] font-bold text-white">
                {initials}
              </div>
            </div>
          )
        ) : (
          <NavLink
            to="/login"
            onClick={onNavigate}
            title={!expanded ? t.auth.signIn : undefined}
            className={`flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-navy)] py-2 text-xs font-semibold text-white hover:bg-[var(--brand-navy-hover)] transition ${
              expanded ? 'px-3' : 'px-2'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            {expanded && <span>{t.auth.signIn}</span>}
          </NavLink>
        )}
      </div>
    </aside>
  );
}
