/** Account-scoped encrypted snapshots with two independent commit manifests.
 * A ciphertext is written and authenticated before its manifest is replaced.
 * On interruption the other manifest still names the previous good snapshot.
 * Financial payloads and operation snapshots never enter SecureStore: only a
 * 256-bit AES key does. No key is silently regenerated for existing ciphertext.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { assertAccountStorageActive, isAccountDeleted, markAccountDeleted, withAccountStorage } from './accountStorage';

export interface LedgerMeta {
  seeded: boolean;
  changeCursor: number;
  lastSyncAt?: string;
  recoveredLegacyIds?: string[];
}
export interface LedgerSnapshot<T> {
  rows: T[];
  meta: LedgerMeta;
}

const EMPTY_META: LedgerMeta = { seeded: false, changeCursor: 0 };
const LEGACY_ROWS = 'ari_txn_store_v1';
const LEGACY_META = 'ari_txn_store_meta_v1';
const PREFIX = 'ari.txn.v2';

function owner(account: string | null): string { return account ?? '__anonymous__'; }
function manifestKey(account: string | null, slot: 'a' | 'b') {
  return `${PREFIX}.manifest.${owner(account)}.${slot}`;
}
function keyName(account: string | null) { return `${PREFIX}.key.${owner(account)}`; }
function dataKey(account: string | null) { return `${PREFIX}.data.${owner(account)}.${Crypto.randomUUID()}`; }
function legacyKey(base: string, account: string | null) {
  return account ? `${base}:${account}` : base;
}

interface Manifest { version: 2; sequence: number; dataKey: string }
interface LegacyRow { id: string; amount: number; userId: string; inFlight?: { accountId?: string | null } }
interface LegacySource { rows: LegacyRow[]; meta: LedgerMeta }
export interface LegacyRecoveryStatus { owned: number; unresolved: number }
function belongsTo(row: LegacyRow, account: string): boolean {
  return row.userId === account || (row.userId === '' && row.inFlight?.accountId === account);
}
function parseManifest(raw: string | null, account: string | null): Manifest | null {
  if (!raw) return null;
  try {
    const value: Manifest = JSON.parse(raw);
    if (value.version === 2 && Number.isSafeInteger(value.sequence) && value.sequence > 0
        && typeof value.dataKey === 'string'
        && value.dataKey.startsWith(`${PREFIX}.data.${owner(account)}.`)) return value;
  } catch { /* damaged manifest; the other slot may still be valid */ }
  return null;
}

function validateSnapshot<T>(snapshot: LedgerSnapshot<T>): LedgerSnapshot<T> {
  if (!snapshot || !Array.isArray(snapshot.rows) || !snapshot.meta
      || typeof snapshot.meta.seeded !== 'boolean'
      || !Number.isSafeInteger(snapshot.meta.changeCursor)
      || snapshot.meta.changeCursor < 0) {
    throw new Error('Transaction storage is damaged; preserve it for recovery');
  }
  return snapshot;
}

async function manifests(account: string | null) {
  const [rawA, rawB] = await Promise.all([
    AsyncStorage.getItem(manifestKey(account, 'a')),
    AsyncStorage.getItem(manifestKey(account, 'b')),
  ]);
  const a = parseManifest(rawA, account);
  const b = parseManifest(rawB, account);
  if ((rawA || rawB) && !a && !b) {
    throw new Error('Transaction commit records are damaged; preserve storage for recovery');
  }
  return { a, b };
}

async function encryptionKey(account: string | null, create: boolean) {
  let encoded = await SecureStore.getItemAsync(keyName(account));
  if (!encoded && create) {
    const key = await Crypto.AESEncryptionKey.generate(Crypto.AESKeySize.AES256);
    encoded = await key.encoded('hex');
    await SecureStore.setItemAsync(keyName(account), encoded);
    return key;
  }
  if (!encoded) throw new Error('Transaction encryption key is unavailable; preserve encrypted storage');
  return Crypto.AESEncryptionKey.import(encoded, 'hex');
}

async function encrypt<T>(account: string | null, snapshot: LedgerSnapshot<T>, create: boolean) {
  const key = await encryptionKey(account, create);
  const plaintext = new TextEncoder().encode(JSON.stringify(validateSnapshot(snapshot)));
  const aad = new TextEncoder().encode(owner(account));
  const sealed = await Crypto.aesEncryptAsync(plaintext, key, { additionalData: aad });
  return sealed.combined('base64');
}

async function decrypt<T>(account: string | null, ciphertext: string): Promise<LedgerSnapshot<T>> {
  const key = await encryptionKey(account, false);
  // Android's fromCombined bridge requires Uint8Array even though BinaryInput
  // also permits Base64 strings on iOS/web. Keep the stored format unchanged.
  const binary = atob(ciphertext);
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  const sealed = Crypto.AESSealedData.fromCombined(bytes);
  const plaintext = await Crypto.aesDecryptAsync(sealed, key, {
    output: 'bytes', additionalData: new TextEncoder().encode(owner(account)),
  });
  return validateSnapshot(JSON.parse(new TextDecoder().decode(plaintext)));
}

async function removeLegacy(account: string | null, coveredIds?: Set<string>) {
  if (!account) return; // The old global blob has no anonymous owner proof.
  for (const [rowsKey, metaKey] of [
    [legacyKey(LEGACY_ROWS, account), legacyKey(LEGACY_META, account)],
    ...(account ? [[LEGACY_ROWS, LEGACY_META]] : []),
  ]) {
    const raw = await AsyncStorage.getItem(rowsKey);
    if (!raw) continue;
    let rows: unknown;
    try { rows = JSON.parse(raw); } catch { continue; }
    if (!Array.isArray(rows) || (account && rows.some(row => !belongsTo(row, account)))
        || (coveredIds && rows.some(row => !coveredIds.has(row.id)))) continue;
    await AsyncStorage.removeItem(rowsKey);
    await AsyncStorage.removeItem(metaKey);
  }
}

async function eraseOwnedLegacy(account: string): Promise<void> {
  const owned = (row: unknown) => !!row && typeof row === 'object' && belongsTo(row as LegacyRow, account);
  for (const [rowsKey, metaKey] of [
    [legacyKey(LEGACY_ROWS, account), legacyKey(LEGACY_META, account)],
    [LEGACY_ROWS, LEGACY_META],
  ]) {
    const raw = await AsyncStorage.getItem(rowsKey);
    if (!raw) continue;
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows)) throw new Error('Legacy data needs manual owner-safe cleanup');
    const remaining = rows.filter(row => !owned(row));
    if (remaining.length === rows.length) continue;
    if (remaining.length) {
      await AsyncStorage.setItem(rowsKey, JSON.stringify(remaining));
      // A mixed-owner cursor has no proof for the remaining owner's feed.
      await AsyncStorage.setItem(metaKey, JSON.stringify(EMPTY_META));
    } else {
      await AsyncStorage.multiRemove([rowsKey, metaKey]);
    }
    const written = await AsyncStorage.getItem(rowsKey);
    if (written && (JSON.parse(written) as unknown[]).some(owned)) throw new Error('Owned legacy data was not erased');
  }
}

async function legacySource(account: string | null): Promise<LegacySource | null> {
  if (!account) return null; // Wait for a verified account before inspecting v1.
  let raw = await AsyncStorage.getItem(legacyKey(LEGACY_ROWS, account));
  let fromGlobal = false;
  if (!raw && account) {
    raw = await AsyncStorage.getItem(LEGACY_ROWS);
    fromGlobal = !!raw;
  }
  if (!raw) return null;
  const rows: unknown = JSON.parse(raw);
  if (!Array.isArray(rows) || rows.some(row => !row || typeof row.id !== 'string'
      || !Number.isFinite(row.amount) || typeof row.userId !== 'string'
      || !['expense', 'income'].includes(row.type)
      || typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)
      || typeof row.description !== 'string' || typeof row.note !== 'string'
      || (row.category !== null && typeof row.category !== 'string')
      || !['synced', 'pending', 'failed'].includes(row.syncStatus)
      || !['create', 'update', 'delete'].includes(row.op)
      || typeof row.deleted !== 'boolean'
      || (row.inFlight !== undefined && (typeof row.inFlight !== 'object'
        || row.inFlight === null || (row.inFlight.accountId !== undefined
        && row.inFlight.accountId !== null && typeof row.inFlight.accountId !== 'string'))))) {
    throw new Error('Legacy transactions are damaged; preserve the original data');
  }
  const rawMeta = await AsyncStorage.getItem(fromGlobal ? LEGACY_META : legacyKey(LEGACY_META, account));
  let oldMeta: Record<string, unknown> = {};
  if (rawMeta) oldMeta = JSON.parse(rawMeta);
  return validateSnapshot({
    rows: rows as LegacyRow[],
    meta: { seeded: oldMeta.seeded === true,
      changeCursor: Number.isSafeInteger(oldMeta.changeCursor) ? Number(oldMeta.changeCursor) : 0,
      ...(typeof oldMeta.lastSyncAt === 'string' && { lastSyncAt: oldMeta.lastSyncAt }),
    },
  });
}

async function readLegacy<T extends LegacyRow>(account: string | null) {
  const source = await legacySource(account);
  if (!source) return null;
  if (account && source.rows.some(row => !belongsTo(row, account))) {
    throw new Error('Legacy transactions need account-verified recovery');
  }
  return source as LedgerSnapshot<T>;
}

async function committed<T>(account: string | null): Promise<LedgerSnapshot<T> | null> {
  const commits = await manifests(account);
  const newest = [commits.a, commits.b].filter((m): m is Manifest => !!m)
    .sort((left, right) => right.sequence - left.sequence)[0];
  if (!newest) return null;
  const ciphertext = await AsyncStorage.getItem(newest.dataKey);
  if (!ciphertext) throw new Error('Committed transaction data is missing; preserve storage for recovery');
  return decrypt<T>(account, ciphertext);
}

export const ledgerStorage = {
  async read<T extends LegacyRow>(account: string | null): Promise<LedgerSnapshot<T>> {
    if (await isAccountDeleted(account)) return { rows: [], meta: { ...EMPTY_META } };
    const snapshot = await committed<T>(account);
    if (snapshot) {
      // A crash after commit may leave the old plaintext. Retry cleanup only
      // after authenticated decryption of the committed snapshot.
      await removeLegacy(account, new Set([
        ...snapshot.rows.map(row => row.id), ...(snapshot.meta.recoveredLegacyIds ?? []),
      ]));
      return snapshot;
    }
    const legacy = await readLegacy<T>(account);
    if (!legacy) return { rows: [], meta: { ...EMPTY_META } };
    await ledgerStorage.write(account, { rows: legacy.rows, meta: {
      ...legacy.meta, recoveredLegacyIds: legacy.rows.map(row => row.id),
    } });
    // Verify the encrypted commit before deleting the only old copy.
    const migrated = await ledgerStorage.read<T>(account);
    return migrated;
  },

  async inspectLegacy(account: string): Promise<LegacyRecoveryStatus> {
    const source = await legacySource(account);
    if (!source) return { owned: 0, unresolved: 0 };
    const owned = source.rows.filter(row => belongsTo(row, account)).length;
    return { owned, unresolved: source.rows.length - owned };
  },

  async ownedLegacyRows<T extends LegacyRow>(account: string): Promise<T[]> {
    const source = await legacySource(account);
    return (source?.rows.filter(row => belongsTo(row, account)) ?? []) as T[];
  },

  /** Import only rows bound to this account. Keep the original blob whenever
   * any row remains unresolved, and never overwrite a newer encrypted row. */
  async recoverOwnedLegacy<T extends LegacyRow>(account: string): Promise<number> {
    const source = await legacySource(account);
    if (!source) return 0;
    const owned = source.rows.filter(row => belongsTo(row, account)) as T[];
    if (!owned.length) return 0;
    const existing = await committed<T>(account);
    const known = new Set([
      ...(existing?.rows.map(row => row.id) ?? []),
      ...(existing?.meta.recoveredLegacyIds ?? []),
    ]);
    const additions = owned.filter(row => !known.has(row.id));
    if (!additions.length && owned.every(row => existing?.meta.recoveredLegacyIds?.includes(row.id))) return 0;
    const snapshot: LedgerSnapshot<T> = {
      rows: [...(existing?.rows ?? []), ...additions],
      meta: {
        ...(existing?.meta ?? (owned.length === source.rows.length
          ? source.meta : { ...EMPTY_META })),
        recoveredLegacyIds: Array.from(new Set([
          ...(existing?.meta.recoveredLegacyIds ?? []), ...owned.map(row => row.id),
        ])),
      },
    };
    await ledgerStorage.write(account, snapshot);
    await committed<T>(account); // authenticated readback before any cleanup
    if (owned.length === source.rows.length) await removeLegacy(account,
      new Set([...snapshot.rows.map(row => row.id), ...(snapshot.meta.recoveredLegacyIds ?? [])]));
    return additions.length;
  },

  async write<T>(account: string | null, snapshot: LedgerSnapshot<T>): Promise<void> {
    return withAccountStorage(account, async () => {
      await assertAccountStorageActive(account);
      validateSnapshot(snapshot);
      const commits = await manifests(account);
      const latest = Math.max(commits.a?.sequence ?? 0, commits.b?.sequence ?? 0);
      const slot = latest % 2 === 0 ? 'a' : 'b';
      const oldData = commits[slot]?.dataKey;
      const nextData = dataKey(account);
      const ciphertext = await encrypt(account, snapshot, latest === 0);
      await AsyncStorage.setItem(nextData, ciphertext);
      const written = await AsyncStorage.getItem(nextData);
      if (!written) throw new Error('Encrypted transaction write was not durable');
      await decrypt(account, written); // authenticated readback before commit
      const manifest: Manifest = { version: 2, sequence: latest + 1, dataKey: nextData };
      await AsyncStorage.setItem(manifestKey(account, slot), JSON.stringify(manifest));
      if (oldData) await AsyncStorage.removeItem(oldData).catch(() => {});
    });
  },

  async eraseDeletedAccount(account: string): Promise<void> {
    return withAccountStorage(account, async () => {
      let fenced = false;
      try { await markAccountDeleted(account); fenced = true; } catch { /* Still erase all owned data. */ }
      const dataPrefix = `${PREFIX}.data.${account}.`;
      const ownedKey = (key: string) => key.startsWith(dataPrefix)
        || key === manifestKey(account, 'a') || key === manifestKey(account, 'b');
      const results = await Promise.allSettled([
        (async () => {
          await SecureStore.deleteItemAsync(keyName(account));
          if (await SecureStore.getItemAsync(keyName(account))) throw new Error('Ledger key erasure was not confirmed');
        })(),
        (async () => {
          const keys = (await AsyncStorage.getAllKeys()).filter(ownedKey);
          if (keys.length) await AsyncStorage.multiRemove(keys);
          if ((await AsyncStorage.getAllKeys()).some(ownedKey)) throw new Error('Ledger data erasure was not confirmed');
        })(),
        eraseOwnedLegacy(account),
      ]);
      if (!fenced || results.some(result => result.status === 'rejected')) throw new Error('Local ledger cleanup was incomplete');
    });
  },

  async clear(account: string | null): Promise<void> {
    const commits = await manifests(account);
    await AsyncStorage.removeItem(manifestKey(account, 'a'));
    await AsyncStorage.removeItem(manifestKey(account, 'b'));
    for (const manifest of [commits.a, commits.b]) {
      if (manifest) await AsyncStorage.removeItem(manifest.dataKey);
    }
    await removeLegacy(account);
    await SecureStore.deleteItemAsync(keyName(account));
  },
};
