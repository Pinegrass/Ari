import {LegacyUpgradeRequiredError} from '../lib/legacyUpgrade';
import { apiRequest } from './client';
import type { SavingsGoal } from '../types';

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

export const updateSavingsGoal = (id: string, data: Partial<SavingsGoal>):Promise<SavingsGoal> => {
  if(Object.prototype.hasOwnProperty.call(data,'currentAmount'))return Promise.reject(new LegacyUpgradeRequiredError('goals'));
  return apiRequest<SavingsGoal>(`/savings-goals/${id}`, {method:'PUT',body:JSON.stringify(data)});
};

export const contributeToGoal = (_id: string, _amount: number):Promise<SavingsGoal> =>
  Promise.reject(new LegacyUpgradeRequiredError('goals'));

export const deleteSavingsGoal = (id: string) =>
  apiRequest<{ message: string }>(`/savings-goals/${id}`, {
    method: 'DELETE',
  });
