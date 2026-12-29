/**
 * CivicStep API Client
 * Reads VITE_API_URL (or VITE_API_BASE_URL), attaches genuine Supabase Bearer tokens,
 * and handles HTTP 401 by refreshing the session once and retrying.
 */

const TOKEN_STORAGE_KEY = 'civicstep_auth_token';

type RefreshHandler = () => Promise<string | null>;
let unauthorizedRefreshHandler: RefreshHandler | null = null;

export function setUnauthorizedRefreshHandler(handler: RefreshHandler | null): void {
  unauthorizedRefreshHandler = handler;
}

export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '';
  return raw.replace(/\/+$/, '');
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  /** Internal flag to prevent infinite 401 refresh loops */
  _retried?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError('API base URL is not configured. Set VITE_API_URL in .env.local.', 0);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), options.timeoutMs ?? 12_000);

  const headers = new Headers(options.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  const token = getStoredToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    body = JSON.stringify(options.body);
  }

  const { _retried = false, ...fetchInit } = options;

  try {
    const response = await fetch(`${baseUrl}${path.startsWith('/') ? path : `/${path}`}`, {
      ...fetchInit,
      headers,
      body,
      signal: controller.signal,
    });

    if (response.status === 401 && !_retried && unauthorizedRefreshHandler) {
      window.clearTimeout(timeoutId);
      const nextToken = await unauthorizedRefreshHandler();
      if (nextToken) {
        const retryHeaders = new Headers(options.headers);
        retryHeaders.set('Authorization', `Bearer ${nextToken}`);
        return apiRequest<T>(path, {
          ...options,
          headers: retryHeaders,
          _retried: true,
        });
      }
      throw new ApiError('Your session has expired. Please sign in again.', 401);
    }

    const isJson = response.headers.get('content-type')?.includes('application/json');
    const payload = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const msg =
        typeof payload === 'object' && payload && 'message' in payload
          ? String((payload as { message: unknown }).message)
          : `Request failed with status ${response.status}`;
      throw new ApiError(msg, response.status, payload);
    }

    return payload as T;
  } catch (err) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'name' in err &&
      (err as { name?: unknown }).name === 'AbortError'
    ) {
      throw new ApiError('Request timed out or was cancelled. Please try again.', 0);
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
