import { eraseDeletedAccountSetupDraft } from '../../lib/accountSetupDraft';
import { markAccountDeleted } from '../../lib/accountStorage';
import { localStore } from '../../lib/localStore';
import { eraseDeletedAccountContributions } from '../savingsGoals';
import { eraseOfflineCacheForAccount } from '../../lib/offlineCache';
import { eraseDeletedAccountDismissals } from '../../lib/nudgeDismissals';
import { eraseDeletedAccountStreak } from '../../lib/streaks';
import { eraseDeletedAccountProfile } from '../../lib/accountProfileCache';
import { eraseDeletedAccountWidget } from '../../lib/widgetData';
import { deleteAccount } from '../account';
import { deleteAccountRequest } from '../client';
import { currentBillAccount, eraseDeletedAccountBills } from '../../lib/bills';
import { observeRequestAccount, resetRequestSession } from '../../lib/requestSession';
jest.mock('../../lib/accountSetupDraft',()=>({eraseDeletedAccountSetupDraft:jest.fn().mockResolvedValue(undefined)}));
jest.mock('../../lib/accountStorage', () => ({ markAccountDeleted: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../../lib/localStore', () => ({ localStore: { eraseDeletedAccount: jest.fn().mockResolvedValue(undefined) } }));
jest.mock('../savingsGoals', () => ({ eraseDeletedAccountContributions: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../../lib/offlineCache', () => ({ eraseOfflineCacheForAccount: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../../lib/nudgeDismissals', () => ({ eraseDeletedAccountDismissals: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../../lib/streaks', () => ({ eraseDeletedAccountStreak: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../../lib/accountProfileCache', () => ({ eraseDeletedAccountProfile: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../../lib/widgetData', () => ({ eraseDeletedAccountWidget: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../../widgets/updateWidget', () => ({ pushWidgetUpdate: jest.fn().mockResolvedValue(undefined) }));
jest.mock('../client', () => ({ deleteAccountRequest: jest.fn() }));
jest.mock('../../lib/bills', () => ({ currentBillAccount: jest.fn(), eraseDeletedAccountBills: jest.fn().mockResolvedValue(undefined) }));
beforeEach(() => {
  jest.clearAllMocks(); resetRequestSession(); observeRequestAccount('owner-a');
  jest.mocked(currentBillAccount).mockReturnValue('owner-a');
  jest.mocked(deleteAccountRequest).mockImplementation(async (_password, confirmed) => { await confirmed(); return { message: 'deleted' }; });
});
it('does not erase local bills on rejected or uncertain server deletion', async () => {
  jest.mocked(deleteAccountRequest).mockRejectedValueOnce(new Error('offline'));
  await expect(deleteAccount('password')).rejects.toThrow('offline');
  expect(eraseDeletedAccountBills).not.toHaveBeenCalled();
  expect(markAccountDeleted).not.toHaveBeenCalled();
});
it('captures owner before server deletion can sign out or switch the account', async () => {
  jest.mocked(deleteAccountRequest).mockImplementationOnce(async (_password, confirmed) => {
    jest.mocked(currentBillAccount).mockReturnValue('owner-b'); observeRequestAccount('owner-b');
    await confirmed();
    return { message: 'deleted' } as never;
  });
  expect((await deleteAccount('password')).localDataCleanupComplete).toBe(true);
  for (const erase of [markAccountDeleted, localStore.eraseDeletedAccount, eraseDeletedAccountContributions, eraseOfflineCacheForAccount, eraseDeletedAccountDismissals, eraseDeletedAccountStreak, eraseDeletedAccountProfile, eraseDeletedAccountWidget, eraseDeletedAccountSetupDraft]) expect(erase).toHaveBeenCalledWith('owner-a');
  expect(eraseDeletedAccountBills).toHaveBeenCalledWith('owner-a');
});

it('reports local cleanup failure separately without retrying a confirmed server deletion', async () => {
  jest.mocked(eraseDeletedAccountBills).mockRejectedValueOnce(new Error('storage unavailable'));
  expect(await deleteAccount('password')).toEqual({ message: 'deleted', localBillCleanupComplete: false, localDataCleanupComplete: false });
  expect(deleteAccountRequest).toHaveBeenCalledTimes(1);
});

it('does not claim cleanup or guess an owner when only an unverified session was cached', async () => {
  jest.mocked(currentBillAccount).mockReturnValueOnce(null);
  await expect(deleteAccount('password')).rejects.toThrow('identity must be verified');
  expect(deleteAccountRequest).not.toHaveBeenCalled();
  expect(eraseDeletedAccountBills).not.toHaveBeenCalled();
  expect(markAccountDeleted).not.toHaveBeenCalled();
});

it('refuses mismatched bound bill owner and request account before sending deletion', async () => {
  observeRequestAccount('owner-b');
  await expect(deleteAccount('password')).rejects.toThrow('identity must be verified');
  expect(deleteAccountRequest).not.toHaveBeenCalled();
});

it('continues all erasures when the durable fence fails and reports incomplete cleanup', async () => {
  jest.mocked(markAccountDeleted).mockRejectedValueOnce(new Error('storage unavailable'));
  const result = await deleteAccount('password');
  expect(result.localDataCleanupComplete).toBe(false);
  expect(result.localBillCleanupComplete).toBe(true);
  expect(localStore.eraseDeletedAccount).toHaveBeenCalledWith('owner-a');
  expect(eraseDeletedAccountContributions).toHaveBeenCalledWith('owner-a');
  expect(eraseDeletedAccountWidget).toHaveBeenCalledWith('owner-a');
  expect(deleteAccountRequest).toHaveBeenCalledTimes(1);
});

it('reports failed widget erasure separately from server success without replay', async () => {
 jest.mocked(eraseDeletedAccountWidget).mockRejectedValueOnce(new Error('widget cleanup unavailable'));
 const result=await deleteAccount('password');
 expect(result.localDataCleanupComplete).toBe(false);
 expect(result.localBillCleanupComplete).toBe(true);
 expect(deleteAccountRequest).toHaveBeenCalledTimes(1);
});

it('reports a failed setup draft erasure without replaying confirmed server deletion',async()=>{
 jest.mocked(eraseDeletedAccountSetupDraft).mockRejectedValueOnce(new Error('draft storage unavailable'));
 const result=await deleteAccount('password');expect(result.localDataCleanupComplete).toBe(false);
 expect(eraseDeletedAccountSetupDraft).toHaveBeenCalledWith('owner-a');expect(deleteAccountRequest).toHaveBeenCalledTimes(1);
});
