import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BookOpenText,
  Compass,
  FileSpreadsheet,
  FolderCheck,
  Home,
  LayoutGrid,
  Menu,
  Mic,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Type,
  Users,
  Wifi,
  WifiOff,
  X,
  BarChart3,
  Accessibility,
  LogOut,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LANGUAGES, PERSONAS, UI_COPY, t } from '../../data';
import type { AppRoute } from '../../types/civic';
import { CivicLogo } from '../CivicLogo';
import { PrivacyVaultModal } from './PrivacyVaultModal';

interface NavItem {
  route: AppRoute;
  labelKey: keyof typeof UI_COPY.nav;
  icon: React.FC<{ className?: string }>;
  group: 'primary' | 'tools';
  mobileBar?: boolean;
  mobileShortLabel?: string;
}

const NAV_ITEMS: NavItem[] = [
  { route: 'home', labelKey: 'home', icon: Home, group: 'primary', mobileBar: true },
  { route: 'services', labelKey: 'services', icon: LayoutGrid, group: 'primary', mobileBar: true },
  { route: 'schemes', labelKey: 'schemes', icon: Compass, group: 'primary' },
  { route: 'voice', labelKey: 'voice', icon: Mic, group: 'primary', mobileBar: true, mobileShortLabel: 'Voice' },
  { route: 'scan', labelKey: 'scan', icon: ScanLine, group: 'primary', mobileBar: true, mobileShortLabel: 'Scan' },
  { route: 'office-ready', labelKey: 'office', icon: FolderCheck, group: 'tools', mobileBar: true, mobileShortLabel: 'Ready' },
  { route: 'form-helper', labelKey: 'form', icon: FileSpreadsheet, group: 'tools' },
  { route: 'copilot', labelKey: 'copilot', icon: Users, group: 'tools' },
  { route: 'insights', labelKey: 'insights', icon: BarChart3, group: 'tools' },
];

export interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    lang,
    setLang,
    simpleMode,
    setSimpleMode,
    plainWords,
    setPlainWords,
    route,
    navigate,
    isOnline,
    simulatedOffline,
    setSimulatedOffline,
    setPrivacyModalOpen,
    activePersona,
    applyPersona,
    signOutToOnboarding,
    userName,
    toast,
  } = useApp();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  const isRouteActive = (itemRoute: AppRoute) => {
    if (itemRoute === 'services' && route === 'service-detail') return true;
    return route === itemRoute;
  };

  const currentPersonaObj = PERSONAS.find((p) => p.id === activePersona);

  const handleNavClick = (targetRoute: AppRoute) => {
    navigate(targetRoute);
    setDrawerOpen(false);
  };

  const primaryNav = NAV_ITEMS.filter((i) => i.group === 'primary');
  const toolsNav = NAV_ITEMS.filter((i) => i.group === 'tools');
  const mobileBarItems = NAV_ITEMS.filter((i) => i.mobileBar);

  return (
    <div className="min-h-screen flex bg-[#F6F8F7] text-[#0E2033]">
      {/* Desktop Left Navigation Rail */}
      <aside
        aria-label="Primary navigation"
        className="no-print hidden lg:flex lg:flex-col lg:w-[260px] lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E2E8E5] z-30"
      >
        <div className="px-5 pt-5 pb-4 border-b border-[#E2E8E5]/80">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] rounded-xl cursor-pointer"
          >
            <CivicLogo size="md" showWordmark showTagline />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
          <div>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
              {lang === 'kn' ? 'ಪ್ರಮುಖ ಪ್ರಯಾಣ' : lang === 'hi' ? 'मुख्य यात्रा' : 'Citizen Journey'}
            </p>
            <div className="space-y-1">
              {primaryNav.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.route);
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    aria-current={active ? 'page' : undefined}
                    className={[
                      'w-full civic-touch flex items-center gap-3 px-3 py-2.5 rounded-[12px] text-sm font-semibold transition-all duration-150 cursor-pointer text-left',
                      active
                        ? 'bg-[#0E2A47] text-white shadow-sm'
                        : 'text-[#43566A] hover:bg-[#EEF4F2] hover:text-[#0E2A47]',
                    ].join(' ')}
                  >
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        active ? 'text-[#5EEAD4]' : 'text-[#64748B]'
                      }`}
                    />
                    <span className="truncate">{t(UI_COPY.nav[item.labelKey], lang)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#64748B]">
              {lang === 'kn' ? 'ಸಿದ್ಧತೆ & ಸಂಶೋಧನೆ' : lang === 'hi' ? 'तैयारी व शोध' : 'Prep & Research'}
            </p>
            <div className="space-y-1">
              {toolsNav.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.route);
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    aria-current={active ? 'page' : undefined}
                    className={[
                      'w-full civic-touch flex items-center gap-3 px-3 py-2.5 rounded-[12px] text-sm font-semibold transition-all duration-150 cursor-pointer text-left',
                      active
                        ? 'bg-[#1E6B5C] text-white shadow-sm'
                        : 'text-[#43566A] hover:bg-[#EEF4F2] hover:text-[#0E2A47]',
                    ].join(' ')}
                  >
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        active ? 'text-[#99F6E4]' : 'text-[#64748B]'
                      }`}
                    />
                    <span className="truncate">{t(UI_COPY.nav[item.labelKey], lang)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Bottom Privacy & Persona Switcher Card */}
        <div className="p-3.5 border-t border-[#E2E8E5] space-y-2.5 bg-[#F6F8F7]/70">
          {/* Active user / Persona quick switcher */}
          <div className="rounded-[12px] border border-[#E2E8E5] bg-white p-2.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                  style={{ backgroundColor: currentPersonaObj?.accentColor ?? '#0E2A47' }}
                >
                  {currentPersonaObj
                    ? currentPersonaObj.initials
                    : userName
                      ? userName.slice(0, 2).toUpperCase()
                      : 'G'}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0E2A47] truncate">
                    {currentPersonaObj?.name || userName || t(UI_COPY.nav.guestMode, lang)}
                  </p>
                  <p className="text-[10px] text-[#64748B] truncate">
                    {currentPersonaObj
                      ? t(UI_COPY.nav.activePersona, lang)
                      : 'On-device session'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={signOutToOnboarding}
                title="Switch entry screen"
                aria-label="Return to onboarding screen"
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#EEF4F2] hover:text-[#0E2A47] transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              {PERSONAS.map((persona) => {
                const isSelected = activePersona === persona.id;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => applyPersona(persona.id)}
                    title={`Try ${persona.name} (${persona.preferredLang.toUpperCase()})`}
                    className={[
                      'flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-[#E6F4F0] text-[#1E6B5C] border-[#B7DDD3]'
                        : 'bg-[#F6F8F7] text-[#43566A] border-[#E2E8E5] hover:bg-[#EEF4F2]',
                    ].join(' ')}
                  >
                    {persona.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPrivacyModalOpen(true)}
            className="w-full flex items-center gap-2.5 rounded-[12px] border border-[#BCE3D2] bg-[#E5F5EE]/75 hover:bg-[#D5EEE3] px-3 py-2 text-left transition-colors cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4 text-[#0F7A52] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0E2A47] leading-tight truncate">
                {t(UI_COPY.nav.privacyCenter, lang)}
              </p>
              <p className="text-[10px] text-[#0F7A52] font-medium truncate">
                Zero uploads · Local only
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[260px]">
        {/* Sticky Top Utility Bar */}
        <header className="no-print sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-[#E2E8E5]">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
            {/* Mobile Logo + Menu Trigger */}
            <div className="flex items-center gap-2 lg:hidden min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[#E2E8E5] bg-white text-[#0E2A47] hover:bg-[#EEF4F2] cursor-pointer shrink-0"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('home')}
                aria-label="CivicStep Home"
                className="cursor-pointer shrink-0 flex items-center"
              >
                <span className="sm:hidden">
                  <CivicLogo size="sm" showWordmark={false} />
                </span>
                <span className="hidden sm:inline-flex">
                  <CivicLogo size="sm" showWordmark />
                </span>
              </button>
            </div>

            {/* Desktop Context Title / Quick Nav */}
            <div className="hidden lg:flex items-center gap-2 text-xs text-[#64748B] min-w-0">
              <BookOpenText className="h-4 w-4 text-[#1E6B5C] shrink-0" aria-hidden="true" />
              <span className="truncate font-medium">
                {t(UI_COPY.brand.guidanceNotice, lang)}
              </span>
            </div>

            {/* Utility Controls */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {/* Language Switcher Pill */}
              <div
                role="group"
                aria-label={t(UI_COPY.nav.switchLanguage, lang)}
                className="inline-flex items-center rounded-full border border-[#CBD5D1] bg-[#F6F8F7] p-0.5"
              >
                {LANGUAGES.map((l) => {
                  const selected = lang === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setLang(l.code)}
                      aria-pressed={selected}
                      className={[
                        'px-1.5 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
                        selected
                          ? 'bg-[#0E2A47] text-white shadow-xs'
                          : 'text-[#43566A] hover:text-[#0E2A47]',
                      ].join(' ')}
                    >
                      {l.shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Plain Words Toggle (desktop/tablet) */}
              <button
                type="button"
                onClick={() => setPlainWords(!plainWords)}
                aria-pressed={plainWords}
                title={t(UI_COPY.nav.plainWords, lang)}
                className={[
                  'hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  plainWords
                    ? 'bg-[#E6F4F0] text-[#1E6B5C] border-[#B7DDD3]'
                    : 'bg-white text-[#43566A] border-[#CBD5D1] hover:bg-[#EEF4F2]',
                ].join(' ')}
              >
                <Type className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t(UI_COPY.nav.plainWords, lang)}</span>
              </button>

              {/* Simple Mode Accessibility Toggle */}
              <button
                type="button"
                onClick={() => setSimpleMode(!simpleMode)}
                aria-pressed={simpleMode}
                title={t(UI_COPY.nav.simpleMode, lang)}
                className={[
                  'inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-full border text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  simpleMode
                    ? 'bg-[#0E2A47] text-white border-[#0E2A47] shadow-xs'
                    : 'bg-white text-[#43566A] border-[#CBD5D1] hover:bg-[#EEF4F2]',
                ].join(' ')}
              >
                <Accessibility className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t(UI_COPY.nav.simpleMode, lang)}</span>
              </button>

              {/* Online / Offline Simulator Pill */}
              <button
                type="button"
                onClick={() => setSimulatedOffline(!simulatedOffline)}
                title={
                  simulatedOffline
                    ? 'Simulated offline mode active — click to go online'
                    : 'Click to simulate offline resilience mode'
                }
                aria-pressed={!isOnline}
                className={[
                  'inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-full border text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  isOnline
                    ? 'bg-[#E5F5EE] text-[#0F7A52] border-[#BCE3D2] hover:bg-[#D5EEE3]'
                    : 'bg-[#FEF3E2] text-[#B45309] border-[#F2D199] hover:bg-[#FDE6BF]',
                ].join(' ')}
              >
                {isOnline ? (
                  <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </button>

              {/* Privacy Shield Button */}
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(true)}
                aria-label={t(UI_COPY.nav.privacyCenter, lang)}
                title={t(UI_COPY.nav.privacyCenter, lang)}
                className="h-8 w-8 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-full border border-[#CBD5D1] bg-white text-[#1E6B5C] hover:bg-[#E6F4F0] hover:border-[#B7DDD3] transition-colors cursor-pointer shrink-0"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Calm Amber Offline Banner */}
          <AnimatePresence>
            {!isOnline && (
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden border-t border-[#F2D199] bg-[#FEF3E2]"
                role="status"
                aria-live="polite"
              >
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <div className="flex items-center gap-2 text-[#92400E] min-w-0">
                    <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-bold">{t(UI_COPY.offline.bannerTitle, lang)}:</span>
                    <span className="truncate sm:whitespace-normal">
                      {t(UI_COPY.offline.bannerBody, lang)}
                    </span>
                  </div>
                  {simulatedOffline && (
                    <button
                      type="button"
                      onClick={() => setSimulatedOffline(false)}
                      className="text-xs font-bold underline text-[#92400E] hover:text-[#78350F] cursor-pointer shrink-0"
                    >
                      Go back online
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 lg:pb-10 print-full-width">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E8E5] civic-safe-bottom"
      >
        <div className="grid grid-cols-5 h-16 px-1">
          {mobileBarItems.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.route);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNavClick(item.route)}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer px-1',
                  active ? 'text-[#0E2A47]' : 'text-[#64748B]',
                ].join(' ')}
              >
                <span
                  className={[
                    'px-3 py-1 rounded-full transition-colors',
                    active ? 'bg-[#E6F4F0] text-[#1E6B5C]' : '',
                  ].join(' ')}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className={`text-[10px] leading-tight truncate max-w-full ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.mobileShortLabel ?? t(UI_COPY.nav[item.labelKey], lang)}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="no-print lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.18 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[#0E2A47]/45 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={reducedMotion ? { opacity: 0 } : { x: '-100%' }}
              animate={{ x: 0, opacity: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { x: '-100%' }}
              transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-[290px] max-w-[85vw] bg-white h-full shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between px-4 py-4 border-b border-[#E2E8E5]">
                <CivicLogo size="sm" showWordmark showTagline />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-full text-[#43566A] hover:bg-[#EEF4F2] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
                <div className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = isRouteActive(item.route);
                    return (
                      <button
                        key={item.route}
                        type="button"
                        onClick={() => handleNavClick(item.route)}
                        className={[
                          'w-full civic-touch flex items-center gap-3 px-3 py-2.5 rounded-[12px] text-sm font-semibold transition-colors cursor-pointer text-left',
                          active
                            ? 'bg-[#0E2A47] text-white'
                            : 'text-[#43566A] hover:bg-[#EEF4F2]',
                        ].join(' ')}
                      >
                        <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-[#5EEAD4]' : 'text-[#64748B]'}`} />
                        <span>{t(UI_COPY.nav[item.labelKey], lang)}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Quick Accessibility Toggles */}
                <div className="border-t border-[#E2E8E5] pt-4 space-y-2.5 px-1">
                  <button
                    type="button"
                    onClick={() => setPlainWords(!plainWords)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-[#E2E8E5] bg-[#F6F8F7] text-sm font-semibold text-[#0E2A47] cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Type className="h-4 w-4 text-[#1E6B5C]" />
                      {t(UI_COPY.nav.plainWords, lang)}
                    </span>
                    <span className={`text-xs font-bold ${plainWords ? 'text-[#0F7A52]' : 'text-[#64748B]'}`}>
                      {plainWords ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSimpleMode(!simpleMode)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-[#E2E8E5] bg-[#F6F8F7] text-sm font-semibold text-[#0E2A47] cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Accessibility className="h-4 w-4 text-[#1E6B5C]" />
                      {t(UI_COPY.nav.simpleMode, lang)}
                    </span>
                    <span className={`text-xs font-bold ${simpleMode ? 'text-[#0F7A52]' : 'text-[#64748B]'}`}>
                      {simpleMode ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>

                {/* Personas inside mobile drawer */}
                <div className="border-t border-[#E2E8E5] pt-4 px-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-2 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#1E6B5C]" />
                    {t(UI_COPY.home.personasTitle, lang)}
                  </p>
                  <div className="space-y-1.5">
                    {PERSONAS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          applyPersona(p.id);
                          setDrawerOpen(false);
                        }}
                        className={[
                          'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left cursor-pointer',
                          activePersona === p.id
                            ? 'bg-[#E6F4F0] border-[#B7DDD3]'
                            : 'bg-white border-[#E2E8E5]',
                        ].join(' ')}
                      >
                        <span
                          className="h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                          style={{ backgroundColor: p.accentColor }}
                        >
                          {p.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0E2A47] truncate">{p.name}</p>
                          <p className="text-[10px] text-[#64748B] truncate">{p.preferredLang.toUpperCase()} · {t(p.role, lang)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3.5 border-t border-[#E2E8E5] space-y-2 bg-[#F6F8F7]">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setPrivacyModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-[#E5F5EE] border border-[#BCE3D2] text-xs font-bold text-[#0F7A52] cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {t(UI_COPY.nav.privacyCenter, lang)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    signOutToOnboarding();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#43566A] hover:bg-[#EEF4F2] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Return to welcome screen
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Accessible Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            role="status"
            aria-live="polite"
            className={[
              'no-print fixed z-50 left-4 right-4 sm:left-auto sm:right-6 bottom-20 lg:bottom-6 sm:max-w-sm',
              'rounded-[14px] px-4 py-3 shadow-[0_12px_30px_rgba(14,42,71,0.22)] border text-sm font-semibold flex items-center gap-2.5',
              toast.tone === 'success'
                ? 'bg-[#0E2A47] text-white border-[#1E6B5C]'
                : toast.tone === 'warning'
                  ? 'bg-[#FEF3E2] text-[#92400E] border-[#F2D199]'
                  : toast.tone === 'error'
                    ? 'bg-[#B91C1C] text-white border-[#991B1B]'
                    : 'bg-[#0E2A47] text-white border-[#163B63]',
            ].join(' ')}
          >
            <span
              className={[
                'h-2 w-2 rounded-full shrink-0',
                toast.tone === 'success'
                  ? 'bg-[#5EEAD4]'
                  : toast.tone === 'warning'
                    ? 'bg-[#B45309]'
                    : toast.tone === 'error'
                      ? 'bg-[#FCA5A5]'
                      : 'bg-[#5EEAD4]',
              ].join(' ')}
            />
            <span className="leading-snug">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Privacy Vault Modal */}
      <PrivacyVaultModal />
    </div>
  );
};

export default AppShell;
