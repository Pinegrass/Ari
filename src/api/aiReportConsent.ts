import { apiRequest } from './client';

export const SCHEDULED_AI_NOTICE = 'personalized-reports-v2';
export interface AiReportConsent { enabled: boolean; noticeVersion: string; savedNoticeVersion: string | null; processing: 'ari-recorded-data'; providers: string[]; updatedAt: string | null }

function validate(value: AiReportConsent): AiReportConsent {
  if (typeof value?.enabled !== 'boolean' || value.noticeVersion !== SCHEDULED_AI_NOTICE
      || value.processing !== 'ari-recorded-data' || !Array.isArray(value.providers) || value.providers.length !== 0
      || (value.savedNoticeVersion !== null && typeof value.savedNoticeVersion !== 'string')
      || (value.enabled && value.savedNoticeVersion !== SCHEDULED_AI_NOTICE)) {
    throw new Error('Updated personalized report preferences required');
  }
  return value;
}
export const getAiReportConsent = async () => validate(await apiRequest<AiReportConsent>('/auth/ai-report-consent'));
export const saveAiReportConsent = async (enabled: boolean) => validate(await apiRequest<AiReportConsent>('/auth/ai-report-consent', {
  method: 'PUT', body: JSON.stringify({ enabled, noticeVersion: SCHEDULED_AI_NOTICE }),
}));
