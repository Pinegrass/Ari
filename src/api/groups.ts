import { apiRequest } from './client';
import {assertGroupAmount,assertGroupCurrency,GroupCurrencyUnavailable} from '../utils/groupCurrency';
import {currencyMinorUnit} from '../utils/globalLocales';
import {toMinorUnits} from '../utils/moneyUnits';

function checkedGroup<T extends {currency:string|null}>(group:T):T{assertGroupCurrency(group?.currency);return group;}
function checkedExpense(expense:SharedExpense):SharedExpense{
  checkedGroup(expense);assertGroupAmount(expense.amount,expense.currency);
  if(!Array.isArray(expense.splits))throw new GroupCurrencyUnavailable();
  for(const split of expense.splits)assertGroupAmount(split.amount,expense.currency);
  const exponent=expense.currency?currencyMinorUnit(expense.currency):4;
  const total=expense.splits.reduce((sum,split)=>sum+toMinorUnits(split.amount,exponent)!,0);
  if(!Number.isSafeInteger(total)||total!==toMinorUnits(expense.amount,exponent))throw new GroupCurrencyUnavailable();
  return expense;
}

export interface GroupSummary {
  currency: string | null;
  id: string;
  name: string;
  emoji: string | null;
  createdAt: string;
  memberCount: number;
}

export interface GroupMember {
  id: string;
  name: string;
  upiVpa: string | null;
}

export interface GroupDetail {
  currency: string | null;
  id: string;
  name: string;
  emoji: string | null;
  createdBy: string;
  createdAt: string;
  members: GroupMember[];
}

export interface SharedExpenseSplit {
  id: string;
  owedBy: string;
  amount: number;
  settledAt: string | null;
  settlementMethod: string | null;
}

export interface SharedExpense {
  currency: string | null;
  id: string;
  groupId: string;
  paidBy: string;
  amount: number;
  description: string;
  category: string;
  date: string;
  createdAt: string;
  splits: SharedExpenseSplit[];
}

export interface BalancePair {
  debtor: GroupMember;
  creditor: GroupMember;
  amount: number;
}

export interface BalanceNet {
  user: GroupMember;
  net: number;
}

export interface BalancesResponse {
  currency: string | null;
  nets: BalanceNet[];
  pairs: BalancePair[];
}

// CRUD
export const createGroup = async(name: string, emoji?: string) =>
  checkedGroup(await apiRequest<GroupDetail>('/groups', {
    method: 'POST',
    body: JSON.stringify({ name, emoji }),
  }));

export const listGroups = async() => {
  const result=await apiRequest<{ groups: GroupSummary[] }>('/groups');result.groups.forEach(checkedGroup);return result;
};

export const getGroupDetail = async(gid: string) =>
  checkedGroup(await apiRequest<GroupDetail>(`/groups/${gid}`));

export const confirmGroupCurrency = async(gid: string, currency: string) => {
  assertGroupCurrency(currency);if(!currency)throw new GroupCurrencyUnavailable();
  const result=await apiRequest<{currency: string; amountsConverted: false}>(`/groups/${gid}/currency`, {
    method: 'PUT', body: JSON.stringify({currency, confirmExistingAmounts: true}),
  });
  if(result.currency!==currency||result.amountsConverted!==false)throw new GroupCurrencyUnavailable();return result;
};

export const archiveGroup = (gid: string) =>
  apiRequest<{ ok: boolean }>(`/groups/${gid}`, { method: 'DELETE' });

// Invites
export const createInvite = (gid: string) =>
  apiRequest<{ code: string; expiresAt: string }>(`/groups/${gid}/invites`, { method: 'POST' });

export const joinByCode = (code: string) =>
  apiRequest<{ groupId: string; joined?: boolean; alreadyMember?: boolean }>('/groups/join', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });

// Expenses
export interface SplitInput { userId: string; amount: number | string }

export const logSharedExpense = async(
  gid: string,
  payload: { id?: string; currency: string; amount: number; description: string; category: string; date: string; splits: SplitInput[] },
) => {
  assertGroupCurrency(payload.currency);if(!payload.currency)throw new GroupCurrencyUnavailable();
  assertGroupAmount(payload.amount,payload.currency);
  const exponent=currencyMinorUnit(payload.currency),total=toMinorUnits(payload.amount,exponent)!;
  if(total<=0||payload.amount>10_000_000||!payload.splits.length)throw new GroupCurrencyUnavailable();
  let splitTotal=0;const members=new Set<string>();
  for(const split of payload.splits){const units=toMinorUnits(split.amount,exponent);if(units===null||units<0||members.has(split.userId))throw new GroupCurrencyUnavailable();members.add(split.userId);splitTotal+=units;}
  if(splitTotal!==total)throw new GroupCurrencyUnavailable();
  const result=checkedExpense(await apiRequest<SharedExpense>(`/groups/${gid}/expenses`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }));
  if(result.currency!==payload.currency||result.amount!==payload.amount||(payload.id&&result.id!==payload.id))throw new GroupCurrencyUnavailable();return result;
};

export const listSharedExpenses = async(gid: string) => {
  const result=await apiRequest<{ expenses: SharedExpense[] }>(`/groups/${gid}/expenses`);result.expenses.forEach(checkedExpense);return result;
};

export const deleteSharedExpense = (gid: string, eid: string) =>
  apiRequest<{ ok: boolean }>(`/groups/${gid}/expenses/${eid}`, { method: 'DELETE' });

// Balances
export const getBalances = async(gid: string) => {
  const result=checkedGroup(await apiRequest<BalancesResponse>(`/groups/${gid}/balances`));
  result.nets.forEach(row=>assertGroupAmount(row.net,result.currency,true));result.pairs.forEach(row=>assertGroupAmount(row.amount,result.currency));return result;
};

// Settlement
export interface SettleResponse {
  upiLink?: string;
  settled?: boolean;
  settledAt?: string;
}

export const settleSplit = async(gid: string, sid: string, method: 'upi' | 'cash' | 'manual' | 'bank', currency: string) => {
  assertGroupCurrency(currency);if(!currency||(method==='upi'&&currency!=='INR'))throw new GroupCurrencyUnavailable();
  return apiRequest<SettleResponse>(`/groups/${gid}/splits/${sid}/settle`, {
    method: 'POST',
    body: JSON.stringify({ method, currency }),
  });
};

export const confirmUpiSettlement = async(gid: string, sid: string, currency: string) => {
  if(currency!=='INR')throw new GroupCurrencyUnavailable();
  return apiRequest<SettleResponse>(`/groups/${gid}/splits/${sid}/settle/confirm`, { method: 'POST', body: JSON.stringify({currency}) });
};
