import type { AuthSession, LoginCredentials, SignupPayload, User } from '@/types/civic';
import { DEFAULT_LOCALE } from '@/data/locales';
import { ApiError, apiRequest, getApiBaseUrl, setStoredToken } from './api';

function shouldFallbackToLocalAuth(err: unknown): boolean {
  return err instanceof TypeError || (err instanceof ApiError && err.status === 404);
}

const SESSION_KEY = 'civicstep_auth_session';
const USERS_KEY = 'civicstep_local_users';

interface StoredLocalUser extends User {
  passwordHash: string;
}

function simpleHash(input: string): string {
  // Lightweight dev-only digest for local fallback accounts (never used when remote auth is active)
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `local_${(hash >>> 0).toString(16)}`;
}

function readLocalUsers(): StoredLocalUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredLocalUser[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: StoredLocalUser[]): void {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function saveSession(session: AuthSession | null): void {
  if (session) {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setStoredToken(session.token);
  } else {
    window.localStorage.removeItem(SESSION_KEY);
    setStoredToken(null);
  }
}

function makeLocalSession(user: User): AuthSession {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  return {
    user,
    token: `dev-jwt-${user.id}-${Date.now().toString(36)}`,
    expiresAt,
    mode: 'local',
  };
}

export const authService = {
  async getSession(): Promise<AuthSession | null> {
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthSession;
      if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
        saveSession(null);
        return null;
      }
      return parsed;
    } catch {
      saveSession(null);
      return null;
    }
  },

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const email = credentials.email.trim().toLowerCase();
    if (!email || !credentials.password) {
      throw new Error('Please enter both email and password.');
    }

    if (getApiBaseUrl()) {
      try {
        const session = await apiRequest<AuthSession>('/api/auth/login', {
          method: 'POST',
          body: { email, password: credentials.password },
        });
        const normalized: AuthSession = { ...session, mode: 'remote' };
        saveSession(normalized);
        return normalized;
      } catch (err) {
        // Fall through to local dev auth if the remote server is unreachable or /api/auth/* is not implemented yet
        if (!shouldFallbackToLocalAuth(err)) {
          throw err;
        }
      }
    }

    const users = readLocalUsers();
    const match = users.find((u) => u.email === email);
    if (!match || match.passwordHash !== simpleHash(credentials.password)) {
      throw new Error('Invalid email or password. Create an account if you are new.');
    }

    const { passwordHash: _ignored, ...safeUser } = match;
    const session = makeLocalSession(safeUser);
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

    if (getApiBaseUrl()) {
      try {
        const session = await apiRequest<AuthSession>('/api/auth/signup', {
          method: 'POST',
          body: {
            fullName,
            email,
            password: payload.password,
            phone: payload.phone,
            state: payload.state,
            preferredLocale: payload.preferredLocale ?? DEFAULT_LOCALE,
          },
        });
        const normalized: AuthSession = { ...session, mode: 'remote' };
        saveSession(normalized);
        return normalized;
      } catch (err) {
        if (!shouldFallbackToLocalAuth(err)) {
          throw err;
        }
      }
    }

    const users = readLocalUsers();
    if (users.some((u) => u.email === email)) {
      throw new Error('An account with this email already exists.');
    }

    const newUser: StoredLocalUser = {
      id: `usr_${Date.now().toString(36)}`,
      fullName,
      email,
      phone: payload.phone?.trim() || undefined,
      state: payload.state?.trim() || undefined,
      preferredLocale: payload.preferredLocale ?? DEFAULT_LOCALE,
      role: 'citizen',
      createdAt: new Date().toISOString(),
      passwordHash: simpleHash(payload.password),
    };

    writeLocalUsers([...users, newUser]);
    const { passwordHash: _ignored, ...safeUser } = newUser;
    const session = makeLocalSession(safeUser);
    saveSession(session);
    return session;
  },

  async requestPasswordReset(email: string): Promise<{ ok: boolean; message: string }> {
    const normalized = email.trim().toLowerCase();
    if (!normalized.includes('@')) {
      throw new Error('Enter a valid email address.');
    }

    if (getApiBaseUrl()) {
      try {
        return await apiRequest<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: { email: normalized },
        });
      } catch (err) {
        if (!shouldFallbackToLocalAuth(err)) throw err;
      }
    }

    return {
      ok: true,
      message: `If an account exists for ${normalized}, password reset instructions have been sent.`,
    };
  },

  async logout(): Promise<void> {
    if (getApiBaseUrl()) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      } catch {
        // Always clear local session even if remote logout fails
      }
    }
    saveSession(null);
  },
};
