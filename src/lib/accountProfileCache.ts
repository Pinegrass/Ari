import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '../types';
import { requestAccountId, requestSessionRevision } from './requestSession';
import { isAccountDeleted } from './accountStorage';
import { localTokenOwner } from './sessionIdentity';
import { secureStorage } from './secureStorage';
import {isMoneyProfileReady,requiresVersionedMoneyCache} from '../utils/moneyProfile';

const KEY = 'ari_user';
export const MONEY_PROFILE_KEY = 'ari_user_currency_v2';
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
      const key = requiresVersionedMoneyCache(user) ? MONEY_PROFILE_KEY : KEY;
      await AsyncStorage.setItem(key, JSON.stringify(user));
      const otherKey = key === KEY ? MONEY_PROFILE_KEY : KEY;
      const other = await AsyncStorage.getItem(otherKey);
      if (other && JSON.parse(other)?.id === user.id) await AsyncStorage.removeItem(otherKey);
      if (await isAccountDeleted(user.id)) await AsyncStorage.removeItem(key);
    } else if (!owner) {
      await AsyncStorage.removeItem(KEY);
      await AsyncStorage.removeItem(MONEY_PROFILE_KEY);
    }
  }).catch(() => {}); // Profile caching must not turn a successful login into an error.
}

export async function readCachedUser(token: string): Promise<User | null> {
  try {
    const started = generation;
    await writes;
    const versioned = await AsyncStorage.getItem(MONEY_PROFILE_KEY);
    const versionedUser = versioned ? JSON.parse(versioned) as User : null;
    const raw = versionedUser?.id === localTokenOwner(token) ? versioned : await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const user = JSON.parse(raw) as User;
    if (!user || typeof user.id !== 'string' || user.id !== localTokenOwner(token)
        || await isAccountDeleted(user.id) || !await isProfileSessionCurrent(user.id)
        || started !== generation) return null;
    if (requiresVersionedMoneyCache(user) && (raw !== versioned || !isMoneyProfileReady(user))) return null;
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
    for (const key of [KEY,MONEY_PROFILE_KEY]) {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) continue;
      const user = JSON.parse(raw);
      if (user?.id === owner) {
        await AsyncStorage.removeItem(key);
        const remaining = await AsyncStorage.getItem(key);
        if (remaining && JSON.parse(remaining)?.id === owner) throw new Error('Profile cleanup was not confirmed');
      }
    }
  });
}
