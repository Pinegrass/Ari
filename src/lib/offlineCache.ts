import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestAccountId, requestSessionRevision } from './requestSession';
import { assertAccountStorageActive, isAccountDeleted, withAccountStorage } from './accountStorage';

const PREFIX = 'ari_cache_v2:';
const LEGACY_PREFIX = 'ari_cache_';
const TTL = 30 * 60 * 1000;
export interface CacheScope { ownerId: string | null; revision: number }
export function cacheScope(): CacheScope {
  return { ownerId: requestAccountId(), revision: requestSessionRevision() };
}
export function isCacheScopeCurrent(scope: CacheScope): boolean {
  return !!scope.ownerId && scope.ownerId === requestAccountId() && scope.revision === requestSessionRevision();
}
const prefixFor = (owner: string) => `${PREFIX}${encodeURIComponent(owner)}:`;
const keyFor = (owner: string, key: string) => prefixFor(owner) + encodeURIComponent(key);
/** Old keys have no owner proof. Never migrate derived cache payloads to the
 * account that happens to sign in next. Pending ledger work is separate. */
export async function purgeLegacyOfflineCaches(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const legacy = keys.filter(key => key.startsWith(LEGACY_PREFIX) && !key.startsWith(PREFIX));
  if (legacy.length) await AsyncStorage.multiRemove(legacy);
}
export async function readOfflineCache<T>(scope: CacheScope, key: string): Promise<T | null> {
  if (!isCacheScopeCurrent(scope)) return null;
  const [raw, deleted] = await Promise.all([
    AsyncStorage.getItem(keyFor(scope.ownerId!, key)), isAccountDeleted(scope.ownerId),
  ]);
  if (!isCacheScopeCurrent(scope) || deleted || !raw) return null;
  const value = JSON.parse(raw);
  if (!value || typeof value !== 'object' || !Object.prototype.hasOwnProperty.call(value, 'data')) return null;
  const age = Date.now() - value.timestamp;
  if (value.version !== 2 || value.ownerId !== scope.ownerId || !Number.isFinite(age) || age < 0 || age > TTL) return null;
  return value.data as T;
}
export async function writeOfflineCache<T>(scope: CacheScope, key: string, data: T): Promise<void> {
  if (!isCacheScopeCurrent(scope)) return;
  await withAccountStorage(scope.ownerId, async () => {
    if (!isCacheScopeCurrent(scope)) return;
    await assertAccountStorageActive(scope.ownerId);
    const storageKey = keyFor(scope.ownerId!, key);
    await AsyncStorage.setItem(storageKey, JSON.stringify({ version: 2, ownerId: scope.ownerId, timestamp: Date.now(), data }));
    if (!isCacheScopeCurrent(scope)) await AsyncStorage.removeItem(storageKey);
  });
}
/** Captured-owner cleanup remains safe after a session switch. */
export async function eraseOfflineCacheForAccount(owner: string): Promise<void> {
  await withAccountStorage(owner, async () => {
    const keys = await AsyncStorage.getAllKeys();
    const owned = keys.filter(key => key.startsWith(prefixFor(owner)));
    if (owned.length) await AsyncStorage.multiRemove(owned);
    if ((await AsyncStorage.getAllKeys()).some(key => key.startsWith(prefixFor(owner)))) {
      throw new Error('Offline cache cleanup was not confirmed');
    }
  });
  await purgeLegacyOfflineCaches();
}
