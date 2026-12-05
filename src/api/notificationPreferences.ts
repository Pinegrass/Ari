import { apiRequest } from './client';
import type { Language } from '../i18n/languages';
export interface NotificationPreferences {
  push: boolean; inApp: boolean;
  categories: { reports: boolean; spending: boolean; bills: boolean; habit: boolean };
  maxPerWeek: number; quietStart: number; quietEnd: number; timezone: string; language: Language;
}
export const getNotificationPreferences = () => apiRequest<NotificationPreferences>('/engagement/notification-preferences');
export interface NotificationCapabilities { dailyServiceEnabled: boolean; genericCheckinOwner: 'server'|'device' }
export const getNotificationCapabilities = () => apiRequest<NotificationCapabilities>('/engagement/notification-capabilities');
export const saveNotificationPreferences = (settings: NotificationPreferences) => apiRequest<NotificationPreferences>('/engagement/notification-preferences', { method: 'PATCH', body: JSON.stringify(settings) });
