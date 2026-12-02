/**
 * Offline-first store logic (Sprint 2, Commit 2). These exercise the DoD
 * guarantees that don't need a device: instant local write + pending state,
 * durable persistence (survives an app kill), seed-merge preserving
 * offline-born rows, tombstone deletes, sync transitions and account isolation.
 * Server-side replay behavior is covered by backend operation-receipt tests.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { localStore } from '../localStore';
import type { Transaction } from '../../types';
import { observeRequestAccount, resetRequestSession } from '../requestSession';

// jest.mock is hoisted above imports by babel-jest, so the mocks below apply
// before localStore loads despite appearing after the import line.

// Stateful AsyncStorage so persistence is real within a test.
jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (k: string) => (k in store ? store[k] : null)),
      setItem: jest.fn(async (k: string, v: string) => {
        store[k] = v;
      }),
      removeItem: jest.fn(async (k: string) => {
        delete store[k];
      }),
      multiRemove: jest.fn(async (keys: string[]) => {
        keys.forEach((k) => delete store[k]);
      }),
      __dump: () => store,
    },
  };
});

// Deterministic, unique client ids.
jest.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: jest.fn(() => `uuid-${++n}`) };
});
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('../ledgerStorage', () => require('../testSupport/ledgerStorageMock'));

const STORE_KEY = 'ari_txn_store_v1';

const remote = (id: string, amount = 100): Transaction => ({
  id, amount, userId: 'u1', type: 'expense', category: 'food',
  description: 'remote', note: '', date: '2026-09-11', month: '2026-09',
  createdAt: '2026-09-11T10:00:00Z', updatedAt: '2026-09-11T10:00:00Z',
});

describe('incoming reconciliation', () => {
  it('imports additions, edits and deletions from the complete server history', async () => {
    await localStore.seed([remote('edited'), remote('removed')]);
    await localStore.reconcile([remote('edited', 250), remote('added')], await localStore.beginRefresh());
    expect((await localStore.getAll()).map(t => [t.id, t.amount]).sort()).toEqual([
      ['added', 100], ['edited', 250],
    ]);
  });

  it('preserves pending creates, failed edits and deletion tombstones', async () => {
    await localStore.seed([remote('edit'), remote('delete')]);
    const created = await localStore.create(input());
    await localStore.update('edit', { amount: 350 });
    await localStore.markFailed('edit', 'offline');
    await localStore.softDelete('delete');
    await localStore.reconcile([remote('edit'), remote('delete'), remote('added')], await localStore.beginRefresh());
    const all = await localStore.getAll();
    expect(all.find(t => t.id === 'edit')?.amount).toBe(350);
    expect(all.some(t => t.id === created.id)).toBe(true);
    expect(all.some(t => t.id === 'delete')).toBe(false);
    expect(await localStore.getPending()).toHaveLength(3);
  });

  it('discards a response racing a completed local delete', async () => {
    await localStore.seed([remote('delete')]);
    const start = await localStore.beginRefresh();
    await localStore.softDelete('delete');
    await localStore.removeRow('delete');
    expect(await localStore.reconcile([remote('delete')], start)).toBe(false);
    expect(await localStore.getAll()).toEqual([]);
  });

  it('does not import an old account response after logout', async () => {
    const start = await localStore.beginRefresh();
    await localStore.clear();
    expect(await localStore.reconcile([remote('old-account')], start)).toBe(false);
    expect(await localStore.getAll()).toEqual([]);
  });
});

describe('versioned incoming changes', () => {
  it('persists additions, corrections, and deletion cursor across reload', async () => {
    observeRequestAccount('u1');
    await localStore.clear();
    const { requestSessionRevision } = jest.requireActual('../requestSession');
    const ownerSession = requestSessionRevision();
    expect(await localStore.applyChanges([
      { cursor: 1, id: 'one', deleted: false, record: remote('one') },
      { cursor: 2, id: 'two', deleted: false, record: remote('two') },
    ], 2, 'u1', ownerSession)).toBe(true);
    expect(await localStore.getChangeCursor()).toBe(2);
    expect(await localStore.applyChanges([
      { cursor: 3, id: 'one', deleted: false, record: remote('one', 250) },
      { cursor: 4, id: 'two', deleted: true, record: null },
    ], 4, 'u1', ownerSession)).toBe(true);
    await localStore.detach();
    expect(await localStore.getChangeCursor()).toBe(4);
    expect((await localStore.getAll()).map(t => [t.id, t.amount])).toEqual([['one', 250]]);
  });

  it('keeps pending edits and makes a remote deletion visible without dropping them', async () => {
    observeRequestAccount('u1');
    await localStore.clear();
    const { requestSessionRevision } = jest.requireActual('../requestSession');
    const session = requestSessionRevision();
    await localStore.applyChanges([{ cursor: 1, id: 'one', deleted: false, record: remote('one') }], 1, 'u1', session);
    await localStore.update('one', { amount: 300 });
    await localStore.applyChanges([{ cursor: 2, id: 'one', deleted: true, record: null }], 2, 'u1', session);
    expect((await localStore.getAll())[0].amount).toBe(300);
    expect((await localStore.getPending())[0].lastError).toContain('deleted on another device');
  });

  it('rejects cross-account records and old-session pages', async () => {
    observeRequestAccount('u1');
    await localStore.clear();
    const { requestSessionRevision } = jest.requireActual('../requestSession');
    const session = requestSessionRevision();
    await expect(localStore.applyChanges([
      { cursor: 1, id: 'foreign', deleted: false, record: { ...remote('foreign'), userId: 'u2' } },
    ], 1, 'u1', session)).rejects.toThrow('owner');
    observeRequestAccount('u2');
    expect(await localStore.applyChanges([
      { cursor: 1, id: 'one', deleted: false, record: remote('one') },
    ], 1, 'u1', session)).toBe(false);
    expect(await localStore.getChangeCursor()).toBe(0);
  });

  it('replays safely when committing the cursor fails', async () => {
    observeRequestAccount('replay-owner');
    await localStore.clear();
    const { requestSessionRevision } = jest.requireActual('../requestSession');
    const session = requestSessionRevision();
    const original = (AsyncStorage.setItem as jest.Mock).getMockImplementation()!;
    let failed = false;
    (AsyncStorage.setItem as jest.Mock).mockImplementation(async (key, value) => {
      if (key.includes('meta') && !failed) { failed = true; throw new Error('storage interrupted'); }
      return original(key, value);
    });
    const event = { cursor: 1, id: 'one', deleted: false,
      record: { ...remote('one'), userId: 'replay-owner' } };
    try {
      await expect(localStore.applyChanges([event], 1, 'replay-owner', session)).rejects.toThrow('interrupted');
      expect(await localStore.getChangeCursor()).toBe(0);
      expect((await localStore.getAll()).map(row => row.id)).toEqual([]);
    } finally {
      (AsyncStorage.setItem as jest.Mock).mockImplementation(original);
    }
    expect(await localStore.applyChanges([event], 1, 'replay-owner', session)).toBe(true);
    expect(await localStore.getChangeCursor()).toBe(1);
    expect((await localStore.getAll()).map(row => row.id)).toEqual(['one']);
  });

  it('discards a page that raced a local edit or acknowledgement', async () => {
    observeRequestAccount('race-owner');
    await localStore.clear();
    const { requestSessionRevision } = jest.requireActual('../requestSession');
    const session = requestSessionRevision();
    const base = { ...remote('one'), userId: 'race-owner' };
    await localStore.applyChanges([{ cursor: 1, id: 'one', deleted: false, record: base }], 1, 'race-owner', session);
    const startedAt = await localStore.beginRefresh();
    await localStore.update('one', { amount: 500 });
    expect(await localStore.applyChanges([
      { cursor: 2, id: 'one', deleted: false, record: { ...base, amount: 200 } },
    ], 2, 'race-owner', session, startedAt)).toBe(false);
    expect(await localStore.getChangeCursor()).toBe(1);
    expect((await localStore.getAll())[0].amount).toBe(500);
  });
});

function input(over: Partial<Parameters<typeof localStore.create>[0]> = {}) {
  return {
    type: 'expense' as const,
    amount: 100,
    category: 'food',
    description: 'test',
    note: '',
    date: '2026-06-18',
    ...over,
  };
}

beforeEach(async () => {
  resetRequestSession();
  await localStore.clear(); // resets the module cache + the mock store
  jest.clearAllMocks();
});

it('keeps pending financial rows isolated across account switches', async () => {
  observeRequestAccount('account-a');
  const a = await localStore.create(input({ amount: 111 }));
  observeRequestAccount('account-b');
  expect(await localStore.getAll()).toEqual([]);
  const b = await localStore.create(input({ amount: 222 }));
  observeRequestAccount('account-a');
  expect((await localStore.getPending()).map(row => row.id)).toEqual([a.id]);
  observeRequestAccount('account-b');
  expect((await localStore.getPending()).map(row => row.id)).toEqual([b.id]);
  resetRequestSession();
});

it('keeps both versions for explicit conflict reapply or discard', async () => {
  observeRequestAccount('conflict-owner');
  const base = { ...remote('conflicted', 100), userId: 'conflict-owner', serverRevision: 1 };
  await localStore.seed([base]);
  await localStore.update(base.id, { amount: 200 });
  const sent = await localStore.prepareOperation(base.id);
  const current = { ...base, amount: 300, serverRevision: 2 };
  await localStore.failOperation(base.id, sent!.operationId, 'Conflict', false,
    current, sent!.sessionRevision);
  expect((await localStore.getPending())[0].conflict?.amount).toBe(300);
  await localStore.resolveConflict(base.id, 'reapply');
  const rebased = await localStore.prepareOperation(base.id);
  expect(rebased?.baseServerRevision).toBe(2);
  expect(rebased?.payload.amount).toBe(200);
  await localStore.failOperation(base.id, rebased!.operationId, 'Conflict', false,
    current, rebased!.sessionRevision);
  await localStore.resolveConflict(base.id, 'discard');
  expect((await localStore.getAll())[0].amount).toBe(300);
  resetRequestSession();
});

describe('localStore — offline write + pending state', () => {
  it('creates rows instantly, all marked pending, newest first', async () => {
    await localStore.create(input({ amount: 10, date: '2026-06-16' }));
    await localStore.create(input({ amount: 20, date: '2026-06-17' }));
    await localStore.create(input({ amount: 30, date: '2026-06-18' }));

    const all = await localStore.getAll();
    expect(all).toHaveLength(3);
    expect(all.map((t) => t.amount)).toEqual([30, 20, 10]); // date desc

    const pending = await localStore.getPending();
    expect(pending).toHaveLength(3);
    expect(pending.every((r) => r.syncStatus === 'pending' && r.op === 'create')).toBe(true);
  });

  it('persists to durable storage (survives an app kill)', async () => {
    const rec = await localStore.create(input({ amount: 77 }));
    const raw = (AsyncStorage as unknown as { __dump: () => Record<string, string> }).__dump()[
      STORE_KEY
    ];
    expect(raw).toBeTruthy();
    const persisted = JSON.parse(raw);
    expect(persisted).toHaveLength(1);
    expect(persisted[0].id).toBe(rec.id);
    expect(persisted[0].amount).toBe(77);
  });
});

describe('localStore — sync transitions', () => {
  it('markSynced removes a row from the pending set but keeps it visible', async () => {
    const rec = await localStore.create(input());
    await localStore.markSynced(rec.id, { updatedAt: '2026-06-18T10:00:00Z', userId: 'u1' });

    expect(await localStore.getPending()).toHaveLength(0);
    const all = await localStore.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].userId).toBe('u1');
  });

  it('markFailed flags the row but keeps it pending-eligible', async () => {
    const rec = await localStore.create(input());
    await localStore.markFailed(rec.id, 'network');
    const pending = await localStore.getPending();
    expect(pending).toHaveLength(1);
    expect(pending[0].syncStatus).toBe('failed');
    expect(pending[0].retryCount).toBe(1);
  });
});

describe('localStore — delete', () => {
  it('a synced row becomes a hidden pending-delete tombstone', async () => {
    const rec = await localStore.create(input());
    await localStore.markSynced(rec.id);

    await localStore.softDelete(rec.id);
    expect(await localStore.getAll()).toHaveLength(0); // hidden from UI

    const pending = await localStore.getPending();
    expect(pending).toHaveLength(1);
    expect(pending[0].op).toBe('delete');
    expect(pending[0].deleted).toBe(true);
  });

  it('an unsynced create is dropped outright on delete (nothing to propagate)', async () => {
    const rec = await localStore.create(input());
    await localStore.softDelete(rec.id);
    expect(await localStore.getAll()).toHaveLength(0);
    expect(await localStore.getPending()).toHaveLength(0); // no tombstone needed
  });

  it('removeRow physically drops a tombstone after the server confirms', async () => {
    const rec = await localStore.create(input());
    await localStore.markSynced(rec.id);
    await localStore.softDelete(rec.id);
    await localStore.removeRow(rec.id);
    expect(await localStore.getPending()).toHaveLength(0);
    const raw = (AsyncStorage as unknown as { __dump: () => Record<string, string> }).__dump()[
      STORE_KEY
    ];
    expect(JSON.parse(raw)).toHaveLength(0);
  });
});

describe('localStore — seed merge', () => {
  const serverTxn = (id: string, amount: number): Transaction => ({
    id,
    userId: 'u1',
    amount,
    type: 'expense',
    category: 'food',
    description: 'server',
    note: '',
    date: '2026-06-10',
    month: '2026-06',
    createdAt: '2026-06-10T00:00:00Z',
  });

  it('seeds server history as synced and flips isSeeded', async () => {
    expect(await localStore.isSeeded()).toBe(false);
    await localStore.seed([serverTxn('s1', 1), serverTxn('s2', 2)]);
    expect(await localStore.isSeeded()).toBe(true);
    expect(await localStore.getAll()).toHaveLength(2);
    expect(await localStore.getPending()).toHaveLength(0); // server rows are synced
  });

  it('preserves an offline-born pending create when seeding later', async () => {
    // Fresh install, offline: user logs one entry before any seed.
    const offline = await localStore.create(input({ amount: 999 }));
    // Later, online: seed runs and must not wipe the pending local row.
    await localStore.seed([serverTxn('s1', 1)]);

    const all = await localStore.getAll();
    expect(all.map((t) => t.id).sort()).toEqual([offline.id, 's1'].sort());
    const pending = await localStore.getPending();
    expect(pending).toHaveLength(1);
    expect(pending[0].id).toBe(offline.id); // still needs to flush
  });
});

describe('localStore — update (edit path)', () => {
  it('patches an existing row and marks it pending/update', async () => {
    const rec = await localStore.create(input({ amount: 100 }));
    await localStore.markSynced(rec.id, { updatedAt: '2026-06-18T10:00:00Z', userId: 'u1' });

    const updated = await localStore.update(rec.id, { amount: 250 });

    expect(updated).not.toBeNull();
    expect(updated!.amount).toBe(250);
    expect(updated!.syncStatus).toBe('pending');

    const pending = await localStore.getPending();
    expect(pending).toHaveLength(1);
    // Editing an unsent create keeps one create with the latest payload.
    expect(pending[0].op).toBe('create');
    expect(pending[0].amount).toBe(250);
  });

  it('patching a still-pending create keeps op as create', async () => {
    const rec = await localStore.create(input({ amount: 100 }));
    // row is pending/create — edit before it syncs
    await localStore.update(rec.id, { amount: 200 });

    const pending = await localStore.getPending();
    expect(pending).toHaveLength(1);
    expect(pending[0].op).toBe('create'); // create carries the final values
    expect(pending[0].amount).toBe(200);
  });

  it('returns null for a non-existent id', async () => {
    const result = await localStore.update('no-such-id', { amount: 999 });
    expect(result).toBeNull();
  });

  it('exposing updatedAt in toTxn so the UI can read it', async () => {
    const rec = await localStore.create(input());
    await localStore.markSynced(rec.id, { updatedAt: '2026-06-21T06:00:00Z', userId: 'u1' });
    const all = await localStore.getAll();
    const txn = all.find((t) => t.id === rec.id);
    expect(txn?.updatedAt).toBe('2026-06-21T06:00:00Z');
  });
});

describe('localStore — logout', () => {
  it('clear wipes rows and the seeded flag', async () => {
    await localStore.create(input());
    await localStore.seed([]);
    await localStore.clear();
    expect(await localStore.getAll()).toHaveLength(0);
    expect(await localStore.isSeeded()).toBe(false);
  });
});


it('rejects a queued local mutation when its initiating account changes before it starts', async () => {
  observeRequestAccount('queued-a');
  const pending = localStore.create(input({ description: 'must stay with A' }));
  observeRequestAccount('queued-b');
  await expect(pending).rejects.toThrow('Account changed');
  expect(await localStore.getAll()).toHaveLength(0);
});

it('erases the captured deleted account while preserving the active account rows', async () => {
  observeRequestAccount('erase-a');
  await localStore.create(input({ description: 'erase this' }));
  observeRequestAccount('erase-b');
  const retained = await localStore.create(input({ description: 'retain this' }));
  await localStore.eraseDeletedAccount('erase-a');
  expect((await localStore.getAll()).map(row => row.id)).toEqual([retained.id]);
  observeRequestAccount('erase-a');
  expect(await localStore.getAll()).toHaveLength(0);
});
