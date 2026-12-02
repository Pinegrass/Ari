import {
  computeWidgetSnapshot, eraseDeletedAccountWidget,
  saveWidgetSnapshot,
  loadWidgetSnapshot,
  clearWidgetSnapshot,
  setWidgetPrivacy,
  type WidgetScope,
} from '../widgetData';
import type { Transaction } from '../../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { refreshAriWidget } from '../../widgets/updateWidget';

let mockOwner: string | null = 'u1';
let mockSession = 1;
let mockToken: string | null = null;
jest.mock('../requestSession', () => ({
  requestAccountId: () => mockOwner, requestSessionRevision: () => mockSession,
}));
jest.mock('../secureStorage', () => ({ secureStorage: { getItem: async () => mockToken } }));

// Stateful AsyncStorage (the global mock always returns null) so the save/load
// roundtrip actually exercises persistence.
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
    },
  };
});

const NOW = new Date('2026-07-05T12:00:00');
const scope: WidgetScope = { ownerId: 'u1', country: 'US', currency: 'USD', language: 'en', isPrivate: false, ready: true };
const token = (owner: string, expiry = Date.now() / 1000 + 3600) =>
  `header.${btoa(JSON.stringify({ sub: owner, exp: expiry }))}.signature`;
beforeAll(() => { jest.useFakeTimers(); jest.setSystemTime(NOW); });
afterAll(() => { jest.useRealTimers(); });
beforeEach(async () => {
  jest.setSystemTime(NOW);
  setWidgetPrivacy(false);
  mockOwner = 'u1'; mockSession = 1; mockToken = token('u1');
  await clearWidgetSnapshot();
  await AsyncStorage.setItem('ari_private_mode', '0');
  await AsyncStorage.setItem('ari_user', JSON.stringify({ id: 'u1', country: 'US', currency: 'USD' }));
});

function txn(over: Partial<Transaction>): Transaction {
  return {
    id: over.id ?? 't',
    userId: 'u1',
    amount: over.amount ?? 100,
    type: over.type ?? 'expense',
    category: over.category ?? 'food',
    description: '',
    date: over.date ?? '2026-07-05',
    month: (over.date ?? '2026-07-05').slice(0, 7),
    createdAt: '2026-07-05T00:00:00Z',
    updatedAt: '2026-07-05T00:00:00Z',
    syncStatus: 'synced',
    ...over,
  } as Transaction;
}

describe('computeWidgetSnapshot', () => {
  it('sums today and month expenses, ignoring income and other days', () => {
    const snap = computeWidgetSnapshot(
      [
        txn({ amount: 200, date: '2026-07-05' }), // today
        txn({ amount: 300, date: '2026-07-05' }), // today
        txn({ amount: 500, date: '2026-07-01' }), // month, not today
        txn({ amount: 9999, date: '2026-06-30' }), // last month
        txn({ amount: 8000, type: 'income', date: '2026-07-05' }), // income ignored
      ],
      [],
      NOW,
    );
    expect(snap.spentToday).toBe(500);
    expect(snap.spentThisMonth).toBe(1000);
  });

  it('computes the budget fraction from the month budget', () => {
    const snap = computeWidgetSnapshot(
      [txn({ amount: 2500, date: '2026-07-02' })],
      [{ limit: 4000 }, { limit: 1000 }], // month budget 5000
      NOW,
    );
    expect(snap.monthBudget).toBe(5000);
    expect(snap.budgetFraction).toBeCloseTo(0.5);
    expect(snap.overBudget).toBe(false);
  });

  it('clamps the fraction to 1 and flags overBudget when spend exceeds budget', () => {
    const snap = computeWidgetSnapshot(
      [txn({ amount: 7000, date: '2026-07-02' })],
      [{ limit: 5000 }],
      NOW,
    );
    expect(snap.budgetFraction).toBe(1);
    expect(snap.overBudget).toBe(true);
  });

  it('yields a zero fraction (never divides by zero) when no budget is set', () => {
    const snap = computeWidgetSnapshot([txn({ amount: 500 })], [], NOW);
    expect(snap.monthBudget).toBe(0);
    expect(snap.budgetFraction).toBe(0);
    expect(snap.overBudget).toBe(false);
  });

  it('handles an empty ledger', () => {
    const snap = computeWidgetSnapshot([], [], NOW);
    expect(snap.spentToday).toBe(0);
    expect(snap.spentThisMonth).toBe(0);
  });
});

describe('save/load snapshot roundtrip', () => {
  it('persists and reads back a snapshot', async () => {
    const snap = computeWidgetSnapshot([txn({ amount: 42 })], [{ limit: 100 }], NOW);
    await saveWidgetSnapshot(snap, scope);
    const back = await loadWidgetSnapshot();
    expect(back).toEqual({ ...snap, version: 2, ownerId: 'u1', country: 'US', currency: 'USD', language: 'en' });
  });

  it('rejects unowned legacy snapshots instead of showing their amounts', async () => {
    await AsyncStorage.setItem('ari_widget_snapshot', JSON.stringify(computeWidgetSnapshot([txn({})], [], NOW)));
    expect(await loadWidgetSnapshot()).toBeNull();
  });

  it('keeps an unhydrated empty account unknown instead of storing zero totals', async () => {
    await saveWidgetSnapshot(computeWidgetSnapshot([], [], NOW), { ...scope, ready: false });
    expect(await loadWidgetSnapshot()).toBeNull();
    await saveWidgetSnapshot(computeWidgetSnapshot([], [], NOW), scope);
    expect((await loadWidgetSnapshot())?.spentToday).toBe(0);
  });

  it('masks immediately when Private Mode changes before its disk write', async () => {
    await saveWidgetSnapshot(computeWidgetSnapshot([txn({})], [], NOW), scope);
    setWidgetPrivacy(true);
    expect(await AsyncStorage.getItem('ari_private_mode')).toBe('0');
    expect(await loadWidgetSnapshot()).toBeNull();
    await saveWidgetSnapshot(computeWidgetSnapshot([txn({})], [], NOW), scope);
    expect(await AsyncStorage.getItem('ari_widget_snapshot')).toBeNull();
  });

  it('clears the snapshot in Private Mode and rejects mismatched denomination', async () => {
    const snap = computeWidgetSnapshot([txn({})], [], NOW);
    await saveWidgetSnapshot(snap, scope);
    await saveWidgetSnapshot(snap, { ...scope, isPrivate: true });
    expect(await loadWidgetSnapshot()).toBeNull();
    expect(await AsyncStorage.getItem('ari_widget_snapshot')).toBeNull();
    await saveWidgetSnapshot(snap, { ...scope, currency: 'INR' });
    expect(await loadWidgetSnapshot()).toBeNull();
  });

  it('respects privacy and profile changes observed by a headless task', async () => {
    await saveWidgetSnapshot(computeWidgetSnapshot([txn({})], [], NOW), scope);
    mockSession = 0; mockOwner = null;
    expect(await loadWidgetSnapshot()).not.toBeNull();
    await AsyncStorage.setItem('ari_private_mode', '1');
    expect(await loadWidgetSnapshot()).toBeNull();
    await AsyncStorage.setItem('ari_private_mode', '0');
    await AsyncStorage.setItem('ari_user', JSON.stringify({ id: 'u2', country: 'US', currency: 'USD' }));
    expect(await loadWidgetSnapshot()).toBeNull();
  });

  it('rejects another account, missing/expired sessions and stale daily totals', async () => {
    await saveWidgetSnapshot(computeWidgetSnapshot([txn({})], [], NOW), scope);
    mockSession = 0; mockOwner = null;
    mockToken = token('u2'); expect(await loadWidgetSnapshot()).toBeNull();
    mockToken = null; expect(await loadWidgetSnapshot()).toBeNull();
    mockToken = token('u1', Date.now() / 1000 - 1); expect(await loadWidgetSnapshot()).toBeNull();
    mockToken = token('u1');
    mockSession = 2; expect(await loadWidgetSnapshot()).toBeNull();
    mockSession = 0;
    jest.setSystemTime(new Date(NOW.getTime() + 86400000));
    mockToken = token('u1'); expect(await loadWidgetSnapshot()).toBeNull();
    jest.setSystemTime(NOW);
  });

  it('does not let an in-flight save restore data after clear', async () => {
    const setter = AsyncStorage.setItem as jest.Mock;
    const original = setter.getMockImplementation()!;
    let release!: () => void;
    const paused = new Promise<void>(resolve => { release = resolve; });
    setter.mockImplementationOnce(async (key: string, value: string) => {
      await paused; await original(key, value);
    });
    const writing = saveWidgetSnapshot(computeWidgetSnapshot([txn({})], [], NOW), scope);
    await Promise.resolve();
    const clearing = clearWidgetSnapshot();
    release();
    await Promise.all([writing, clearing]);
    expect(await AsyncStorage.getItem('ari_widget_snapshot')).toBeNull();
  });

  it('computes only the current owner rows and budgets for a widget refresh', async () => {
    await refreshAriWidget([txn({ amount: 12.34 }), txn({ userId: 'u2', amount: 9000 })],
      [{ userId: 'u1', month: '2026-07', limit: 50.55 }, { userId: 'u2', month: '2026-07', limit: 8000 }, {userId:'u1',month:'2026-06',limit:9000}], scope, NOW);
    const value = await loadWidgetSnapshot();
    expect(value?.spentToday).toBe(12.34);
    expect(value?.monthBudget).toBe(50.55);
  });
});

it('keeps the current owner widget when an earlier account finishes deletion', async () => {
 await saveWidgetSnapshot(computeWidgetSnapshot([txn({amount:12.34})], [], NOW), scope);
 await eraseDeletedAccountWidget('old-owner');
 expect((await loadWidgetSnapshot())?.spentToday).toBe(12.34);
 await eraseDeletedAccountWidget('u1');
 expect(await loadWidgetSnapshot()).toBeNull();
});

it('uses the overall owner/month budget instead of adding category limits to it', async () => {
 const budgets=[{userId:'u1',month:'2026-07',limit:50.55}];
 const overallBudget={userId:'u1',month:'2026-07',limit:200.25};
 await refreshAriWidget([txn({amount:21.45})],budgets,{...scope,overallBudget},NOW);
 expect((await loadWidgetSnapshot())?.monthBudget).toBe(200.25);
 expect((await loadWidgetSnapshot())?.budgetFraction).toBeCloseTo(21.45/200.25);
 for(const invalid of [{...overallBudget,userId:'u2'},{...overallBudget,month:'2026-06'}]) {
  await refreshAriWidget([txn({amount:21.45})],budgets,{...scope,overallBudget:invalid},NOW);
  expect((await loadWidgetSnapshot())?.monthBudget).toBe(50.55);
 }
});

it('reports failed confirmed widget erasure instead of swallowing a silent storage failure', async () => {
 await saveWidgetSnapshot(computeWidgetSnapshot([txn({amount:12.34})],[],NOW),scope);
 jest.mocked(AsyncStorage.removeItem).mockResolvedValueOnce(undefined);
 await expect(eraseDeletedAccountWidget('u1')).rejects.toThrow('cleanup was not confirmed');
 expect(await loadWidgetSnapshot()).not.toBeNull();
 await eraseDeletedAccountWidget('u1');
 expect(await loadWidgetSnapshot()).toBeNull();
});
