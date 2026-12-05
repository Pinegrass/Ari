import AsyncStorage from '@react-native-async-storage/async-storage';
import { markAccountDeleted } from '../../lib/accountStorage';
import * as SecureStore from 'expo-secure-store';
import { apiRequest, ApiError } from '../client';
import { contributeToGoal, getPendingGoalContribution, PendingGoalContributionError, eraseDeletedAccountContributions } from '../savingsGoals';

let mockAccount = 'alice';
let mockRevision = 1;
const mockDisk = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({__esModule:true, default:{
 getItem: jest.fn(async (key:string)=>mockDisk.get(key) ?? null),
 setItem: jest.fn(async (key:string,value:string)=>{mockDisk.set(key,value);}),
}}));
const mockVault = new Map<string, string>();
jest.mock('../../lib/requestSession', () => ({
  requestAccountId: () => mockAccount, requestSessionRevision: () => mockRevision,
}));
jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  getItemAsync: jest.fn(async (key: string) => mockVault.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => { mockVault.set(key, value); }),
  deleteItemAsync: jest.fn(async (key: string) => { mockVault.delete(key); }),
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => '12345678-1234-4234-8234-123456789abc' }));
jest.mock('../client', () => ({
  apiRequest: jest.fn(),
  ApiError: class ApiError extends Error {
    status: number;
    constructor(code: number, message: string) { super(message); this.status = code; }
  },
}));

beforeEach(() => {
  jest.clearAllMocks(); mockDisk.clear(); mockVault.clear(); mockAccount = 'alice'; mockRevision = 1;
  (apiRequest as jest.Mock).mockImplementation(async (path: string) =>
    path.endsWith('contribution-contract') ? { contract: 'goal-contribution-v1' }
      : { id: 'goal', currentAmount: 100 });
});

it('reuses the persisted operation after a lost reply and rejects a different contribution', async () => {
  (apiRequest as jest.Mock).mockImplementation(async (path: string) => {
    if (path.endsWith('contribution-contract')) return { contract: 'goal-contribution-v1' };
    throw new ApiError(0, 'lost reply');
  });
  await expect(contributeToGoal('goal', 100)).rejects.toThrow('lost reply');
  const original = await getPendingGoalContribution();
  await expect(contributeToGoal('other-goal', 200)).rejects.toBeInstanceOf(PendingGoalContributionError);
  (apiRequest as jest.Mock).mockImplementation(async (path: string) =>
    path.endsWith('contribution-contract') ? { contract: 'goal-contribution-v1' } : { id: 'goal', currentAmount: 100 });
  await contributeToGoal('goal', 100);
  const sends = (apiRequest as jest.Mock).mock.calls.filter(([path]) => path.endsWith('/contribute'));
  expect(sends).toHaveLength(2);
  expect(sends[0][1].body).toEqual(sends[1][1].body);
  expect(JSON.parse(sends[1][1].body).operationId).toEqual(original?.operationId);
  expect(await getPendingGoalContribution()).toBeNull();
});

it('does not mutate on an old backend or failed durable vault write', async () => {
  (apiRequest as jest.Mock).mockResolvedValueOnce({});
  await expect(contributeToGoal('goal', 100)).rejects.toThrow('needs an update');
  expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
  (SecureStore.setItemAsync as jest.Mock).mockRejectedValueOnce(new Error('storage full'));
  await expect(contributeToGoal('goal', 100)).rejects.toThrow('storage full');
  expect((apiRequest as jest.Mock).mock.calls.every(([path]) => path.endsWith('contribution-contract'))).toBe(true);
});

it('retains the old owner journal and refuses stale success after account switch', async () => {
  let finish: (value: unknown) => void = () => {};
  (apiRequest as jest.Mock).mockImplementation(async (path: string) => {
    if (path.endsWith('contribution-contract')) return { contract: 'goal-contribution-v1' };
    return new Promise(resolve => { finish = resolve; });
  });
  const request = contributeToGoal('goal', 100);
  while (!(apiRequest as jest.Mock).mock.calls.some(([path]) => path.endsWith('/contribute'))) await Promise.resolve();
  mockAccount = 'bob'; mockRevision++;
  finish({ id: 'goal', currentAmount: 100 });
  await expect(request).rejects.toThrow('Account session changed');
  expect(mockVault.has('ari_goal_contribution_v2.alice')).toBe(true);
  expect(await getPendingGoalContribution()).toBeNull();
});

it('preserves an unreadable journal and conflict receipt instead of silently starting again', async () => {
  mockVault.set('ari_goal_contribution_v2.alice', 'unreadable');
  await expect(contributeToGoal('goal', 100)).rejects.toThrow();
  expect(mockVault.get('ari_goal_contribution_v2.alice')).toBe('unreadable');
  mockVault.clear();
  (apiRequest as jest.Mock).mockImplementation(async (path: string) => {
    if (path.endsWith('contribution-contract')) return { contract: 'goal-contribution-v1' };
    throw new ApiError(409, 'conflict');
  });
  await expect(contributeToGoal('goal', 100)).rejects.toThrow('conflict');
  expect(await getPendingGoalContribution()).toMatchObject({ goalId: 'goal', amount: 100 });
});

it('keeps an explicit recovery operation even after another action acknowledged its journal', async () => {
  const retry = { goalId: 'goal', amount: 100, operationId: '789abcde-1234-4234-8234-123456789abc' };
  await contributeToGoal('goal', 100, retry);
  expect(await getPendingGoalContribution()).toBeNull();
  await contributeToGoal('goal', 100, retry);
  const sends = (apiRequest as jest.Mock).mock.calls.filter(([path]) => path.endsWith('/contribute'));
  expect(sends).toHaveLength(2);
  expect(JSON.parse(sends[0][1].body).operationId).toBe(retry.operationId);
  expect(sends[1][1].body).toEqual(sends[0][1].body);
});

it('erases a captured owner journal, preserves the current owner and fences future contributions', async () => {
 mockVault.set('ari_goal_contribution_v2.alice', 'pending A');
 mockVault.set('ari_goal_contribution_v2.bob', 'pending B');
 await markAccountDeleted('alice');
 mockAccount = 'bob'; mockRevision++;
 await eraseDeletedAccountContributions('alice');
 expect(mockVault.get('ari_goal_contribution_v2.bob')).toBe('pending B');
 expect(mockVault.has('ari_goal_contribution_v2.alice')).toBe(false);
 mockAccount = 'alice'; mockRevision++;
 await expect(contributeToGoal('goal', 100)).rejects.toThrow('deleted');
 expect(apiRequest).not.toHaveBeenCalled();
 expect(AsyncStorage.getItem).toHaveBeenCalled();
});
