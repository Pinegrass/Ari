import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { ledgerStorage } from '../ledgerStorage';

const mockData: Record<string, string> = {};
const mockSecrets: Record<string, string> = {};
let mockFailManifest = false;
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockData[key] ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      if (mockFailManifest && key.includes('.manifest.')) throw new Error('interrupted commit');
      mockData[key] = value;
    }),
    getAllKeys: jest.fn(async () => Object.keys(mockData)),
    multiRemove: jest.fn(async (keys: string[]) => { keys.forEach(key => delete mockData[key]); }),
    removeItem: jest.fn(async (key: string) => { delete mockData[key]; }),
  },
}));
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('expo-crypto', () => require('../testSupport/expoCryptoNodeMock'));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockSecrets[key] ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => { mockSecrets[key] = value; }),
  deleteItemAsync: jest.fn(async (key: string) => { delete mockSecrets[key]; }),
}));

const row = (id: string, userId = 'alice', amount = 10) => ({
  id, userId, amount, type: 'expense', date: '2026-10-02',
  description: id, note: '', category: 'food', syncStatus: 'pending',
  op: 'create', deleted: false,
});
const snapshot = (id: string, cursor: number) => ({
  rows: [row(id)], meta: { seeded: true, changeCursor: cursor },
});
beforeEach(() => {
  Object.keys(mockData).forEach(key => delete mockData[key]);
  Object.keys(mockSecrets).forEach(key => delete mockSecrets[key]);
  mockFailManifest = false;
  jest.clearAllMocks();
});

it('encrypts rows and cursor together, isolated by account', async () => {
  await ledgerStorage.write('alice', snapshot('one', 4));
  expect(await ledgerStorage.read('alice')).toEqual(snapshot('one', 4));
  expect(Object.values(mockData).join(' ')).not.toContain('one');
  expect(Object.values(mockData).join(' ')).not.toContain('changeCursor');
  expect(await ledgerStorage.read('bob')).toEqual({ rows: [], meta: { seeded: false, changeCursor: 0 } });
  expect(Object.keys(mockSecrets)).toHaveLength(1);
});

it('keeps the previous rows and cursor when a commit is interrupted', async () => {
  await ledgerStorage.write('alice', snapshot('one', 1));
  mockFailManifest = true;
  await expect(ledgerStorage.write('alice', snapshot('two', 2))).rejects.toThrow('interrupted');
  mockFailManifest = false;
  expect(await ledgerStorage.read('alice')).toEqual(snapshot('one', 1));
  await ledgerStorage.write('alice', snapshot('two', 2));
  expect(await ledgerStorage.read('alice')).toEqual(snapshot('two', 2));
});

it('reads an existing Base64 snapshot through the Android bytes-only bridge', async () => {
  const value = { rows: [{ ...row('café'), description: 'إيجار 🏠 हिन्दी' }],
    meta: { seeded: true, changeCursor: 3 } };
  await ledgerStorage.write('alice', value);
  const dataName = Object.keys(mockData).find(key => key.includes('.data.'))!;
  expect(typeof mockData[dataName]).toBe('string');
  expect(await ledgerStorage.read('alice')).toEqual(value);
});

it('migrates only owner-verified plaintext and deletes it after encrypted readback', async () => {
  mockData['ari_txn_store_v1:alice'] = JSON.stringify([row('legacy')]);
  mockData['ari_txn_store_meta_v1:alice'] = JSON.stringify({ seeded: true, changeCursor: 7 });
  expect(await ledgerStorage.read('alice')).toEqual({ rows: [row('legacy')], meta: { seeded: true, changeCursor: 7, recoveredLegacyIds: ['legacy'] } });
  expect(mockData['ari_txn_store_v1:alice']).toBeUndefined();
  expect(await ledgerStorage.read('alice')).toEqual({ rows: [row('legacy')], meta: { seeded: true, changeCursor: 7, recoveredLegacyIds: ['legacy'] } });
  mockData['ari_txn_store_v1:bob'] = JSON.stringify([row('foreign')]);
  await expect(ledgerStorage.read('bob')).rejects.toThrow('account-verified');
  expect(mockData['ari_txn_store_v1:bob']).toBeTruthy();
});

it('never claims or clears a global legacy blob before an account is known', async () => {
  mockData['ari_txn_store_v1'] = JSON.stringify([row('owned')]);
  expect(await ledgerStorage.read(null)).toEqual({ rows: [], meta: { seeded: false, changeCursor: 0 } });
  await ledgerStorage.write(null, snapshot('anonymous', 0));
  expect((await ledgerStorage.read(null)).rows).toHaveLength(1);
  await ledgerStorage.clear(null);
  expect(mockData['ari_txn_store_v1']).toBeTruthy();
  expect((await ledgerStorage.read('alice')).rows).toEqual([row('owned')]);
});

it('retains legacy plaintext across an interrupted migration and resumes', async () => {
  mockData['ari_txn_store_v1'] = JSON.stringify([row('legacy')]);
  mockData['ari_txn_store_meta_v1'] = JSON.stringify({ seeded: true, changeCursor: 9 });
  mockFailManifest = true;
  await expect(ledgerStorage.read('alice')).rejects.toThrow('interrupted');
  expect(mockData['ari_txn_store_v1']).toBeTruthy();
  mockFailManifest = false;
  expect(await ledgerStorage.read('alice')).toEqual({
    rows: [row('legacy')], meta: { seeded: true, changeCursor: 9, recoveredLegacyIds: ['legacy'] },
  });
  expect(mockData['ari_txn_store_v1']).toBeUndefined();
  expect(mockData['ari_txn_store_meta_v1']).toBeUndefined();
});

it('recovers only account-bound rows from a mixed legacy blob and never resurrects them', async () => {
  const own = row('owned');
  const pending = { ...row('pending', ''), inFlight: { accountId: 'alice' } };
  const foreign = row('foreign', 'bob');
  const unknown = row('unknown', '');
  mockData['ari_txn_store_v1'] = JSON.stringify([own, pending, foreign, unknown]);
  expect(await ledgerStorage.inspectLegacy('alice')).toEqual({ owned: 2, unresolved: 2 });
  expect((await ledgerStorage.ownedLegacyRows('alice')).map(row => row.id)).toEqual(['owned', 'pending']);
  await expect(ledgerStorage.read('alice')).rejects.toThrow('account-verified');
  expect(await ledgerStorage.recoverOwnedLegacy('alice')).toBe(2);
  expect((await ledgerStorage.read('alice')).rows.map(row => row.id)).toEqual(['owned', 'pending']);
  expect(mockData['ari_txn_store_v1']).toBeTruthy();
  await ledgerStorage.write('alice', { rows: [], meta: { seeded: true, changeCursor: 3, recoveredLegacyIds: ['owned', 'pending'] } });
  expect(await ledgerStorage.recoverOwnedLegacy('alice')).toBe(0);
  expect((await ledgerStorage.read('alice')).rows).toEqual([]);
  await expect(ledgerStorage.read('bob')).rejects.toThrow('account-verified'); // no implicit foreign import
});

it('keeps mixed legacy source when the recovery commit is interrupted', async () => {
  mockData['ari_txn_store_v1'] = JSON.stringify([row('owned'), row('unknown', '')]);
  mockFailManifest = true;
  await expect(ledgerStorage.recoverOwnedLegacy('alice')).rejects.toThrow('interrupted');
  expect(mockData['ari_txn_store_v1']).toBeTruthy();
  mockFailManifest = false;
  expect(await ledgerStorage.recoverOwnedLegacy('alice')).toBe(1);
  expect((await ledgerStorage.read('alice')).rows).toEqual([row('owned')]);
});

it('rejects malformed legacy rows without writing a replacement snapshot', async () => {
  mockData['ari_txn_store_v1'] = JSON.stringify([{ id: 'broken', userId: 'alice', amount: 10 }]);
  await expect(ledgerStorage.inspectLegacy('alice')).rejects.toThrow('damaged');
  await expect(ledgerStorage.recoverOwnedLegacy('alice')).rejects.toThrow('damaged');
  expect(mockData['ari_txn_store_v1']).toBeTruthy();
  expect(Object.keys(mockData).filter(key => key.includes('.manifest.'))).toHaveLength(0);
});

it('does not regenerate a lost key or silently accept damaged ciphertext', async () => {
  await ledgerStorage.write('alice', snapshot('one', 1));
  const secretName = Object.keys(mockSecrets)[0];
  const oldKey = mockSecrets[secretName];
  delete mockSecrets[secretName];
  await expect(ledgerStorage.read('alice')).rejects.toThrow('key is unavailable');
  await expect(ledgerStorage.write('alice', snapshot('two', 2))).rejects.toThrow('key is unavailable');
  expect(mockSecrets[secretName]).toBeUndefined();
  mockSecrets[secretName] = oldKey;
  const dataName = Object.keys(mockData).find(key => key.includes('.data.'))!;
  mockData[dataName] = `${mockData[dataName].slice(0, -4)}AAAA`;
  await expect(ledgerStorage.read('alice')).rejects.toThrow();
  expect(SecureStore.getItemAsync).toHaveBeenCalled();
  expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
});


it('erases only the confirmed owner, including orphan ciphertext and mixed legacy owned rows', async () => {
  await ledgerStorage.write('alice', snapshot('owned', 1));
  await ledgerStorage.write('bob', { rows: [row('foreign', 'bob')], meta: { seeded: true, changeCursor: 2 } });
  mockData['ari.txn.v2.data.alice.orphan'] = 'orphan';
  mockData.ari_txn_store_v1 = JSON.stringify([row('legacy-a'), row('legacy-b', 'bob'), row('unresolved', ''),
    { ...row('proved-inflight', ''), inFlight: { accountId: 'alice' } }]);
  mockData['ari_txn_store_meta_v1'] = JSON.stringify({ seeded: true, changeCursor: 99 });
  await ledgerStorage.eraseDeletedAccount('alice');
  expect(Object.keys(mockData).some(key => key.startsWith('ari.txn.v2.data.alice.'))).toBe(false);
  expect(mockSecrets['ari.txn.v2.key.alice']).toBeUndefined();
  expect(JSON.parse(mockData.ari_txn_store_v1).map((r: {id: string}) => r.id)).toEqual(['legacy-b', 'unresolved']);
  expect(JSON.parse(mockData.ari_txn_store_meta_v1)).toEqual({ seeded: false, changeCursor: 0 });
  expect((await ledgerStorage.read('bob')).rows[0].id).toBe('foreign');
  expect((await ledgerStorage.read('alice')).rows).toEqual([]);
  await expect(ledgerStorage.write('alice', snapshot('resurrected', 3))).rejects.toThrow('deleted');
});

it('reports key-erasure failure but still removes ciphertext and blocks future writes', async () => {
  await ledgerStorage.write('alice', snapshot('owned', 1));
  jest.mocked(SecureStore.deleteItemAsync).mockRejectedValueOnce(new Error('locked vault'));
  await expect(ledgerStorage.eraseDeletedAccount('alice')).rejects.toThrow('incomplete');
  expect(Object.keys(mockData).some(key => key.startsWith('ari.txn.v2.data.alice.'))).toBe(false);
  await expect(ledgerStorage.write('alice', snapshot('late', 2))).rejects.toThrow('deleted');
});

it('still erases owned payload and key when writing the deletion fence fails', async () => {
 await ledgerStorage.write('alice', snapshot('owned', 1));
 jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('storage full'));
 await expect(ledgerStorage.eraseDeletedAccount('alice')).rejects.toThrow('incomplete');
 expect(mockSecrets['ari.txn.v2.key.alice']).toBeUndefined();
 expect(Object.keys(mockData).some(key => key.startsWith('ari.txn.v2.data.alice.'))).toBe(false);
});
