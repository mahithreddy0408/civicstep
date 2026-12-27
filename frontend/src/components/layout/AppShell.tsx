import { useEffect, useState, type ReactNode } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileDrawer } from './MobileDrawer';
import { CommandPalette } from '@/components/features/CommandPalette';

const SIDEBAR_PIN_KEY = 'civicstep_sidebar_pinned_v1';

export interface AppShellProps {
  children?: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pinned, setPinned] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_PIN_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [hovered, setHovered] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_PIN_KEY, String(pinned));
    } catch {
      // ignore storage errors
    }
  }, [pinned]);

  const expanded = pinned || hovered;

  const togglePin = () => {
    setPinned((prev) => {
      const next = !prev;
      if (!next) setHovered(false);
      return next;
    });
  };

  return (
    <div className="min-h-dvh text-[var(--text)] flex">
      {/* Desktop Collapsible / Hover-to-Expand Sidebar */}
      <div
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out no-print ${
          pinned ? 'w-[var(--sidebar-width)]' : 'w-[68px]'
        }`}
      >
        <div
          onMouseEnter={() => {
            if (!pinned) setHovered(true);
          }}
          onMouseLeave={() => {
            if (!pinned) setHovered(false);
          }}
          className={`fixed inset-y-0 left-0 z-40 h-dvh transition-[width,box-shadow] duration-200 ease-out ${
            expanded
              ? 'w-[var(--sidebar-width)] shadow-[var(--shadow-md)]'
              : 'w-[68px]'
          } ${pinned ? 'shadow-none' : ''}`}
        >
          <Sidebar expanded={expanded} pinned={pinned} onTogglePin={togglePin} />
        </div>
      </div>

      {/* Mobile Drawer */}
      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenCommand={() => setCommandOpen(true)}
          sidebarPinned={pinned}
          onToggleSidebar={togglePin}
        />
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-full max-w-6xl"
            >
              {children ?? <Outlet />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  );
}
