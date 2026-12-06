import { apiRequest, ApiError } from './client';
import type { User, RegisterPayload } from '../types';
import { currentBillAccount, exportOwnedBills } from '../lib/bills';
import { requestAccountId, requestSessionRevision } from '../lib/requestSession';
import {isMoneyProfileReady} from '../utils/moneyProfile';

// refresh_token is optional so the frontend keeps working against a backend
// that hasn't been redeployed with the refresh_token field yet. The Supabase
// auto-refresh path is a no-op in that case; user just sees the legacy 1h
// access_token TTL until backend catches up.
export interface AuthSessionResponse {
  verificationRequired?: false;
  token: string;
  refresh_token?: string;
  user: User;
}

export interface VerificationRequiredResponse {
  verificationRequired: true;
}

export const login = async (email: string, password: string) => {
  const session = await apiRequest<AuthSessionResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  validateMoneyProfile(session.user);
  return session;
};

export const register = async (_payload: RegisterPayload): Promise<AuthSessionResponse | VerificationRequiredResponse> => {
  throw new ApiError(403, 'Use Google or Apple to create an account.', { code: 'social_signup_required' });
};

/** Refuse provider login against an older API that silently assumes INR. */
export const getProviderProfile = async () => {
  const user = await getMe();
  if (typeof user.countrySetupRequired !== 'boolean') throw new ApiError(426, 'Sign-in requires the updated Ari service.');
  return user;
};

function validateMoneyProfile(user: User): User {
  if (user.countrySetupRequired !== true && !isMoneyProfileReady(user)) throw new ApiError(426, 'Updated account currency support required.', {code:'unsupported_money_contract'});
  return user;
}
export const getMe = async () => validateMoneyProfile(await apiRequest<User>('/auth/me'));

/** Server account records plus this device's verified-owner local bills. */
export interface DataExport {
  exported_at: string;
  profile: User;
  transactions: unknown[];
  budgets: unknown[];
  savings_goals: unknown[];
  tax_profile: unknown | null;
  categories: unknown[];
  todo_notes: unknown[];
  feedback: unknown[];
}

export const exportMyData = async () => {
  const owner = currentBillAccount();
  const revision = requestSessionRevision();
  if (!owner || requestAccountId() !== owner) throw new Error('Export account unavailable');
  const [data, local] = await Promise.all([apiRequest<DataExport>('/auth/export'), exportOwnedBills()]);
  if (requestSessionRevision() !== revision || requestAccountId() !== owner
      || currentBillAccount() !== owner || local.ownerId !== owner || data.profile.id !== owner) {
    throw new Error('Export account changed');
  }
  return { ...data, localBills: local.bills, exportScope: {
    serverAccountRecords: true, currentDeviceOwnedBills: true,
    otherDeviceBills: false, unassignedLegacyBills: false, unsyncedTransactionsIncluded: false,
    atomicAcrossServerAndDevice: false,
  } };
};

export interface PatchMePayload {
  name?: string;
  upiVpa?: string | null;
  monthlyIncome?: number | null;
  /** ISO 3166-1 alpha-2. Backend also syncs `currency` to the new locale. */
  country?: string;
  reportTimezone?: string;
}

/** PATCH /api/auth/me — update a small subset of profile fields. */
export const patchMe = async (payload: PatchMePayload) =>
  validateMoneyProfile(await apiRequest<User>('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }));

/** First-run selection is a separate, idempotent server contract. */
export const completeOnboarding = async (name: string, country: string, currency: string, timezone: string) =>
  validateMoneyProfile(await apiRequest<User>('/auth/onboarding', { method: 'POST',
    body: JSON.stringify({ contract: 'provider-onboarding-v2', name, country, currency, timezone }) }));
