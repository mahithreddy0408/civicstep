import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { authService } from '@/services/authService';
import { useApp } from '@/context/AppContext';
import { Button, Input } from '@/components/ui';
import { AuthBrandPanel } from '@/components/features/AuthBrandPanel';

export function ForgotPasswordPage() {
  const { t } = useApp();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.requestPasswordReset(email);
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-2 bg-[var(--bg)] text-[var(--text)]">
      <AuthBrandPanel />

      <main className="flex flex-col justify-between p-6 sm:p-10">
        <div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {t.auth.signIn}
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-8">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-[var(--shadow-sm)] space-y-5">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
                Reset password
              </h2>
              <p className="text-sm text-[var(--muted)]">
                Enter the email linked to your CivicStep account and we will send reset instructions.
              </p>
            </div>

            {message ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--brand-teal)]/30 bg-[var(--brand-teal-soft)] p-4 text-xs text-[var(--brand-navy)] dark:text-[var(--text)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-teal)]" />
                  <span>{message}</span>
                </div>
                <Link
                  to="/login"
                  className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--brand-navy)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--brand-navy-hover)] transition"
                >
                  Return to {t.auth.signIn}
                </Link>
              </div>
            ) : (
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
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
                  >
                    {error}
                  </div>
                )}
                <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                  Send reset link
                </Button>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-[var(--muted)]">{t.auth.privacyBadge}</p>
      </main>
    </div>
  );
}
