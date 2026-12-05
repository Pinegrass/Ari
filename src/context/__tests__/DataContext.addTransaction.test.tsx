/**
 * Regression test for the Sprint-0 B1 fix: addTransaction must never let a
 * genuine failure masquerade as a successful save.
 *
 *   - A permanent server rejection (4xx, non-401) → { ok: false } AND the row
 *     is left marked `failed` (visible, non-silent). This is the exact
 *     silent-swallow bug from Sprint 2 device QA.
 *   - A transient failure (network / 5xx) → { ok: true, queued: true } and the
 *     row stays `pending` so the sync engine retries — the offline-first
 *     contract still holds.
 *   - A clean server accept → { ok: true, queued: false }.
 *
 * The real localStore runs over a stateful AsyncStorage mock (same approach as
 * the syncEngine suite) so we can assert the row's true sync state.
 */
import React from 'react';
import { renderHook, act, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import {startAutoFlush} from '../../lib/syncEngine';
import { DataProvider, useData } from '../DataContext';
import { localStore } from '../../lib/localStore';
import * as txnApi from '../../api/transactions';
import * as tomoApi from '../../api/tomo';
import * as budgetApi from '../../api/budgets';
import { refreshAriWidget } from '../../widgets/updateWidget';
import { getCurrentMonth } from '../../utils/dateHelpers';
import { AiPermissionError } from '../../lib/aiPermission';
import type {Language} from '../../i18n/languages';
import type {Nudge} from '../../types';
import {getChatCopy} from '../../i18n/chatCopy';

jest.mock('../../widgets/updateWidget', () => ({ refreshAriWidget: jest.fn() }));
jest.mock('../../api/budgets', () => ({
  getBudgets: jest.fn().mockResolvedValue([]),
  getOverallBudget: jest.fn().mockResolvedValue(null),
  saveOverallBudget: jest.fn(),
}));

jest.mock('../PrivacyContext', () => ({ usePrivacy: () => ({ isPrivate: false }) }));
let mockLanguage:Language='en';
jest.mock('../../i18n/LanguageContext', () => ({ useLanguage: () => ({ language: mockLanguage }) }));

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
    },
  };
});

jest.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: jest.fn(() => `uuid-${++n}`) };
});
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('../../lib/ledgerStorage', () => require('../../lib/testSupport/ledgerStorageMock'));

// ApiError is the branch signal addTransaction keys on; provide a real class
// without pulling in the heavy client.ts (supabase/securestore) dependency tree.
jest.mock('../../api/client', () => {
  class ApiError extends Error {
    status: number;
    body: unknown;
    constructor(status: number, message: string, body?: unknown) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.body = body;
    }
  }
  return { __esModule: true, ApiError };
});

jest.mock('../../api/transactions', () => ({
  addTransaction: jest.fn(),
  deleteTransaction: jest.fn(),
  updateTransaction: jest.fn(),
  getTransactions: jest.fn(),
  getTransactionChanges: jest.fn(),
  getSummary: jest.fn().mockResolvedValue(null),
}));
jest.mock('../../api/tomo', () => ({
  chatWithTomo: jest.fn(),
  getNudge: jest.fn(),
  getInsights: jest.fn(),
}));
jest.mock('../../lib/requestSession', () => ({
  requestAccountId: () => 'test-user',
  requestSessionRevision: () => 1,
}));

// Keep the provider's background machinery inert.
jest.mock('../../lib/syncEngine', () => ({
  ...jest.requireActual('../../lib/syncEngine'),
  startAutoFlush: jest.fn(() => () => {}),
}));
jest.mock('../../lib/recurringEngine', () => ({
  checkAndGenerateDue: jest.fn().mockResolvedValue([]),
}));
jest.mock('../../hooks/useOfflineCache', () => ({
  useOfflineCache: () => ({
    fetchWithCache: (_key: string, fn: () => unknown) => fn(),
  }),
}));
jest.mock('../../lib/analytics', () => ({
  track: jest.fn(),
  bucketAmount: jest.fn(() => '100-500'),
}));
jest.mock('../../config/sentry', () => ({ addBreadcrumb: jest.fn(), captureError: jest.fn() }));
let mockAccount = 'test-user';
let mockMoneyProfile:Record<string,unknown> = {country:'US',currency:'USD',countrySetupRequired:false};
jest.mock('../AuthContext', () => ({
  useAuth: () => ({ user: { id: mockAccount, ...mockMoneyProfile } }),
}));

const { ApiError } = jest.requireMock('../../api/client') as {
  ApiError: new (s: number, m: string, b?: unknown) => Error;
};

const input = {
  type: 'expense',
  amount: 200,
  category: 'food',
  description: 'lunch',
  note: '',
  date: '2026-07-03',
};

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <DataProvider>{children}</DataProvider>
);

beforeEach(async () => {
  mockAccount = 'test-user';
  mockLanguage='en';
  mockMoneyProfile = {country:'US',currency:'USD',countrySetupRequired:false};
  await localStore.clear();
  jest.clearAllMocks();
  (txnApi.getTransactionChanges as jest.Mock).mockResolvedValue({ changes: [], nextCursor: 0, hasMore: false });
});

it('never displays an old-language nudge or lets its late reply overwrite the new language',async()=>{
 let finishEnglish!:(value:Nudge)=>void;
 jest.mocked(tomoApi.getNudge).mockImplementationOnce(()=>new Promise(resolve=>{finishEnglish=resolve;}));
 const {result,rerender}=renderHook(()=>useData(),{wrapper});
 let old!:Promise<void>;
 act(()=>{old=result.current.fetchNudge();});
 mockLanguage='fr';rerender({});
 expect(result.current.nudge).toBeNull();
 expect(result.current.chatHistory[0].content).toBe(getChatCopy('fr').intro);
 const french:Nudge={id:'language-fixture',type:'tip',emoji:'',title:'Votre bilan',message:'Vos données enregistrées',trigger:'reflection',actionPrompt:'Voir mes données',action:'open_report',experimentVariant:'priority_v2'};
 jest.mocked(tomoApi.getNudge).mockResolvedValueOnce(french);
 await act(async()=>{await result.current.fetchNudge();});
 expect(tomoApi.getNudge).toHaveBeenLastCalledWith('fr');
 expect(result.current.nudge?.title).toBe('Votre bilan');
 await act(async()=>{finishEnglish({...french,title:'Old English reply'});await old;});
 expect(result.current.nudge?.title).toBe('Votre bilan');
});

it.each([
 {country:'JP',currency:'JPY',countrySetupRequired:true},
 {country:'KW',currency:'KWD',countrySetupRequired:false,moneyContract:'currency-v1'},
 {country:'KW',currency:'KWD',countrySetupRequired:false,moneyContract:'currency-v2',currencyMinorUnit:2,reportTimezone:'UTC'},
])('does not mount financial state or sync before a verified money profile',profile=>{
 mockMoneyProfile = profile;
 const view=render(<DataProvider><Text>Account setup or recovery</Text></DataProvider>);
 expect(view.getByText('Account setup or recovery')).toBeTruthy();
 expect(startAutoFlush).not.toHaveBeenCalled();
 expect(txnApi.getTransactionChanges).not.toHaveBeenCalled();
 expect(refreshAriWidget).not.toHaveBeenCalled();
});

it('preserves a recurring income category through pause and resume including synced payloads',async()=>{
  (txnApi.addTransaction as jest.Mock).mockImplementation(async payload=>({...payload,userId:'test-user',serverRevision:1,createdAt:'2026-12-04T10:00:00Z',updatedAt:'2026-12-04T10:00:00Z'}));
  const {result}=renderHook(()=>useData(),{wrapper});
  await act(async()=>{await result.current.addTransaction({...input,type:'income',category:'salary',isRecurring:true,recurrenceRule:'weekly'});});
  const [base]=await localStore.getAll();
  (txnApi.updateTransaction as jest.Mock).mockImplementation(async (id,patch)=>({...base,...patch,id,userId:'test-user',serverRevision:2,updatedAt:'2026-12-04T10:01:00Z'}));
  for(const isPaused of [true,false]){
    await act(async()=>{await result.current.updateTransaction(base.id,{isPaused});});
    expect((await localStore.getAll())[0]).toMatchObject({category:'salary',type:'income',isPaused});
    expect(txnApi.updateTransaction).toHaveBeenLastCalledWith(base.id,expect.objectContaining({category:'salary',isPaused}));
  }
});

it.each(['income','expense'])('stops future repeats while preserving booked %s and generated children',async type=>{
  (txnApi.addTransaction as jest.Mock).mockImplementation(async payload=>({...payload,userId:'test-user',serverRevision:1,createdAt:'2026-12-04T10:00:00Z',updatedAt:'2026-12-04T10:00:00Z'}));
  const {result}=renderHook(()=>useData(),{wrapper});
  const category=type==='income'?'salary':'food';
  await act(async()=>{await result.current.addTransaction({...input,type,category,isRecurring:true,recurrenceRule:'weekly'});});
  const [base]=await localStore.getAll();
  await localStore.create({...input,type:type as 'income'|'expense',category,parentRecurringId:base.id,date:'2026-12-11'});
  (txnApi.updateTransaction as jest.Mock).mockImplementation(async (id,patch)=>({...base,...patch,id,userId:'test-user',serverRevision:2,updatedAt:'2026-12-04T10:01:00Z'}));
  await act(async()=>{await result.current.updateTransaction(base.id,{isRecurring:false,isPaused:true});});
  const rows=await localStore.getAll();
  expect(rows).toHaveLength(2);expect(rows.reduce((sum,row)=>sum+row.amount,0)).toBe(input.amount*2);
  expect(rows.find(row=>row.id===base.id)).toMatchObject({isRecurring:false,isPaused:true,category});
  expect(rows.find(row=>row.parentRecurringId===base.id)).toBeTruthy();
  expect(txnApi.deleteTransaction).not.toHaveBeenCalled();
  expect(txnApi.updateTransaction).toHaveBeenCalledWith(base.id,expect.objectContaining({isRecurring:false,isPaused:true,category}));
});

it('remounts financial state before another account renders', async () => {
  const { result, rerender } = renderHook(() => useData(), { wrapper });
  await act(async () => { await result.current.addTransaction(input); });
  expect(result.current.transactions).toHaveLength(1);
  mockAccount = 'another-account';
  rerender(undefined);
  expect(result.current.transactions).toEqual([]);
  expect(result.current.summary).toBeNull();
});

it('loads the current overall budget for the widget on Home load and refresh', async () => {
  const month = getCurrentMonth();
  const overall = { userId: 'test-user', month, limit: 200 };
  (budgetApi.getOverallBudget as jest.Mock).mockResolvedValue(overall);
  const { result } = renderHook(() => useData(), { wrapper });
  await act(async () => { await result.current.fetchAll(); });
  expect(budgetApi.getOverallBudget).toHaveBeenCalledWith(month);
  expect(refreshAriWidget).toHaveBeenLastCalledWith(expect.any(Array), [],
    expect.objectContaining({ ownerId: 'test-user', overallBudget: overall }));

  const changed = { ...overall, limit: 300 };
  (budgetApi.getOverallBudget as jest.Mock).mockResolvedValue(changed);
  await act(async () => { await result.current.refresh(); });
  expect(result.current.overallBudget).toEqual(changed);
  expect(refreshAriWidget).toHaveBeenLastCalledWith(expect.any(Array), [],
    expect.objectContaining({ overallBudget: changed }));
});

it('updates the widget context after saving or clearing an overall budget', async () => {
  const month = getCurrentMonth();
  const { result } = renderHook(() => useData(), { wrapper });
  for (const limit of [200, null]) {
    const saved = { userId: 'test-user', month, limit };
    (budgetApi.saveOverallBudget as jest.Mock).mockResolvedValue(saved);
    await act(async () => {
      expect(await result.current.saveOverallBudget({ month, limit })).toEqual(saved);
    });
    expect(refreshAriWidget).toHaveBeenLastCalledWith(expect.any(Array), [],
      expect.objectContaining({ overallBudget: saved }));
  }
});

it('pulls a versioned server change into the account store', async () => {
  (txnApi.getTransactionChanges as jest.Mock).mockResolvedValue({
    changes: [{ cursor: 1, id: 'remote-one', deleted: false, record: {
      id: 'remote-one', userId: 'test-user', amount: 42, type: 'expense',
      category: 'food', description: 'second device', note: '',
      date: '2026-10-02', month: '2026-10',
      createdAt: '2026-10-02T00:00:00Z', updatedAt: '2026-10-02T00:00:00Z',
      serverRevision: 1,
    } }], nextCursor: 1, hasMore: false,
  });
  const { result } = renderHook(() => useData(), { wrapper });
  await act(async () => { await result.current.fetchTransactions(); });
  expect((await localStore.getAll()).find(row => row.id === 'remote-one')?.amount).toBe(42);
  expect(await localStore.getChangeCursor()).toBe(1);
});

describe('DataContext.addTransaction — no silent failures (B1)', () => {
  it('surfaces a permanent 4xx rejection and marks the row failed', async () => {
    (txnApi.addTransaction as jest.Mock).mockRejectedValue(
      new ApiError(400, 'amount must be positive')
    );

    const { result } = renderHook(() => useData(), { wrapper });

    let outcome: Awaited<ReturnType<typeof result.current.addTransaction>>;
    await act(async () => {
      outcome = await result.current.addTransaction(input);
    });

    expect(outcome!.ok).toBe(false);
    if (!outcome!.ok) expect(outcome!.message).toMatch(/amount must be positive/);

    // The row was NOT dropped — it's persisted and flagged failed, not synced.
    const pending = await localStore.getPending();
    expect(pending).toHaveLength(1);
    expect(pending[0].syncStatus).toBe('failed');
  });

  it('treats a network/5xx failure as safely queued for retry', async () => {
    (txnApi.addTransaction as jest.Mock).mockRejectedValue(
      new ApiError(503, 'service unavailable')
    );

    const { result } = renderHook(() => useData(), { wrapper });

    let outcome: Awaited<ReturnType<typeof result.current.addTransaction>>;
    await act(async () => {
      outcome = await result.current.addTransaction(input);
    });

    expect(outcome!.ok).toBe(true);
    if (outcome!.ok) expect(outcome!.queued).toBe(true);

    const pending = await localStore.getPending();
    expect(pending).toHaveLength(1);
    expect(pending[0].retryableFailure).toBe(true);
  });

  it('confirms a clean save with queued=false', async () => {
    (txnApi.addTransaction as jest.Mock).mockResolvedValue({
      id: 'uuid-1',
      userId: 'u1',
      updatedAt: '2026-07-03T10:00:00Z',
      serverRevision: 1,
    });

    const { result } = renderHook(() => useData(), { wrapper });

    let outcome: Awaited<ReturnType<typeof result.current.addTransaction>>;
    await act(async () => {
      outcome = await result.current.addTransaction(input);
    });

    expect(outcome!.ok).toBe(true);
    if (outcome!.ok) expect(outcome!.queued).toBe(false);

    const pending = await localStore.getPending();
    expect(pending).toHaveLength(0); // synced → nothing left to reconcile
  });

  it('surfaces a permanent 4xx rejection on the edit path too', async () => {
    // Seed a synced row via a successful add.
    (txnApi.addTransaction as jest.Mock).mockResolvedValue({
      id: 'uuid-1',
      userId: 'u1',
      updatedAt: '2026-07-03T10:00:00Z',
      serverRevision: 1,
    });
    const { result } = renderHook(() => useData(), { wrapper });
    await act(async () => {
      await result.current.addTransaction(input);
    });
    const [row] = await localStore.getAll();

    // Now the edit is permanently rejected by the server.
    (txnApi.updateTransaction as jest.Mock).mockRejectedValue(
      new ApiError(422, 'category invalid')
    );

    let outcome: Awaited<ReturnType<typeof result.current.updateTransaction>>;
    await act(async () => {
      outcome = await result.current.updateTransaction(row.id, { amount: 999 });
    });

    expect(outcome!.ok).toBe(false);
    if (!outcome!.ok) expect(outcome!.message).toMatch(/category invalid/);

    const pending = await localStore.getPending();
    expect(pending).toHaveLength(1);
    expect(pending[0].syncStatus).toBe('failed'); // edit flagged, not silently lost
  });

  it('keeps a 409 edit conflict calm for the engine to reconcile', async () => {
    (txnApi.addTransaction as jest.Mock).mockResolvedValue({
      id: 'uuid-1',
      userId: 'u1',
      updatedAt: '2026-07-03T10:00:00Z',
      serverRevision: 1,
    });
    const { result } = renderHook(() => useData(), { wrapper });
    await act(async () => {
      await result.current.addTransaction(input);
    });
    const [row] = await localStore.getAll();

    (txnApi.updateTransaction as jest.Mock).mockRejectedValue(
      new ApiError(409, 'stale baseline')
    );

    let outcome: Awaited<ReturnType<typeof result.current.updateTransaction>>;
    await act(async () => {
      outcome = await result.current.updateTransaction(row.id, { amount: 999 });
    });

    // The local correction remains present and requires explicit review.
    expect(outcome!.ok).toBe(false);
  });
});

describe('DataContext.askTomo — explicit completion signal', () => {
  it('restores history without a fake connection failure when AI sharing is declined', async () => {
    (tomoApi.chatWithTomo as jest.Mock).mockRejectedValue(new AiPermissionError());
    const { result } = renderHook(() => useData(), { wrapper });
    const previous = result.current.chatHistory;
    await act(async () => {
      await expect(result.current.askTomo('Private question')).rejects.toBeInstanceOf(AiPermissionError);
    });
    expect(result.current.chatHistory).toEqual(previous);
    expect(result.current.tomoLoading).toBe(false);
  });
  it('returns true only when the provider response succeeds', async () => {
    (tomoApi.chatWithTomo as jest.Mock).mockResolvedValue({ response: 'A useful answer' });
    const { result } = renderHook(() => useData(), { wrapper });

    let completed = false;
    await act(async () => {
      completed = await result.current.askTomo('Review this month');
    });

    expect(completed).toBe(true);
  });

  it('returns false when the request fails so nudge completion is not recorded', async () => {
    (tomoApi.chatWithTomo as jest.Mock).mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useData(), { wrapper });

    let completed = true;
    await act(async () => {
      completed = await result.current.askTomo('Review this month');
    });

    expect(completed).toBe(false);
  });
});
