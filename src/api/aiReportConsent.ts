import { apiRequest } from './client';

export const SCHEDULED_AI_NOTICE = 'scheduled-reports-v1';
export interface AiReportConsent { enabled: boolean; noticeVersion: string; providers: string[]; updatedAt: string | null }

function validate(value: AiReportConsent): AiReportConsent {
  if (typeof value?.enabled !== 'boolean' || value.noticeVersion !== SCHEDULED_AI_NOTICE
      || !Array.isArray(value.providers) || value.providers.length !== 2
      || !value.providers.includes('Google Gemini') || !value.providers.includes('DeepSeek')) {
    throw new Error('Updated AI report preferences required');
  }
  return value;
}
export const getAiReportConsent = async () => validate(await apiRequest<AiReportConsent>('/auth/ai-report-consent'));
export const saveAiReportConsent = async (enabled: boolean) => validate(await apiRequest<AiReportConsent>('/auth/ai-report-consent', {
  method: 'PUT', body: JSON.stringify({ enabled, noticeVersion: SCHEDULED_AI_NOTICE }),
}));
