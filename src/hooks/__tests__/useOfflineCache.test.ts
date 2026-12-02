import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderHook, act } from '@testing-library/react-native';
import { useOfflineCache } from '../useOfflineCache';
import { observeRequestAccount, resetRequestSession } from '../../lib/requestSession';
import { markAccountDeleted } from '../../lib/accountStorage';
import { eraseOfflineCacheForAccount } from '../../lib/offlineCache';

const mockValues: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true, default: {
    getItem: jest.fn(async (key: string) => mockValues[key] ?? null),
    setItem: jest.fn(async (key: string, value: string) => { mockValues[key] = value; }),
    removeItem: jest.fn(async (key: string) => { delete mockValues[key]; }),
    getAllKeys: jest.fn(async () => Object.keys(mockValues)),
    multiRemove: jest.fn(async (keys: string[]) => { keys.forEach(key => delete mockValues[key]); }),
  },
}));
beforeEach(() => {
  Object.keys(mockValues).forEach(key => delete mockValues[key]);
  jest.clearAllMocks(); resetRequestSession(); observeRequestAccount('owner-a');
});
const offline = () => Promise.reject(new Error('offline'));

it('returns fresh data and falls back only to the same owner cache', async () => {
  const { result } = renderHook(() => useOfflineCache());
  await act(async () => {
    expect(await result.current.fetchWithCache('budgets', async () => ({ amount: 12.34 }))).toEqual({ amount: 12.34 });
    expect(await result.current.fetchWithCache('budgets', offline)).toEqual({ amount: 12.34 });
  });
  expect(JSON.parse(mockValues['ari_cache_v2:owner-a:budgets']).ownerId).toBe('owner-a');
});

it('never shows owner A data to owner B offline and retains A own cache', async () => {
  const { result, rerender } = renderHook(() => useOfflineCache());
  await act(async () => { await result.current.setCache('insights', { private: 'owner A' }); });
  observeRequestAccount('owner-b'); rerender(undefined);
  await expect(result.current.fetchWithCache('insights', offline)).rejects.toThrow('No data available offline');
  observeRequestAccount('owner-a'); rerender(undefined);
  expect(await result.current.getCached('insights')).toEqual({ private: 'owner A' });
});

it('rejects an old render callback before it starts a request under another owner', async () => {
  const { result } = renderHook(() => useOfflineCache());
  const oldFetch = result.current.fetchWithCache;
  observeRequestAccount('owner-b');
  const fetcher = jest.fn(async () => ({ private: 'owner A' }));
  await expect(oldFetch('summary', fetcher)).rejects.toThrow('Account session changed');
  expect(fetcher).not.toHaveBeenCalled();
});

it('discards a delayed response after an account switch', async () => {
  const { result, rerender } = renderHook(() => useOfflineCache());
  let release!: (value: string[]) => void;
  const response = new Promise<string[]>(resolve => { release = resolve; });
  const pending = result.current.fetchWithCache('goals', () => response);
  const rejected = expect(pending).rejects.toThrow('Account session changed');
  await Promise.resolve();
  observeRequestAccount('owner-b'); rerender(undefined);
  release(['owner A goal']);
  await rejected;
  expect(mockValues['ari_cache_v2:owner-b:goals']).toBeUndefined();
  expect(mockValues['ari_cache_v2:owner-a:goals']).toBeUndefined();
});

it('ignores unowned legacy data and preserves the other owner during clear', async () => {
  mockValues.ari_cache_summary = JSON.stringify({ data: { private: 'unknown owner' }, timestamp: Date.now() });
  mockValues['ari_cache_v2:owner-b:summary'] = JSON.stringify({ version: 2, ownerId: 'owner-b', data: {}, timestamp: Date.now() });
  const { result } = renderHook(() => useOfflineCache());
  await expect(result.current.fetchWithCache('summary', offline)).rejects.toThrow('No data available offline');
  await act(async () => { await result.current.setCache('summary', { balance: 25.55 }); await result.current.clearCache(); });
  expect(mockValues.ari_cache_summary).toBeUndefined();
  expect(mockValues['ari_cache_v2:owner-a:summary']).toBeUndefined();
  expect(mockValues['ari_cache_v2:owner-b:summary']).toBeDefined();
});

it('prevents a deleted account from recreating derived cache data', async () => {
  const { result } = renderHook(() => useOfflineCache());
  await result.current.setCache('summary', { balance: 10 });
  await markAccountDeleted('owner-a');
  await eraseOfflineCacheForAccount('owner-a');
  await result.current.setCache('summary', { balance: 99 });
  const fetcher = jest.fn(async () => ({ balance: 99 }));
  await expect(result.current.fetchWithCache('summary', fetcher)).rejects.toThrow('deleted');
  expect(fetcher).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem('ari_cache_v2:owner-a:summary')).toBeNull();
});

it('does not read financial cache before an owner is verified', async () => {
  resetRequestSession();
  const { result } = renderHook(() => useOfflineCache());
  const fetcher = jest.fn(async () => []);
  await expect(result.current.fetchWithCache('budgets', fetcher)).rejects.toThrow('Account session changed');
  expect(fetcher).not.toHaveBeenCalled();
});
