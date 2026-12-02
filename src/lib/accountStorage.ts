import AsyncStorage from '@react-native-async-storage/async-storage';

const DELETED_PREFIX = 'ari_account_deleted_v1:';
const queues = new Map<string, Promise<unknown>>();
function ownerKey(account: string): string {
  if (!account || !/^[A-Za-z0-9_-]+$/.test(account)) throw new Error('Invalid local account identity');
  return encodeURIComponent(account);
}
/** Serialize local writes and confirmed cleanup for a captured owner. */
export function withAccountStorage<T>(account: string | null, operation: () => Promise<T>): Promise<T> {
  const key = ownerKey(account ?? '__anonymous__');
  const run = (queues.get(key) ?? Promise.resolve()).then(operation, operation);
  const settled = run.then(() => undefined, () => undefined);
  queues.set(key, settled);
  void settled.then(() => { if (queues.get(key) === settled) queues.delete(key); });
  return run;
}
export async function isAccountDeleted(account: string | null): Promise<boolean> {
  return account ? (await AsyncStorage.getItem(DELETED_PREFIX + ownerKey(account))) === '1' : false;
}
export async function assertAccountStorageActive(account: string | null): Promise<void> {
  if (await isAccountDeleted(account)) throw new Error('This account was deleted; local writes are disabled');
}
/** Only authoritative server deletion may set this minimal resurrection fence.
 * Ordinary logout preserves pending work and never sets it. */
export async function markAccountDeleted(account: string): Promise<void> {
  const key = DELETED_PREFIX + ownerKey(account);
  await AsyncStorage.setItem(key, '1');
  if (await AsyncStorage.getItem(key) !== '1') throw new Error('Account deletion fence was not durable');
}
