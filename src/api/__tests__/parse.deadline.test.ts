import { apiRequest } from '../client';
import { parseExpenseAI, AI_PARSE_REQUEST_TIMEOUT_MS, AiParseTimeoutError } from '../parse';
import { secureStorage } from '../../lib/secureStorage';
import { supabase } from '../../lib/supabase';
import { observeRequestAccount, resetRequestSession } from '../../lib/requestSession';

jest.mock('../../lib/authLifecycle', () => ({ loadLogoutFence: jest.fn().mockResolvedValue(false), authGeneration: () => 1, persistAuthToken: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../../config/sentry', () => ({ addBreadcrumb: jest.fn() }));
jest.mock('../../lib/secureStorage', () => ({ secureStorage: { getItem: jest.fn() } }));
jest.mock('../../lib/supabase', () => ({ isSupabaseConfigured: () => true, supabase: { auth: { refreshSession: jest.fn() } } }));
const fetchMock = jest.fn();
globalThis.fetch = fetchMock;
const token = `header.${btoa(JSON.stringify({ sub: 'fixture-owner' }))}.signature`;
const success = { amount: 42, type: 'expense', category: 'food', confidence: 0.9 };
const flush = async () => { for (let i = 0; i < 25; i++) await Promise.resolve(); };
const start = () => parseExpenseAI('Fictional example 42', 'en', () => true, { presentPermission: decide => decide(true) });
beforeEach(() => {
  jest.useFakeTimers(); jest.clearAllMocks(); resetRequestSession(); observeRequestAccount('fixture-owner');
  jest.mocked(secureStorage.getItem).mockResolvedValue(token);
});
afterEach(() => { jest.useRealTimers(); });

it.each(['vault', 'fetch', 'body'] as const)('bounds the entire %s stage and discards its late completion', async stage => {
  let finish!: (value: never) => void;
  const stalled = new Promise<never>(resolve => { finish = resolve; });
  if (stage === 'vault') jest.mocked(secureStorage.getItem).mockReturnValueOnce(stalled);
  fetchMock.mockImplementation(() => stage === 'fetch' ? stalled : Promise.resolve({ ok: true, status: 200, json: () => stage === 'body' ? stalled : Promise.resolve(success) }));
  const pending = start();
  const outcome = expect(pending).rejects.toBeInstanceOf(AiParseTimeoutError);
  await flush(); jest.advanceTimersByTime(AI_PARSE_REQUEST_TIMEOUT_MS); await outcome;
  if (stage !== 'vault') expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
  finish((stage === 'vault' ? token : stage === 'fetch' ? { ok: true, json: async () => success } : success) as never);
  await flush();
  expect(fetchMock).toHaveBeenCalledTimes(stage === 'vault' ? 0 : 1);
});

it('does not replay an aborted AI POST after shared refresh; an unrelated request can finish', async () => {
  type RefreshResult = Awaited<ReturnType<typeof supabase.auth.refreshSession>>;
  let refresh!: (value: RefreshResult) => void;
  jest.mocked(supabase.auth.refreshSession).mockImplementation(() => new Promise(resolve => { refresh = resolve; }));
  fetchMock.mockImplementation((_url, options) => Promise.resolve({ ok: options.headers.Authorization.endsWith('refreshed'), status: options.headers.Authorization.endsWith('refreshed') ? 200 : 401, json: async () => success }));
  const pending = start(); const outcome = expect(pending).rejects.toBeInstanceOf(AiParseTimeoutError);
  const other = apiRequest('/safe-read'); await flush();
  expect(supabase.auth.refreshSession).toHaveBeenCalledTimes(1);
  jest.advanceTimersByTime(AI_PARSE_REQUEST_TIMEOUT_MS); await outcome;
  refresh({ data: { session: { access_token: token.replace('signature', 'refreshed'), user: { id: 'fixture-owner' } } }, error: null } as RefreshResult);
  await expect(other).resolves.toEqual(success); await flush();
  expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/parse/expense'))).toHaveLength(1);
  expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/safe-read'))).toHaveLength(2);
});

it('aborts during explicit permission without transmitting text or accepting a late Allow', async () => {
  let decide!: (allowed: boolean) => void;
  const controller = new AbortController();
  const pending = parseExpenseAI('Private fixture text', 'en', () => true, { signal: controller.signal, presentPermission: decision => { decide = decision; } });
  const outcome = expect(pending).rejects.toMatchObject({ name: 'AiPermissionError' });
  controller.abort(); decide(true); await outcome;
  expect(fetchMock).not.toHaveBeenCalled();
});
