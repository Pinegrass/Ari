import { deleteAccountRequest } from './client';
import { currentBillAccount, eraseDeletedAccountBills } from '../lib/bills';
import { requestAccountId } from '../lib/requestSession';
import { markAccountDeleted } from '../lib/accountStorage';
import { localStore } from '../lib/localStore';
import { eraseDeletedAccountContributions } from './savingsGoals';
import { eraseOfflineCacheForAccount } from '../lib/offlineCache';
import { eraseDeletedAccountDismissals } from '../lib/nudgeDismissals';
import { eraseDeletedAccountStreak } from '../lib/streaks';
import { eraseDeletedAccountProfile } from '../lib/accountProfileCache';
import { eraseDeletedAccountWidget } from '../lib/widgetData';
import { eraseDeletedAccountSetupDraft } from '../lib/accountSetupDraft';
import { pushWidgetUpdate } from '../widgets/updateWidget';

export const deleteAccount = async (confirmation: string | { reauthToken: string }) => {
  const owner = currentBillAccount();
  if (!owner || owner !== requestAccountId()) throw new Error('Account identity must be verified before deletion');
  let localBillCleanupComplete = false;
  let localDataCleanupComplete = false;
  const result = await deleteAccountRequest(confirmation, async () => {
    // Server success is authoritative. A local failure must never replay DELETE.
    let fenced = false;
    try { await markAccountDeleted(owner); fenced = true; } catch { /* Continue every erasure. */ }
    const results = await Promise.allSettled([
      eraseDeletedAccountBills(owner).then(() => { localBillCleanupComplete = true; }),
      localStore.eraseDeletedAccount(owner),
      eraseDeletedAccountContributions(owner),
      eraseOfflineCacheForAccount(owner),
      eraseDeletedAccountDismissals(owner),
      eraseDeletedAccountStreak(owner),
      eraseDeletedAccountProfile(owner),
      eraseDeletedAccountWidget(owner),
      eraseDeletedAccountSetupDraft(owner),
    ]);
    localDataCleanupComplete = fenced && results.every(item => item.status === 'fulfilled');
    await pushWidgetUpdate().catch(() => {});
  });
  return { ...result, localBillCleanupComplete, localDataCleanupComplete };
};
