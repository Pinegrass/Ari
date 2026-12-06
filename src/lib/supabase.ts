import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient, type AuthChangeEvent, type Session } from '@supabase/supabase-js';
import { secureStorage } from './secureStorage';
import { randomUUID } from 'expo-crypto';
import { authGeneration, authPhase, withCredentialStorage, loadLogoutFence } from './authLifecycle';
import {localTokenOwner} from './sessionIdentity';

/**
 * Ari mobile Supabase client.
 *
 * Lazy-initialised behind a Proxy: the import never throws, and the
 * underlying createClient() runs only when something actually accesses
 * `supabase.<anything>`. That way a misconfigured EAS build (missing
 * EXPO_PUBLIC_SUPABASE_URL etc.) doesn't hang the splash screen — the
 * error surfaces only when the user taps "Continue with Google" or the
 * phone-OTP flow, where it's caught by the existing try/catch and shown
 * inline.
 *
 * Session persistence: expo-secure-store (Keychain on iOS, KeyStore +
 * EncryptedSharedPreferences on Android). The adapter exposes the
 * Promise-returning getItem/setItem/removeItem trio Supabase auth expects
 * and transparently migrates legacy AsyncStorage values on first read.
 */

let _client: SupabaseClient | null = null;
let _initError: Error | null = null;
let clientGeneration = -1;
let eventSubscription: { unsubscribe: () => void } | null = null;
const listeners = new Set<(event: AuthChangeEvent, session: Session | null) => void>();

/** Retired clients have no access to current credential storage or subscribers.
 * Both calls are supported public auth-js APIs; no private SDK mutation. */
export function retireSupabaseClient(): SupabaseClient | null {
  const previous = _client;
  _client = null;
  eventSubscription?.unsubscribe(); eventSubscription = null;
  if (previous) {
    void previous.auth.stopAutoRefresh().catch(() => {});
    // initialize may have still been running when retirement occurred.
    void previous.auth.initialize().then(() => previous.auth.stopAutoRefresh()).catch(() => {});
  }
  return previous;
}
export function subscribeAuthState(listener: (event: AuthChangeEvent, session: Session | null) => void): () => void {
  listeners.add(listener);
  _getClient();
  return () => { listeners.delete(listener); };
}

function _getClient(): SupabaseClient {
  if (_client && clientGeneration !== authGeneration()) retireSupabaseClient();
  if (_client) return _client;
  if (_initError) throw _initError;

  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    _initError = new Error(
      'Supabase is not configured for this build. ' +
        'EXPO_PUBLIC_SUPABASE_URL + EXPO_PUBLIC_SUPABASE_ANON_KEY missing.',
    );
    throw _initError;
  }

  const generation = authGeneration();
  const storageKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
  clientGeneration = generation;
  const current = () => generation === authGeneration() && authPhase() !== 'signedout';
  _client = createClient(url, key, {
    auth: {
      storageKey,
      storage: {
        getItem: async key => { await loadLogoutFence(); return withCredentialStorage(async () => {
          if (!current()) return null;
          const value = await secureStorage.getItem(key);
          // A legacy divergent SDK cache must not choose another identity
          // before AuthProvider has bound its request owner on cold startup.
          if (value && key === storageKey && authPhase() !== 'authenticating') {
            const owner = localTokenOwner(await secureStorage.getItem('ari_token'));
            try {
              const session = JSON.parse(value);
              if (!owner || session.user?.id !== owner || localTokenOwner(session.access_token) !== owner) return null;
            } catch { return null; }
          }
          return current() ? value : null;
        }); },
        setItem: (key, value) => withCredentialStorage(async () => {
          if (current()) await secureStorage.setItem(key, value);
        }),
        removeItem: key => withCredentialStorage(async () => {
          if (current()) await secureStorage.removeItem(key);
        }),
      },
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,  // RN has no window.location
    },
  });
  eventSubscription = _client.auth.onAuthStateChange((event, session) => {
    if (current()) for (const listener of [...listeners]) listener(event, session);
  }).data.subscription;
  return _client;
}

export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const client = _getClient();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop as string];
    return typeof value === 'function' ? (value as Function).bind(client) : value;
  },
});

/** True iff supabase env is configured and createClient won't blow up. */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/** Browser PKCE / reauthentication never replace the signed-in account. */
export function createTransientAuthClient(): SupabaseClient {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Sign-in is not configured.');
  return createClient(url, key, { auth: {
    flowType: 'pkce', persistSession: false, autoRefreshToken: false,
    detectSessionInUrl: false, storageKey: `ari-auth-${randomUUID()}`,
  } });
}

export function browserAuthConfiguration() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Sign-in is not configured.');
  return { url: url.replace(/\/$/, ''), key };
}
