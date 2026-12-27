import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, LogOut, ShieldCheck, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { BrandLogo } from '@/components/ui';
import { NAV_GROUPS } from './navItems';

export interface SidebarProps {
  onNavigate?: () => void;
  onCloseMobile?: () => void;
}

export function Sidebar({ onNavigate, onCloseMobile }: SidebarProps) {
  const { t, simpleMode } = useApp();
  const { user, isAuthenticated, logout } = useAuth();

  const visibleGroups = simpleMode ? NAV_GROUPS.filter((g) => g.key !== 'admin') : NAV_GROUPS;

  const initials = user?.fullName
    ? user.fullName
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('')
    : 'CS';

  return (
    <aside className="flex h-full w-full flex-col border-r border-[var(--border)] bg-[var(--surface)]">
      {/* Brand Header */}
      <div className="flex h-[var(--topbar-height)] items-center justify-between gap-2 border-b border-[var(--border)] px-4">
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0 rounded-lg focus-visible:outline-none"
        >
          <BrandLogo size="md" />
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-bold tracking-tight text-[var(--text)]">
              {t.appName}
            </div>
            <div className="truncate text-[11px] text-[var(--muted)]">Public Services Guide</div>
          </div>
        </NavLink>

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
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.key} className="space-y-1">
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-subtle)]">
              {t.groups[group.key]}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors ${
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
                        <span className="relative z-10 truncate">{t.nav[item.labelKey]}</span>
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
        <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--brand-teal-soft)]/70 px-3 py-2 text-[11px] leading-snug text-[var(--brand-navy)] dark:text-[var(--text)]">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand-teal)]" />
          <span>{t.auth.privacyBadge}</span>
        </div>

        {isAuthenticated && user ? (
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
          <NavLink
            to="/login"
            onClick={onNavigate}
            className="flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-navy)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-navy-hover)] transition"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>{t.auth.signIn}</span>
          </NavLink>
        )}
      </div>
    </aside>
  );
}
