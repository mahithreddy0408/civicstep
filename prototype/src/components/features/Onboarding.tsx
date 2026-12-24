import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LANGUAGES, PERSONAS, UI_COPY, t } from '../../data';
import { AudioButton, Badge, Button, Card } from '../ui';
import { CivicLogo } from '../CivicLogo';

export const Onboarding: React.FC = () => {
  const { lang, setLang, completeOnboarding, applyPersona, showToast } = useApp();
  const reducedMotion = useReducedMotion();

  const [showOtpPanel, setShowOtpPanel] = useState(false);
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');

  const handleGuestEnter = () => {
    completeOnboarding({ mode: 'guest', lang });
    showToast(
      lang === 'kn'
        ? 'ಅತಿಥಿಯಾಗಿ ಪ್ರವೇಶಿಸಿದ್ದೀರಿ — ಎಲ್ಲಾ ಮಾಹಿತಿ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತದೆ.'
        : lang === 'hi'
          ? 'अतिथि के रूप में प्रवेश — सारी जानकारी इसी डिवाइस पर रहेगी।'
          : 'Welcome! Exploring as Guest — everything stays on this device.',
      'success'
    );
  };

  const handleCoPilotEnter = () => {
    completeOnboarding({ mode: 'copilot', lang });
  };

  const handleSendOtp = () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setOtpError(
        lang === 'kn'
          ? 'ದಯವಿಟ್ಟು 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.'
          : lang === 'hi'
            ? 'कृपया 10 अंकों का मोबाइल नंबर लिखें।'
            : 'Please enter a 10-digit mobile number (demo only).'
      );
      return;
    }
    setOtpError('');
    setOtpSent(true);
    setOtp('123456');
    showToast('Demo OTP ready: 123456 (no real SMS sent)', 'info');
  };

  const handleVerifyOtp = () => {
    if (otp.trim() !== '123456') {
      setOtpError('Use demo OTP 123456 to continue.');
      return;
    }
    setOtpError('');
    completeOnboarding({
      mode: 'otp',
      name: phone.trim() ? `Citizen (${phone.slice(-4)})` : 'Verified Guest',
      lang,
    });
    showToast('Signed in via Demo OTP (local session only).', 'success');
  };

  const introSpeechText = `${t(UI_COPY.brand.name, lang)}. ${t(UI_COPY.brand.tagline, lang)}. ${t(UI_COPY.onboarding.welcomeSubtitle, lang)}`;

  return (
    <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Hero Column */}
        <motion.section
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 rounded-[24px] bg-[#0E2A47] text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden shadow-[0_20px_50px_rgba(14,42,71,0.18)]"
        >
          {/* Subtle architectural civic grid glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#0D9488]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-16 h-60 w-60 rounded-full bg-[#5EEAD4]/10 blur-3xl"
          />

          <div className="relative z-10 space-y-6">
            <div className="flex items-start justify-between gap-3">
              <CivicLogo size="lg" showWordmark showTagline inverted />
              <AudioButton
                text={introSpeechText}
                lang={lang}
                size="sm"
                className="bg-white/10 text-[#99F6E4] border-white/20 hover:bg-white/20"
              />
            </div>

            <div className="space-y-3 pt-2">
              <Badge
                variant="teal"
                size="sm"
                dot
                className="bg-white/10 text-[#99F6E4] border-white/20"
              >
                {t(UI_COPY.onboarding.noForcedLoginBadge, lang)}
              </Badge>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-[1.14] text-white tracking-tight">
                {t(UI_COPY.onboarding.welcomeTitle, lang)}
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-md">
                {t(UI_COPY.onboarding.welcomeSubtitle, lang)}
              </p>
            </div>
          </div>

          {/* Key Trust Stats Strip */}
          <div className="relative z-10 mt-8 pt-6 border-t border-white/15 grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-[14px] bg-white/8 border border-white/12 p-3">
              <p className="font-display text-xl sm:text-2xl font-extrabold text-[#5EEAD4] tabular-nums-civic">
                91%
              </p>
              <p className="text-[11px] sm:text-xs text-white/75 mt-0.5 leading-snug">
                faced difficulty in our survey
              </p>
            </div>
            <div className="rounded-[14px] bg-white/8 border border-white/12 p-3">
              <div className="flex items-center gap-1.5 text-[#5EEAD4]">
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span className="font-display text-base sm:text-lg font-extrabold">100%</span>
              </div>
              <p className="text-[11px] sm:text-xs text-white/75 mt-1 leading-snug">
                local-first privacy
              </p>
            </div>
            <div className="rounded-[14px] bg-white/8 border border-white/12 p-3">
              <div className="flex items-center gap-1.5 text-[#5EEAD4]">
                <WifiOff className="h-4 w-4" aria-hidden="true" />
                <span className="font-display text-base sm:text-lg font-extrabold">Ready</span>
              </div>
              <p className="text-[11px] sm:text-xs text-white/75 mt-1 leading-snug">
                works offline anytime
              </p>
            </div>
          </div>
        </motion.section>

        {/* Right Citizen Entry Card */}
        <motion.section
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.44, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 flex flex-col justify-center"
        >
          <Card padding="lg" className="rounded-[24px] shadow-[0_14px_38px_rgba(14,42,71,0.08)] space-y-6">
            {/* Step 1: Big Language Selection Pills */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#64748B]">
                Step 1 · {t(UI_COPY.onboarding.chooseLanguage, lang)}
              </p>
              <div
                role="radiogroup"
                aria-label={t(UI_COPY.onboarding.chooseLanguage, lang)}
                className="grid grid-cols-3 gap-2.5"
              >
                {LANGUAGES.map((item) => {
                  const selected = lang === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setLang(item.code)}
                      className={[
                        'civic-touch rounded-[14px] border px-3 py-3 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5',
                        selected
                          ? 'bg-[#0E2A47] text-white border-[#0E2A47] shadow-sm'
                          : 'bg-[#F6F8F7] text-[#0E2033] border-[#D7E2DE] hover:bg-[#EEF4F2] hover:border-[#9FB6AE]',
                      ].join(' ')}
                    >
                      <span className="text-base sm:text-lg font-extrabold leading-tight">
                        {item.nativeName}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wide ${
                          selected ? 'text-[#5EEAD4]' : 'text-[#64748B]'
                        }`}
                      >
                        {item.englishName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Effortless CTA: Guest Entry */}
            <div className="space-y-3">
              <Button
                variant="teal"
                size="lg"
                fullWidth
                rightIcon={<ArrowRight className="h-5 w-5" />}
                onClick={handleGuestEnter}
                className="min-h-[54px] text-base font-bold rounded-[14px]"
              >
                {t(UI_COPY.onboarding.continueGuest, lang)}
              </Button>
              <p className="text-xs text-[#43566A] text-center leading-relaxed">
                {t(UI_COPY.onboarding.guestHint, lang)}
              </p>
            </div>

            {/* Secondary Entry Options: OTP Demo & Co-Pilot */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  leftIcon={<Smartphone className="h-4 w-4 text-[#1E6B5C]" />}
                  onClick={() => setShowOtpPanel((v) => !v)}
                  className="min-h-[42px]"
                >
                  {t(UI_COPY.onboarding.signInOtp, lang)}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  leftIcon={<Users className="h-4 w-4 text-[#0E2A47]" />}
                  onClick={handleCoPilotEnter}
                  className="min-h-[42px]"
                >
                  {t(UI_COPY.onboarding.haveCoPilotCode, lang)}
                </Button>
              </div>

              <AnimatePresence>
                {showOtpPanel && (
                  <motion.div
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-1 rounded-[14px] border border-[#B7DDD3] bg-[#E6F4F0]/55 p-4 space-y-3">
                      <p className="text-xs font-medium text-[#1E6B5C] flex items-start gap-2">
                        <KeyRound className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{t(UI_COPY.onboarding.otpNote, lang)}</span>
                      </p>

                      {!otpSent ? (
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder={t(UI_COPY.onboarding.phonePlaceholder, lang)}
                            className="flex-1 h-10 px-3 rounded-xl border border-[#CBD5D1] bg-white text-sm text-[#0E2033] focus:outline-none focus:border-[#0D9488]"
                          />
                          <Button variant="primary" size="sm" onClick={handleSendOtp}>
                            {t(UI_COPY.onboarding.sendOtp, lang)}
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            placeholder={t(UI_COPY.onboarding.otpPlaceholder, lang)}
                            className="flex-1 h-10 px-3 rounded-xl border border-[#CBD5D1] bg-white text-sm font-mono tracking-widest text-[#0E2033] focus:outline-none focus:border-[#0D9488]"
                          />
                          <Button variant="teal" size="sm" onClick={handleVerifyOtp}>
                            {t(UI_COPY.onboarding.verifyOtp, lang)}
                          </Button>
                        </div>
                      )}

                      {otpError && (
                        <p className="text-xs font-semibold text-[#B91C1C]">{otpError}</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Privacy Reassurance Line */}
            <div className="flex items-center justify-center gap-2 rounded-xl bg-[#E5F5EE]/80 border border-[#BCE3D2] px-3 py-2 text-xs font-medium text-[#0F7A52]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Zero server uploads · All checklists stay private on your device</span>
            </div>

            {/* Persona Quick-Switcher Row */}
            <div className="pt-3 border-t border-[#E2E8E5] space-y-2.5">
              <p className="text-xs font-bold text-[#43566A] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#1E6B5C]" aria-hidden="true" />
                <span>{t(UI_COPY.onboarding.tryPersona, lang)}</span>
              </p>
              <div className="grid grid-cols-3 gap-2">
                {PERSONAS.map((persona) => (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => applyPersona(persona.id)}
                    className="civic-touch group rounded-[12px] border border-[#E2E8E5] bg-[#F6F8F7] hover:bg-white hover:border-[#9FB6AE] px-2.5 py-2.5 text-left transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                        style={{ backgroundColor: persona.accentColor }}
                      >
                        {persona.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0E2A47] truncate group-hover:text-[#1E6B5C]">
                          {persona.name.split(' ')[0]}
                        </p>
                        <p className="text-[10px] font-bold uppercase text-[#64748B]">
                          {persona.preferredLang}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-1">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0F7A52]" aria-hidden="true" />
                  132 Bengaluru survey responses
                </span>
                <span>Independent guidance app</span>
              </div>
            </div>
          </Card>
        </motion.section>
      </div>
    </div>
  );
};

export default Onboarding;
