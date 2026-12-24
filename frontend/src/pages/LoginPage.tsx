import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Globe, Lock, Mail, Moon, Sun } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { SUPPORTED_LOCALES } from '@/data/locales';
import type { LocaleCode } from '@/types/civic';
import { Button, Input } from '@/components/ui';
import { AuthBrandPanel } from '@/components/features/AuthBrandPanel';

export function LoginPage() {
  const { login } = useAuth();
  const { t, theme, toggleTheme, locale, setLocale } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-2 bg-[var(--bg)] text-[var(--text)]">
      <AuthBrandPanel />

      <main className="flex flex-col justify-between p-6 sm:p-10">
        {/* Top utility row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 lg:hidden">
            <img
              src="/civicstep-logo.png"
              alt="CivicStep"
              className="h-9 w-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] object-contain p-1"
            />
            <span className="font-display text-sm font-bold">{t.appName}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <label className="relative inline-flex items-center">
              <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--brand-teal)]" />
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as LocaleCode)}
                aria-label={t.languageLabel}
                className="h-8 rounded-full border border-[var(--border)] bg-[var(--surface)] pl-8 pr-5 text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                {SUPPORTED_LOCALES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.nativeName} · {item.shortLabel}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="mx-auto my-auto w-full max-w-md py-8">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-sm)] space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
                {t.auth.signIn}
              </h2>
              <p className="text-sm text-[var(--muted)]">
                Continue your saved checklists and application tracker.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label={t.auth.email}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
              />

              <Input
                label={t.auth.password}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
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

              <div className="flex items-center justify-end">
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[var(--brand-teal)] hover:underline"
                >
                  {t.auth.forgotPassword}
                </Link>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
                >
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                {t.auth.signIn}
              </Button>
            </form>

            <p className="text-center text-xs text-[var(--muted)]">
              New to CivicStep?{' '}
              <Link to="/signup" className="font-semibold text-[var(--brand-teal)] hover:underline">
                {t.auth.signUp}
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-[var(--muted)]">{t.auth.privacyBadge}</p>
      </main>
    </div>
  );
}
