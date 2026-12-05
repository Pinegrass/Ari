import {getExpoPushToken} from './push';
import {registerPushToken} from '../api/push';
import {requestAccountId, requestSessionRevision} from './requestSession';
import {saveNotificationPreferences, type NotificationPreferences} from '../api/notificationPreferences';

/** Authentication restores existing permission silently; Settings owns prompting. */
export async function restorePushRegistration(owner: string, enabled: boolean): Promise<void> {
  if (!enabled || requestAccountId() !== owner) return;
  const revision = requestSessionRevision();
  const token = await getExpoPushToken({requestPermission:false});
  if (token && revision === requestSessionRevision() && requestAccountId() === owner) await registerPushToken(token);
}

/** Called only by the user's explicit Save action, never by mounting Settings. */
export async function persistNotificationPreferences(value: NotificationPreferences): Promise<NotificationPreferences> {
  const owner = requestAccountId(), revision = requestSessionRevision();
  const current = () => !!owner && owner === requestAccountId() && revision === requestSessionRevision();
  if (!current()) throw new Error('Account changed');
  const token = value.push ? await getExpoPushToken({requestPermission:true}) : null;
  if (!current()) throw new Error('Account changed');
  if (value.push && !token) throw new Error('Enable device notifications before saving push preferences');
  const saved = await saveNotificationPreferences(value);
  if (!current()) throw new Error('Account changed');
  if (token && saved.push) await registerPushToken(token);
  if (!current()) throw new Error('Account changed');
  return saved;
}
