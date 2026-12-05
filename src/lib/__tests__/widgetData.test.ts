import {
  computeWidgetSnapshot, eraseDeletedAccountWidget,
  saveWidgetSnapshot,
  loadWidgetSnapshot,
  clearWidgetSnapshot,
  setWidgetPrivacy,
  widgetSnapshotIsFresh,
  validWidgetSnapshot,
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
  await AsyncStorage.removeItem('ari_user_currency_v2');
  await AsyncStorage.removeItem('ari_account_deleted_v1:u1');
  await AsyncStorage.setItem('ari_private_mode', '0');
  await AsyncStorage.setItem('ari_user', JSON.stringify({ id: 'u1', country: 'US', currency: 'USD', countrySetupRequired: false }));
});

describe('worldwide selected-currency widget acceptance', () => {
  const expanded = (country = 'KW', currency = 'KWD', reportTimezone = 'Asia/Kuwait') => ({
    ...scope, country, currency, reportTimezone,
  });
  const cache = async (selected: WidgetScope, key = 'ari_user_currency_v2', extra = {}) => {
    await AsyncStorage.setItem(key, JSON.stringify({id:'u1',country:selected.country,currency:selected.currency,
      currencyMinorUnit:selected.currency === 'JPY' ? 0 : selected.currency === 'KWD' ? 3 : 2,
      reportTimezone:selected.reportTimezone,countrySetupRequired:false,moneyContract:'currency-v2',...extra}));
  };
  it.each([['KW','KWD',1.001],['JP','JPY',101],['PA','USD',19.99],['AQ','EUR',19.99]])(
    'reads selected %s/%s from its versioned account profile', async (country,currency,amount) => {
      const selected = expanded(country,currency,'UTC'); await cache(selected);
      await refreshAriWidget([txn({amount})],[],selected,NOW);
      expect(await loadWidgetSnapshot()).toMatchObject({country,currency,spentToday:amount,reportTimezone:'UTC'});
    });
  it('does exact integer-minor sums and permits owned offline-born rows', async () => {
    const selected=expanded(); await cache(selected);
    await refreshAriWidget([txn({amount:0.001}),txn({amount:0.002,userId:''}),txn({amount:999,userId:'foreign'})],[],selected,NOW);
    expect((await loadWidgetSnapshot())?.spentToday).toBe(0.003);
  });
  it('rejects versioned profiles incorrectly placed in the legacy cache', async () => {
    const selected=expanded(); await cache(selected,'ari_user');
    await refreshAriWidget([txn({amount:1.001})],[],selected,NOW);
    expect(await loadWidgetSnapshot()).toBeNull();
  });
  it('ignores a foreign versioned cache when the current legacy owner is valid', async () => {
    await cache(expanded(),'ari_user_currency_v2',{id:'foreign'});
    await refreshAriWidget([txn({amount:19.99})],[],scope,NOW);
    expect((await loadWidgetSnapshot())?.currency).toBe('USD');
  });
  it.each([{currencyMinorUnit:2},{moneyContract:'future'},{reportTimezone:'Not/AZone'},{countrySetupRequired:true}])(
    'masks malformed expanded profile %j', async extra => {
      const selected=expanded(); await cache(selected,'ari_user_currency_v2',extra);
      await refreshAriWidget([txn({amount:1.001})],[],selected,NOW);
      expect(await loadWidgetSnapshot()).toBeNull();
    });
  it('uses the selected report calendar for month, day and freshness across UTC midnight', async () => {
    const instant=new Date('2026-08-01T00:30:00Z'); jest.setSystemTime(instant); mockToken=token('u1');
    const selected=expanded('JP','JPY','America/Los_Angeles'); await cache(selected);
    await refreshAriWidget([txn({date:'2026-07-31',amount:100}),txn({date:'2026-08-01',amount:999})],
      [{userId:'u1',month:'2026-07',limit:200},{userId:'u1',month:'2026-08',limit:9999}],selected,instant);
    const value=await loadWidgetSnapshot();
    expect(value).toMatchObject({spentToday:100,spentThisMonth:100,monthBudget:200});
    expect(widgetSnapshotIsFresh(value,new Date('2026-08-01T06:59:59Z'))).toBe(true);
    expect(widgetSnapshotIsFresh(value,new Date('2026-08-01T07:00:00Z'))).toBe(false);
  });
  it('clears invalid precision instead of rounding or leaving prior amounts visible', async () => {
    const selected=expanded('JP','JPY','UTC'); await cache(selected);
    await refreshAriWidget([txn({amount:100})],[],selected,NOW);
    expect(await loadWidgetSnapshot()).not.toBeNull();
    await refreshAriWidget([txn({amount:1.01})],[],selected,NOW);
    expect(await loadWidgetSnapshot()).toBeNull();
  });
  it('rejects expanded snapshots missing confirmed timezone/exponent and future timestamps', async () => {
    const selected=expanded(); await cache(selected);
    await refreshAriWidget([txn({amount:1.001})],[],selected,NOW);
    const value=(await loadWidgetSnapshot())!;
    expect(validWidgetSnapshot({...value,currencyMinorUnit:undefined})).toBe(false);
    expect(validWidgetSnapshot({...value,reportTimezone:undefined})).toBe(false);
    expect(widgetSnapshotIsFresh({...value,updatedAt:new Date(NOW.getTime()+3600000).toISOString()},NOW)).toBe(false);
  });
  it('cannot resurrect widget amounts after account deletion or persisted privacy mode',async()=>{
    const selected=expanded();await cache(selected);
    await refreshAriWidget([txn({amount:1.001})],[],selected,NOW);
    await AsyncStorage.setItem('ari_account_deleted_v1:u1','1');
    expect(await loadWidgetSnapshot()).toBeNull();
    await refreshAriWidget([txn({amount:1.001})],[],selected,NOW);
    expect(await AsyncStorage.getItem('ari_widget_snapshot')).toBeNull();
    await AsyncStorage.removeItem('ari_account_deleted_v1:u1');
    await AsyncStorage.setItem('ari_private_mode','1');
    await refreshAriWidget([txn({amount:1.001})],[],selected,NOW);
    expect(await AsyncStorage.getItem('ari_widget_snapshot')).toBeNull();
  });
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
    expect(back).toEqual({ ...snap, version: 2, ownerId: 'u1', country: 'US', currency: 'USD', language: 'en', currencyMinorUnit: 2 });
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
    await AsyncStorage.setItem('ari_user', JSON.stringify({ id: 'u2', country: 'US', currency: 'USD', countrySetupRequired: false }));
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
