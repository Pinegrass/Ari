import { apiRequest, ApiError } from './client';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { requestAccountId, requestSessionRevision } from '../lib/requestSession';
import type { SavingsGoal } from '../types';
import { assertAccountStorageActive, withAccountStorage } from '../lib/accountStorage';

export const getSavingsGoals = () =>
  apiRequest<SavingsGoal[]>('/savings-goals');

export const createSavingsGoal = (data: {
  name: string;
  targetAmount: number;
  currentAmount?: number;
  targetDate?: string;
  icon?: string;
  color?: string;
}) => apiRequest<SavingsGoal>('/savings-goals', {
  method: 'POST',
  body: JSON.stringify(data),
});

export const updateSavingsGoal = (id: string, data: Partial<SavingsGoal>) =>
  apiRequest<SavingsGoal>(`/savings-goals/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });

export const confirmGoalCurrency = (id: string, currency: string) =>
  apiRequest<SavingsGoal>(`/savings-goals/${id}/confirm-currency`, {
    method: 'POST', body: JSON.stringify({ currency, confirmed: true }),
  });

export type PendingGoalContribution = { goalId: string; amount: number; operationId: string };
export class PendingGoalContributionError extends Error {
  constructor(public readonly pending: PendingGoalContribution) {
    super('Retry the previous contribution before starting another.');
  }
}
let contributionChain: Promise<unknown> = Promise.resolve();
const pendingKey = (account: string) => `ari_goal_contribution_v2.${account}`;
const active = (account: string | null, revision: number) => {
  if (!account || requestAccountId() !== account || requestSessionRevision() !== revision) {
    throw new Error('Account session changed during contribution');
  }
};
function parsePending(raw: string): PendingGoalContribution {
  const value = JSON.parse(raw) as PendingGoalContribution;
  if (typeof value.goalId !== 'string' || !value.goalId || !Number.isFinite(value.amount)
      || value.amount <= 0 || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.operationId)) {
    throw new Error('Saved contribution needs recovery');
  }
  return value;
}
export async function getPendingGoalContribution(): Promise<PendingGoalContribution | null> {
  const account = requestAccountId();
  const revision = requestSessionRevision();
  active(account, revision);
  await assertAccountStorageActive(account);
  const raw = await SecureStore.getItemAsync(pendingKey(account!));
  active(account, revision);
  return raw ? parsePending(raw) : null;
}

/** Persist in the platform vault before the request. Never replay to an old
 * backend that ignores operation IDs, or across an account/session change. */
export function contributeToGoal(id: string, amount: number, retry?: PendingGoalContribution): Promise<SavingsGoal> {
  const account = requestAccountId();
  const revision = requestSessionRevision();
  const run = contributionChain.then(async () => {
    active(account, revision);
    await assertAccountStorageActive(account);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Invalid contribution');
    if (retry && (parsePending(JSON.stringify(retry)).goalId !== id || retry.amount !== amount)) throw new Error('Saved contribution does not match');
    const contract = await apiRequest<{ contract: string }>('/savings-goals/contribution-contract');
    active(account, revision);
    if (contract.contract !== 'goal-contribution-v1') throw new Error('Contribution service needs an update');
    const key = pendingKey(account!);
    const raw = await SecureStore.getItemAsync(key);
    active(account, revision);
    let pending: PendingGoalContribution;
    if (raw) {
      pending = parsePending(raw);
      if (pending.goalId !== id || pending.amount !== amount || (retry && retry.operationId !== pending.operationId)) throw new PendingGoalContributionError(pending);
    } else {
      pending = retry ?? { goalId: id, amount, operationId: Crypto.randomUUID() };
      const encoded = JSON.stringify(pending);
      await withAccountStorage(account, async () => {
        active(account, revision);
        await assertAccountStorageActive(account);
        await SecureStore.setItemAsync(key, encoded, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
        if (await SecureStore.getItemAsync(key) !== encoded) throw new Error('Contribution could not be saved securely');
      });
    }
    active(account, revision);
    await assertAccountStorageActive(account);
    active(account, revision);
    try {
      const goal = await apiRequest<SavingsGoal>(`/savings-goals/${pending.goalId}/contribute`, {
        method: 'POST', body: JSON.stringify({ amount: pending.amount, operationId: pending.operationId }),
      });
      active(account, revision);
      await SecureStore.deleteItemAsync(key);
      active(account, revision);
      return goal;
    } catch (error) {
      if (requestAccountId() === account && requestSessionRevision() === revision
          && error instanceof ApiError && [400, 404, 428].includes(error.status)) {
        await SecureStore.deleteItemAsync(key);
      }
      throw error;
    }
  });
  contributionChain = run.then(() => undefined, () => undefined);
  return run;
}

/** Drain earlier contribution attempts, then erase only the confirmed owner. */
export function eraseDeletedAccountContributions(account: string): Promise<void> {
  const erase = () => withAccountStorage(account, async () => {
    const key = pendingKey(account);
    await SecureStore.deleteItemAsync(key);
    if (await SecureStore.getItemAsync(key)) throw new Error('Contribution cleanup was not confirmed');
  });
  const run = contributionChain.then(erase, erase);
  contributionChain = run.then(() => undefined, () => undefined);
  return run;
}

export const deleteSavingsGoal = (id: string) =>
  apiRequest<{ message: string }>(`/savings-goals/${id}`, {
    method: 'DELETE',
  });
