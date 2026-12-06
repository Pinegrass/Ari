import {loadLogoutFence, authGeneration, persistAuthToken} from '../lib/authLifecycle';
import { requestSessionRevision } from '../lib/requestSession';
import { measurementEpoch } from '../lib/measurementSession';
import { secureStorage } from '../lib/secureStorage';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { addBreadcrumb } from '../config/sentry';
import {MONEY_CONTRACT} from '../utils/globalLocales';
import {localTokenOwner} from '../lib/sessionIdentity';

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:5000/api';

export class ApiError extends Error {
  // body carries the full parsed response for structured errors (e.g. 409
  // conflict returns {conflict: true, current: Transaction}).
  body: unknown;
  constructor(
    public status: number,
    message: string,
    body?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
    this.body = body;
  }
}

const getToken = async (): Promise<string | null> =>
  await loadLogoutFence() ? null : secureStorage.getItem('ari_token');

// Single in-flight refresh, shared by every concurrent 401. Without this,
// 12 parallel screen-mount fetches all 401 at once trigger 12 refreshes,
// rate-limit the auth endpoint, and likely race with the token write.
let refreshRevision = -1;
let _refreshInFlight: Promise<string | null> | null = null;

function shouldRefreshAfter401(path: string): boolean {
  // Login/register are expected to return 401/4xx for bad credentials and
  // cannot be repaired by refreshing the current session. Other auth routes
  // such as /auth/me are protected API calls and should get the same refresh
  // path as transactions, budgets, etc.
  return path !== '/auth/login' && path !== '/auth/register';
}

async function _refreshAccessToken(revision: number, expectedOwner: string | null): Promise<string | null> {
  if (!expectedOwner) return null;
  if (!isSupabaseConfigured()) return null;
  if (revision !== requestSessionRevision()) return null;
  if (_refreshInFlight && refreshRevision === revision) return _refreshInFlight;
  refreshRevision = revision;

  _refreshInFlight = (async () => {
    try {
      addBreadcrumb('auth', 'apiRequest: refreshing session after 401');
      const generation = authGeneration();
      const { data, error } = await supabase.auth.refreshSession();
      if (error || !data.session || revision !== requestSessionRevision()
          || data.session.user?.id !== expectedOwner || localTokenOwner(data.session.access_token) !== expectedOwner) return null;
      // AuthContext's onAuthStateChange hook also mirrors this, but we also
      // write it here so the immediate retry below sees the new token even
      // if the listener hasn't fired yet.
      await persistAuthToken({generation}, data.session.access_token, expectedOwner, {establishAccount:false});
      return data.session.access_token;
    } catch {
      return null;
    } finally {
      if (refreshRevision === revision) _refreshInFlight = null;
    }
  })();
  return _refreshInFlight;
}

async function _doRequest<T>(
  path: string,
  options: RequestInit,
  tokenOverride: string | null,
): Promise<{ ok: true; data: T } | { ok: false; status: number; message: string; body?: unknown }> {
  const token = tokenOverride;
  if (options.signal?.aborted) return { ok: false, status: 0, message: 'Request cancelled' };
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
    'X-Ari-Money-Contract': MONEY_CONTRACT,
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  } catch {
    // Network failure — DNS, no internet, server unreachable. Surface as
    // status 0 so callers can branch on it (humanizeLoginError checks for 0).
    return { ok: false, status: 0, message: 'Network unavailable' };
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return { ok: false, status: res.status, message: 'Invalid server response' };
  }

  if (!res.ok) {
    const msg =
      typeof json === 'object' &&
      json !== null &&
      'error' in json &&
      typeof (json as { error: unknown }).error === 'string'
        ? (json as { error: string }).error
        : 'Request failed';
    return { ok: false, status: res.status, message: msg, body: json };
  }
  return { ok: true, data: json as T };
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const revision = requestSessionRevision();
  const token = path === '/auth/login' || path === '/auth/register' ? null : await getToken();
  const assertSession = () => {
    if (options.signal?.aborted) throw new ApiError(0, 'Request cancelled');
    if (revision !== requestSessionRevision()) throw new ApiError(409, 'Session changed; retry from the current account.');
  };
  assertSession();
  const epoch = measurementEpoch();
  if (epoch && ((['/transactions','/billing/trial'].includes(path) && options.method === 'POST') || (path === '/planning' && options.method === 'PUT'))) {
    options = {...options, headers: {...(options.headers as Record<string,string>), 'X-Measurement-Consent-Epoch': epoch}};
  }
  let first = await _doRequest<T>(path, options, token);
  assertSession();
  if (first.ok) return first.data;

  // A brief radio/DNS transition should not make safe reads or idempotent
  // mutations fail. Retry exactly once for methods the server can repeat
  // without duplicating financial records. POST is deliberately excluded.
  const method = (options.method ?? 'GET').toUpperCase();
  if (first.status === 0 && path !== '/auth/account' && ['GET', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    assertSession();
    first = await _doRequest<T>(path, options, token);
    assertSession();
    if (first.ok) return first.data;
  }

  // On 401, try once to refresh the session and retry. Anything else
  // (network, 4xx that isn't 401, 5xx) propagates without retry. We
  // explicitly skip refresh for credential exchange routes so a failed login
  // doesn't trigger a refresh storm against expired credentials.
  if (first.status === 401 && shouldRefreshAfter401(path)) {
    assertSession();
    const newToken = await _refreshAccessToken(revision, localTokenOwner(token));
    assertSession();
    if (newToken) {
      const second = await _doRequest<T>(path, options, newToken);
      assertSession();
      if (second.ok) return second.data;
      throw new ApiError(second.status, second.message, second.body);
    }
  }

  throw new ApiError(first.status, first.message, first.body);
}

/** Destructive account deletion is never automatically replayed. The only
 * pre-discard side effect allowed is captured-owner local cleanup after an
 * authoritative success; stale account response data still cannot escape. */
export async function deleteAccountRequest(confirmation: string | { reauthToken: string }, confirmedCleanup: () => Promise<void>): Promise<{ message: string }> {
  const revision = requestSessionRevision();
  const token = await getToken();
  const assertSession = () => {
    if (revision !== requestSessionRevision()) throw new ApiError(409, 'Session changed; retry from the current account.');
  };
  assertSession();
  const result = await _doRequest<{ message: string }>('/auth/account', {
    method: 'DELETE', body: JSON.stringify(typeof confirmation === 'string' ? { password: confirmation } : confirmation),
  }, token);
  if (result.ok) await confirmedCleanup();
  assertSession();
  if (!result.ok) throw new ApiError(result.status, result.message, result.body);
  return result.data;
}
