import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '../types';
import { requestAccountId, requestSessionRevision } from './requestSession';
import { isAccountDeleted } from './accountStorage';
import { localTokenOwner } from './sessionIdentity';
import { secureStorage } from './secureStorage';

const KEY = 'ari_user';
let writes: Promise<unknown> = Promise.resolve();
let generation = 0;
function serialize(operation: () => Promise<void>): Promise<void> {
  const run = writes.then(operation, operation);
  writes = run.catch(() => {});
  return run;
}

export function cacheUser(user: User | null): Promise<void> {
  generation += 1;
  const owner = requestAccountId();
  const revision = requestSessionRevision();
  return serialize(async () => {
    if (owner !== requestAccountId() || revision !== requestSessionRevision()) return;
    if (user) {
      if (user.id !== owner || await isAccountDeleted(user.id)) return;
      await AsyncStorage.setItem(KEY, JSON.stringify(user));
      if (await isAccountDeleted(user.id)) await AsyncStorage.removeItem(KEY);
    } else if (!owner) {
      await AsyncStorage.removeItem(KEY);
    }
  }).catch(() => {}); // Profile caching must not turn a successful login into an error.
}

export async function readCachedUser(token: string): Promise<User | null> {
  try {
    const started = generation;
    await writes;
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const user = JSON.parse(raw) as User;
    if (!user || typeof user.id !== 'string' || user.id !== localTokenOwner(token)
        || await isAccountDeleted(user.id) || !await isProfileSessionCurrent(user.id)
        || started !== generation) return null;
    return user;
  } catch { return null; }
}

/** Local identity fence only. Server validation still authorizes the session. */
export async function isProfileSessionCurrent(owner: string): Promise<boolean> {
  const token = await secureStorage.getItem('ari_token');
  const deleted = await isAccountDeleted(owner);
  return !deleted && localTokenOwner(token) === owner && (!requestAccountId() || requestAccountId() === owner);
}

export function eraseDeletedAccountProfile(owner: string): Promise<void> {
  return serialize(async () => {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return;
    const user = JSON.parse(raw);
    if (user?.id === owner) {
      await AsyncStorage.removeItem(KEY);
      const remaining = await AsyncStorage.getItem(KEY);
      if (remaining && JSON.parse(remaining)?.id === owner) throw new Error('Profile cleanup was not confirmed');
    }
  });
}
