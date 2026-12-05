/** Run only from backend/tests/verify_mobile_transaction_bridge_postgres.py.
 * Two independent mobile storage states use the real HTTP transaction API. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { localStore } from '../localStore';
import { flushPending } from '../syncEngine';
import { observeRequestAccount, requestSessionRevision } from '../requestSession';
import * as transactions from '../../api/transactions';

let mockDevice: 'a' | 'b' = 'a';
let mockLoseReply = false;
const mockStores: Record<'a' | 'b', Record<string, string>> = { a: {}, b: {} };
const mockKeys: Record<'a' | 'b', Record<string, string>> = { a: {}, b: {} };

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockStores[mockDevice][key] ?? null),
    setItem: jest.fn(async (key: string, value: string) => { mockStores[mockDevice][key] = value; }),
    removeItem: jest.fn(async (key: string) => { delete mockStores[mockDevice][key]; }),
    multiRemove: jest.fn(async (keys: string[]) => { keys.forEach(key => delete mockStores[mockDevice][key]); }),
  },
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('expo-crypto', () => require('../testSupport/expoCryptoNodeMock'));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockKeys[mockDevice][key] ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => { mockKeys[mockDevice][key] = value; }),
  deleteItemAsync: jest.fn(async (key: string) => { delete mockKeys[mockDevice][key]; }),
}));
jest.mock('../../config/sentry', () => ({ addBreadcrumb: jest.fn(), captureError: jest.fn() }));
jest.mock('../analytics', () => ({ track: jest.fn() }));
jest.mock('../../api/client', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const http = require('node:http');
  class ApiError extends Error {
    status: number; body: unknown;
    constructor(status: number, message: string, body?: unknown) {
      super(message); this.status = status; this.body = body;
    }
  }
  return {
    ApiError,
    apiRequest: async (path: string, options: RequestInit = {}) => {
      const { status, body } = await new Promise<{ status: number; body: Record<string, unknown> }>((resolve, reject) => {
        const req = http.request(`${process.env.ARI_E2E_API_BASE}${path}`, {
          method: options.method ?? 'GET',
          headers: { 'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.ARI_E2E_TOKEN}` },
        }, (res: { statusCode: number; on: (name: string, callback: (part?: string) => void) => void }) => {
          let raw = '';
          res.on('data', part => { raw += part; });
          res.on('end', () => {
            try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
            catch (error) { reject(error); }
          });
        });
        req.on('error', reject);
        req.end(options.body ?? undefined);
      });
      if (status < 200 || status >= 300) throw new ApiError(status, String(body.error ?? 'API failed'), body);
      if (mockLoseReply && path === '/transactions' && options.method === 'POST') {
        mockLoseReply = false;
        throw new ApiError(0, 'Response lost after server commit');
      }
      return body;
    },
  };
});

async function device(name: 'a' | 'b') {
  await localStore.detach();
  mockDevice = name;
}

async function pull() {
  const owner = process.env.ARI_E2E_USER!;
  const cursor = await localStore.getChangeCursor();
  const revision = await localStore.beginRefresh();
  const page = await transactions.getTransactionChanges(cursor);
  expect(await localStore.applyChanges(page.changes, page.nextCursor,
    owner, requestSessionRevision(), revision)).toBe(true);
  return page;
}

const run = process.env.ARI_E2E_API_BASE ? it : it.skip;
run('offline first store reaches second store through disposable PostgreSQL', async () => {
  expect(AsyncStorage).toBeTruthy();
  observeRequestAccount(process.env.ARI_E2E_USER!);
  await device('a');
  const created = await localStore.create({ type: 'expense', amount: 100,
    category: 'food', description: 'offline', note: '', date: '2026-10-02' });
  await device('b');
  expect((await pull()).changes).toHaveLength(0);
  await device('a');
  mockLoseReply = true;
  await flushPending();
  expect((await localStore.getPending())[0].inFlight?.operationId).toBeTruthy();
  await localStore.detach(); // process-kill-style cache loss after lost reply
  await flushPending();
  expect(await localStore.getPending()).toHaveLength(0);
  await device('b');
  expect((await pull()).changes).toHaveLength(1); // replay did not create an event
  expect((await localStore.getAll())[0].amount).toBe(100);

  await device('a');
  await localStore.update(created.id, { amount: 200 });
  await flushPending();
  await device('b');
  await pull();
  expect((await localStore.getAll())[0].amount).toBe(200);

  await device('a');
  await localStore.softDelete(created.id);
  await flushPending();
  await device('b');
  await pull();
  expect(await localStore.getAll()).toEqual([]);
  expect(await localStore.getChangeCursor()).toBe(3);
}, 30_000);
