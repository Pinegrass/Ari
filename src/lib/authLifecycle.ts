import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureStorage } from './secureStorage';
import { localTokenOwner } from './sessionIdentity';
import { observeRequestAccount, resetRequestSession } from './requestSession';
import {randomUUID} from 'expo-crypto';

/** A local logout is distinct from deletion: no financial keys are removed. */
export const LOGOUT_FENCE_KEY = 'ari_logout_fence_v1';
export const LOGOUT_ACK_KEY = 'ari_logout_ack_v1';
export interface AuthAttempt { generation: number; logoutFence?: string | null }
export const AUTH_RECOVERY_MESSAGES = {
  logout_storage: 'Sign-out could not be saved. Tap Try again before closing Ari.',
  auth_changed: 'Sign-in changed. Please try again.',
  google_busy: 'Google is finishing an earlier sign-in or sign-out. Try again, or use another sign-in method.',
} as const;
export class AuthLifecycleError extends Error {
  constructor(readonly code: keyof typeof AUTH_RECOVERY_MESSAGES) { super(AUTH_RECOVERY_MESSAGES[code]); }
}
export function authRecoveryMessage(error: unknown): string | null {
  return error instanceof AuthLifecycleError ? AUTH_RECOVERY_MESSAGES[error.code] : null;
}
let generation = 0;
let phase: 'initial' | 'active' | 'signedout' | 'authenticating' = 'initial';
let candidateOwner: string | null = null;
let checked = false;
let fenceRead: Promise<boolean> | null = null;
let logoutPersistence: { generation: number; promise: Promise<void> } | null = null;
let credentials: Promise<unknown> = Promise.resolve();

/** Also used by SDK storage: an old native write must finish BEFORE a newer write. */
export function withCredentialStorage<T>(operation: () => Promise<T>): Promise<T> {
  const result = credentials.then(operation, operation);
  credentials = result.then(() => undefined, () => undefined);
  return result;
}
export function authGeneration(): number { return generation; }
export function authPhase() { return phase; }
export function assertAuthAttempt(attempt: AuthAttempt): void {
  if (attempt.generation !== generation || phase === 'signedout') throw new AuthLifecycleError('auth_changed');
}
export async function loadLogoutFence(): Promise<boolean> {
  if (!fenceRead) fenceRead = (async () => {
    if (!checked) {
      // A stalled device store must not block the signed-out route. Bound
      // only the reads, before any state changes, so a late result cannot
      // reactivate an unverified session or overwrite a subsequent login.
      const [value, acknowledged] = await boundedCleanup(
        Promise.all([AsyncStorage.getItem(LOGOUT_FENCE_KEY), AsyncStorage.getItem(LOGOUT_ACK_KEY)]),
        'Sign-out status unavailable',
        5000,
      );
      if (value !== null && value !== acknowledged) { phase = 'signedout'; resetRequestSession(); }
      checked = true;
    }
    return phase === 'signedout';
  })().catch(error => {
    phase = 'signedout'; candidateOwner = null; resetRequestSession();
    throw error;
  }).finally(() => { fenceRead = null; });
  return fenceRead;
}
export async function beginAuthAttempt(): Promise<AuthAttempt> {
  try {
    if (await loadLogoutFence()) await boundedCleanup(persistLocalLogout({ generation }), AUTH_RECOVERY_MESSAGES.logout_storage);
  } catch { throw new AuthLifecycleError('logout_storage'); }
  generation += 1;
  phase = 'authenticating'; candidateOwner = null;
  resetRequestSession();
  const attempt: AuthAttempt = {generation};
  try {
    const logoutFence = await AsyncStorage.getItem(LOGOUT_FENCE_KEY);
    assertAuthAttempt(attempt);
    return {...attempt,logoutFence};
  } catch {
    if (attempt.generation === generation) { phase = 'signedout'; resetRequestSession(); }
    throw new AuthLifecycleError('logout_storage');
  }
}
export function beginLocalLogout(): AuthAttempt {
  generation += 1; phase = 'signedout'; candidateOwner = null;
  resetRequestSession();
  return { generation };
}
export function persistLocalLogout(attempt: AuthAttempt): Promise<void> {
  if (logoutPersistence?.generation === attempt.generation) return logoutPersistence.promise;
  // Do not queue the durable intent behind a potentially hung SDK storage write.
  // New login waits for this actual operation, even if its caller times out.
  const promise = (async () => {
    if (attempt.generation !== generation || phase !== 'signedout') return;
    // Persist intent BEFORE removing credentials; a killed process must not restore them.
    let fenceError: unknown;
    try {
      const fence = randomUUID();
      await AsyncStorage.setItem(LOGOUT_FENCE_KEY, fence);
      if (await AsyncStorage.getItem(LOGOUT_FENCE_KEY) !== fence) throw new Error('Sign-out storage verification failed');
    } catch (error) { fenceError = error; }
    await withCredentialStorage(async () => {
      if (attempt.generation !== generation || phase !== 'signedout') return;
      for (const key of authCredentialKeys()) {
        await secureStorage.removeItem(key);
        await secureStorage.assertItemAbsent(key);
      }
    });
    if (fenceError) throw new Error('Sign-out could not be saved. Please retry before closing Ari.');
    checked = true;
  })();
  logoutPersistence = { generation: attempt.generation, promise };
  void promise.catch(() => { if (logoutPersistence?.promise === promise) logoutPersistence = null; });
  return promise;
}
/** Same default namespace as the installed supabase-js; never financial keys. */
function authCredentialKeys(): string[] {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const sdk = url ? `sb-${new URL(url).hostname.split('.')[0]}-auth-token` : null;
  return ['ari_token', ...(sdk ? [sdk, `${sdk}-code-verifier`, `${sdk}-user`] : [])];
}
export function persistAuthToken(attempt: AuthAttempt, token: string, verifiedOwner?: string, options: {establishAccount?: boolean} = {}): Promise<void> {
  return withCredentialStorage(async () => {
    assertAuthAttempt(attempt);
    const owner = localTokenOwner(token);
    if (!owner || (verifiedOwner && verifiedOwner !== owner)) throw new Error('Sign-in identity unavailable');
    await secureStorage.setItem('ari_token', token);
    if (await secureStorage.getItemStrict('ari_token') !== token) throw new Error('Sign-in storage verification failed');
    assertAuthAttempt(attempt);
    candidateOwner = owner;
    if (options.establishAccount !== false) observeRequestAccount(owner);
  });
}
export async function commitAuthAttempt(attempt: AuthAttempt | undefined, owner: string): Promise<void> {
  if (!attempt) throw new AuthLifecycleError('auth_changed');
  await withCredentialStorage(async () => {
    assertAuthAttempt(attempt);
    const tokenOwner = localTokenOwner(await secureStorage.getItemStrict('ari_token'));
    if (candidateOwner !== owner || tokenOwner !== owner) throw new Error('Sign-in identity changed');
    assertAuthAttempt(attempt);
    // A delayed older commit may acknowledge only the marker it captured.
    // It cannot erase or acknowledge a logout that started in the meantime.
    if (attempt.logoutFence !== null && attempt.logoutFence !== undefined) {
      await AsyncStorage.setItem(LOGOUT_ACK_KEY, attempt.logoutFence);
      if (await AsyncStorage.getItem(LOGOUT_ACK_KEY) !== attempt.logoutFence) throw new Error('Sign-in storage verification failed');
    }
    assertAuthAttempt(attempt);
    phase = 'active'; candidateOwner = null;
    logoutPersistence = null;
  });
}
export function restoredAuthIsActive(): void { if (phase === 'initial') phase = 'active'; }

export async function boundedCleanup<T>(operation: Promise<T>, message: string, ms = 10_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([operation, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), ms);
    })]);
  } finally { if (timer) clearTimeout(timer); }
}

// A timeout may stop waiting, but NEVER releases the actual native operation.
// Only subsequent Google operations wait here; email/Apple stay independent.
let nativeGoogle: Promise<unknown> = Promise.resolve();
export async function runGoogleOperation<T>(operation: () => Promise<T>): Promise<T> {
  try { await boundedCleanup(nativeGoogle, AUTH_RECOVERY_MESSAGES.google_busy); }
  catch { throw new AuthLifecycleError('google_busy'); }
  const result = nativeGoogle.then(operation, operation);
  nativeGoogle = result.then(() => undefined, () => undefined);
  return result;
}
export function queueGoogleCleanup(operation: () => Promise<void>): Promise<void> {
  const result = nativeGoogle.then(operation, operation);
  nativeGoogle = result.then(() => undefined, () => undefined);
  return boundedCleanup(result, 'Google sign-out is still finishing. Email and Apple remain available.');
}
