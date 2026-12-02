import { useCallback } from 'react';
import { assertAccountStorageActive } from '../lib/accountStorage';
import {
  cacheScope, isCacheScopeCurrent, readOfflineCache, writeOfflineCache,
  eraseOfflineCacheForAccount, purgeLegacyOfflineCaches,
} from '../lib/offlineCache';

export function useOfflineCache() {
  // Capture the render's owner/revision so late callbacks cannot use the next account.
  const { ownerId, revision } = cacheScope();
  const getCached = useCallback(async <T>(key: string): Promise<T | null> => {
    try { return await readOfflineCache<T>({ ownerId, revision }, key); }
    catch { return null; }
  }, [ownerId, revision]);
  const setCache = useCallback(async <T>(key: string, data: T): Promise<void> => {
    try { await writeOfflineCache({ ownerId, revision }, key, data); }
    catch { /* A cache failure must not discard a valid fresh response. */ }
  }, [ownerId, revision]);
  const clearCache = useCallback(async (): Promise<void> => {
    if (!ownerId || !isCacheScopeCurrent({ ownerId, revision })) return;
    await eraseOfflineCacheForAccount(ownerId);
  }, [ownerId, revision]);
  const fetchWithCache = useCallback(async <T>(key: string, fetcher: () => Promise<T>): Promise<T> => {
    const scope = { ownerId, revision };
    if (!isCacheScopeCurrent(scope)) throw new Error('Account session changed');
    await assertAccountStorageActive(ownerId);
    if (!isCacheScopeCurrent(scope)) throw new Error('Account session changed');
    void purgeLegacyOfflineCaches().catch(() => {});
    try {
      const fresh = await fetcher();
      if (!isCacheScopeCurrent(scope)) throw new Error('Account session changed');
      await assertAccountStorageActive(ownerId);
      await setCache(key, fresh);
      if (!isCacheScopeCurrent(scope)) throw new Error('Account session changed');
      await assertAccountStorageActive(ownerId);
      return fresh;
    } catch {
      if (!isCacheScopeCurrent(scope)) throw new Error('Account session changed');
      const cached = await getCached<T>(key);
      if (cached !== null) return cached;
      throw new Error('No data available offline');
    }
  }, [ownerId, revision, getCached, setCache]);
  return { getCached, setCache, clearCache, fetchWithCache };
}
