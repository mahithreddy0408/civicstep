import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_LOCALES } from '@/data/locales';
import type { LocaleCode } from '@/types/civic';
import { Button, Input, Select } from '@/components/ui';
import { AuthBrandPanel } from '@/components/features/AuthBrandPanel';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Delhi',
  'Gujarat',
  'Karnataka',
  'Kerala',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
];

export function SignupPage() {
  const { signup } = useAuth();
  const { t, theme, toggleTheme, locale, setLocale } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [stateName, setStateName] = useState('Telangana');
  const [preferredLocale, setPreferredLocale] = useState<LocaleCode>(locale);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      await signup({
        fullName,
        email,
        password,
        state: stateName,
        preferredLocale,
      });
      setLocale(preferredLocale);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-2 bg-[var(--bg)] text-[var(--text)]">
      <AuthBrandPanel />

      <main className="flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 lg:hidden">
            <img
              src="/civicstep-logo.png"
              alt="CivicStep"
              className="h-9 w-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] object-contain p-1"
            />
            <span className="font-display text-sm font-bold">{t.appName}</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-sm)] space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
                {t.auth.signUp}
              </h2>
              <p className="text-sm text-[var(--muted)]">
                Save your checklists, preferred language, and application progress.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              <Input
                label={t.auth.fullName}
                type="text"
                autoComplete="name"
                placeholder="Aarav Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                leftIcon={<User className="h-4 w-4" />}
              />

              <Input
                label={t.auth.email}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="State / UT"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  options={INDIAN_STATES.map((s) => ({ value: s, label: s }))}
                />
                <Select
                  label={t.languageLabel}
                  value={preferredLocale}
                  onChange={(e) => setPreferredLocale(e.target.value as LocaleCode)}
                  options={SUPPORTED_LOCALES.map((loc) => ({
                    value: loc.code,
                    label: `${loc.nativeName} (${loc.shortLabel})`,
                  }))}
                />
              </div>

              <Input
                label={t.auth.password}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="rounded-md p-1 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
                >
                  {error}
                </div>
              )}

              <Button type="submit" variant="teal" size="lg" loading={loading} className="w-full">
                {t.auth.signUp}
              </Button>
            </form>

            <p className="text-center text-xs text-[var(--muted)]">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[var(--brand-teal)] hover:underline">
                {t.auth.signIn}
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-[var(--muted)]">{t.auth.privacyBadge}</p>
      </main>
    </div>
  );
}
