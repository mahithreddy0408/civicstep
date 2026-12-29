/**
 * CivicStep Supabase Auth Service
 * Connects directly to Supabase Auth REST API (/auth/v1/*).
 * No fake local auth, no dev-jwt tokens, and no /api/auth/* backend calls.
 */

import type { AuthSession, LocaleCode, LoginCredentials, SignupPayload, User } from '@/types/civic';
import { DEFAULT_LOCALE } from '@/data/locales';
import { setStoredToken, setUnauthorizedRefreshHandler } from './api';

const SESSION_KEY = 'civicstep_auth_session';
const REFRESH_SKEW_MS = 60_000;

interface SupabaseAuthUser {
  id: string;
  email?: string;
  created_at?: string;
  user_metadata?: {
    full_name?: string;
    phone?: string;
    state?: string;
    preferred_locale?: LocaleCode;
  };
}

interface SupabaseAuthResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  expires_at?: number;
  user?: SupabaseAuthUser;
  msg?: string;
  message?: string;
  error_description?: string;
  error_code?: string;
}

type SessionChangeListener = (session: AuthSession | null) => void;
const listeners = new Set<SessionChangeListener>();
let inFlightRefresh: Promise<AuthSession | null> | null = null;
let inFlightCallback: Promise<AuthSession | null> | null = null;

function getAuthRedirectUrl(path = '/'): string | undefined {
  if (typeof window === 'undefined' || !window.location?.origin) {
    return undefined;
  }
  const { protocol, origin } = window.location;
  if (protocol !== 'http:' && protocol !== 'https:') {
    return undefined;
  }
  return new URL(path, origin).toString();
}

function clearAuthHash(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) {
    return;
  }
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
}

function consumeAuthCallbackFromUrl(): Promise<AuthSession | null> | null {
  if (inFlightCallback) {
    return inFlightCallback;
  }
  if (typeof window === 'undefined' || !window.location?.hash) {
    return null;
  }

  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  if (!rawHash) {
    return null;
  }

  const params = new URLSearchParams(rawHash);
  const hasAuthParam =
    params.has('access_token') ||
    params.has('error') ||
    params.has('error_code') ||
    params.has('error_description');
  if (!hasAuthParam) {
    return null;
  }

  const accessToken = params.get('access_token')?.trim() || '';
  const refreshToken = params.get('refresh_token')?.trim() || undefined;
  const expiresInRaw = Number(params.get('expires_in'));
  const expiresAtRaw = Number(params.get('expires_at'));
  const hasError = params.has('error') || params.has('error_code');

  // Remove sensitive auth tokens/error params from the URL bar immediately.
  clearAuthHash();

  if (hasError || !accessToken) {
    return null;
  }

  inFlightCallback = (async () => {
    try {
      const res = await supabaseAuthFetch('user', {
        method: 'GET',
        accessToken,
      });
      const verifiedUser = res.data as unknown as SupabaseAuthUser;
      if (!res.ok || !verifiedUser?.id) {
        return null;
      }

      const session = mapSupabaseSession({
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: Number.isFinite(expiresInRaw) && expiresInRaw > 0 ? expiresInRaw : undefined,
        expires_at: Number.isFinite(expiresAtRaw) && expiresAtRaw > 0 ? expiresAtRaw : undefined,
        user: verifiedUser,
      });
      saveSession(session);
      return session;
    } catch {
      return null;
    } finally {
      inFlightCallback = null;
    }
  })();

  return inFlightCallback;
}

function notifySessionChange(session: AuthSession | null): void {
  for (const listener of listeners) {
    listener(session);
  }
}

export function subscribeToAuthChanges(listener: SessionChangeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSupabaseAuthConfig(): { url: string; anonKey: string } {
  const url = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !anonKey) {
    throw new Error(
      'Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.'
    );
  }
  return { url, anonKey };
}

function readStoredSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.token || !parsed?.user?.id) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveSession(session: AuthSession | null): void {
  try {
    if (session) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      setStoredToken(session.token);
    } else {
      window.localStorage.removeItem(SESSION_KEY);
      setStoredToken(null);
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
  notifySessionChange(session);
}

function mapSupabaseSession(data: SupabaseAuthResponse): AuthSession {
  if (!data.access_token || !data.user?.id) {
    throw new Error('Authentication did not return a valid session.');
  }
  const meta = data.user.user_metadata ?? {};
  const user: User = {
    id: data.user.id,
    email: data.user.email ?? '',
    fullName: meta.full_name || data.user.email || 'Citizen',
    phone: meta.phone,
    state: meta.state,
    preferredLocale: meta.preferred_locale || DEFAULT_LOCALE,
    role: 'citizen',
    createdAt: data.user.created_at || new Date().toISOString(),
  };

  const expiresAtMs = data.expires_at
    ? data.expires_at * 1000
    : Date.now() + (data.expires_in ?? 3600) * 1000;

  return {
    user,
    token: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: new Date(expiresAtMs).toISOString(),
    mode: 'remote',
  };
}

async function supabaseAuthFetch(
  path: string,
  options: { method: string; body?: unknown; accessToken?: string }
): Promise<{ ok: boolean; status: number; data: SupabaseAuthResponse }> {
  const { url, anonKey } = getSupabaseAuthConfig();
  const headers: Record<string, string> = {
    apikey: anonKey,
    Accept: 'application/json',
  };
  if (options.accessToken) {
    headers.Authorization = `Bearer ${options.accessToken}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(`${url}/auth/v1/${path}`, {
      method: options.method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (err) {
    if (isAbortError(err)) {
      throw new Error('Request was cancelled or timed out. Please try again.');
    }
    throw err;
  }

  const data = (await response.json().catch(() => ({}))) as SupabaseAuthResponse;
  return { ok: response.ok, status: response.status, data };
}

function isAbortError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    (err as { name?: unknown }).name === 'AbortError'
  );
}

function isEmailRateLimitError(status: number, data: SupabaseAuthResponse): boolean {
  if (status === 429 || data.error_code === 'over_email_send_rate_limit') {
    return true;
  }
  const msg = `${data.error_description || ''} ${data.msg || ''} ${data.message || ''}`.toLowerCase();
  return msg.includes('email rate limit');
}

function getAuthErrorMessage(data: SupabaseAuthResponse, fallback: string): string {
  return data.error_description || data.msg || data.message || fallback;
}

export const authService = {
  async refreshSession(): Promise<AuthSession | null> {
    if (inFlightRefresh) {
      return inFlightRefresh;
    }

    const current = readStoredSession();
    if (!current?.refreshToken) {
      saveSession(null);
      return null;
    }

    inFlightRefresh = (async () => {
      try {
        const res = await supabaseAuthFetch('token?grant_type=refresh_token', {
          method: 'POST',
          body: { refresh_token: current.refreshToken },
        });
        if (!res.ok || !res.data.access_token) {
          saveSession(null);
          return null;
        }
        const refreshed = mapSupabaseSession(res.data);
        saveSession(refreshed);
        return refreshed;
      } catch {
        saveSession(null);
        return null;
      } finally {
        inFlightRefresh = null;
      }
    })();

    return inFlightRefresh;
  },

  async getSession(): Promise<AuthSession | null> {
    const callbackPromise = consumeAuthCallbackFromUrl();
    if (callbackPromise) {
      return callbackPromise;
    }

    const stored = readStoredSession();
    if (!stored) {
      setStoredToken(null);
      return null;
    }

    const expiresMs = new Date(stored.expiresAt).getTime();
    if (!Number.isFinite(expiresMs) || expiresMs - Date.now() <= REFRESH_SKEW_MS) {
      return this.refreshSession();
    }

    setStoredToken(stored.token);
    return stored;
  },

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const email = credentials.email.trim().toLowerCase();
    if (!email || !credentials.password) {
      throw new Error('Please enter both email and password.');
    }

    const res = await supabaseAuthFetch('token?grant_type=password', {
      method: 'POST',
      body: { email, password: credentials.password },
    });

    if (!res.ok) {
      if (res.data.error_code === 'email_not_confirmed') {
        throw new Error('Please confirm your email first, then sign in.');
      }
      if (res.status === 429) {
        throw new Error('Too many login attempts. Please wait a moment and try again.');
      }
      throw new Error(getAuthErrorMessage(res.data, 'Invalid email or password.'));
    }

    const session = mapSupabaseSession(res.data);
    saveSession(session);
    return session;
  },

  async signup(payload: SignupPayload): Promise<AuthSession> {
    const fullName = payload.fullName.trim();
    const email = payload.email.trim().toLowerCase();

    if (!fullName) throw new Error('Full name is required.');
    if (!email.includes('@')) throw new Error('Enter a valid email address.');
    if (payload.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const redirectTo = getAuthRedirectUrl('/');
    const signupPath = redirectTo
      ? `signup?redirect_to=${encodeURIComponent(redirectTo)}`
      : 'signup';

    const res = await supabaseAuthFetch(signupPath, {
      method: 'POST',
      body: {
        email,
        password: payload.password,
        data: {
          full_name: fullName,
          phone: payload.phone?.trim() || undefined,
          state: payload.state?.trim() || undefined,
          preferred_locale: payload.preferredLocale ?? DEFAULT_LOCALE,
        },
      },
    });

    if (!res.ok) {
      if (isEmailRateLimitError(res.status, res.data)) {
        throw new Error('Email sending limit reached. Please try again later.');
      }
      throw new Error(getAuthErrorMessage(res.data, 'Unable to create account.'));
    }

    if (!res.data.access_token) {
      throw new Error('Account created! Please check your email to confirm, then sign in.');
    }

    const session = mapSupabaseSession(res.data);
    saveSession(session);
    return session;
  },

  async requestPasswordReset(email: string): Promise<{ ok: boolean; message: string }> {
    const normalized = email.trim().toLowerCase();
    if (!normalized.includes('@')) {
      throw new Error('Enter a valid email address.');
    }

    const redirectTo = getAuthRedirectUrl('/');
    const recoverPath = redirectTo
      ? `recover?redirect_to=${encodeURIComponent(redirectTo)}`
      : 'recover';

    const res = await supabaseAuthFetch(recoverPath, {
      method: 'POST',
      body: { email: normalized },
    });

    if (!res.ok) {
      if (isEmailRateLimitError(res.status, res.data)) {
        throw new Error('Email sending limit reached. Please try again later.');
      }
      throw new Error(getAuthErrorMessage(res.data, 'Unable to send password reset email.'));
    }

    return {
      ok: true,
      message: `If an account exists for ${normalized}, password reset instructions have been sent.`,
    };
  },

  async logout(): Promise<void> {
    const current = readStoredSession();
    if (current?.token) {
      try {
        await supabaseAuthFetch('logout', {
          method: 'POST',
          accessToken: current.token,
        });
      } catch {
        // Always clear local session even if network logout fails
      }
    }
    saveSession(null);
  },
};

// Automatically refresh token on backend HTTP 401 and retry once.
setUnauthorizedRefreshHandler(async () => {
  const refreshed = await authService.refreshSession();
  return refreshed?.token ?? null;
});
