import { apiRequest } from './client';
import type { ChatMessage, Nudge, Insight } from '../types';
import { scrubPII } from '../utils/piiFilter';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isLanguage, notificationLanguage } from '../i18n/languages';
import { AI_PERMISSION_VERSION, requireAiPermission } from '../lib/aiPermission';
import { requestSessionRevision } from '../lib/requestSession';

export const chatWithTomo = async (message: string, history: ChatMessage[]) => {
  const revision = requestSessionRevision();
  const savedLanguage = await AsyncStorage.getItem('ari_language').catch(() => null);
  const language = isLanguage(savedLanguage) ? savedLanguage : 'en';
  const assertCurrent = await requireAiPermission('chat', language, () => revision === requestSessionRevision());
  // Spec §7 — MANDATORY: strip cards/accounts/OTPs/passwords before any AI call.
  const scrubbedMessage = scrubPII(message);
  const scrubbedHistory = history.slice(-8).map((m) =>
    m.role === 'user' ? { ...m, content: scrubPII(m.content) } : m,
  );
  assertCurrent();
  return apiRequest<{ response: string }>('/tomo/chat', {
    method: 'POST',
    headers: { 'Accept-Language': language, 'X-Ari-AI-Permission': AI_PERMISSION_VERSION },
    body: JSON.stringify({ message: scrubbedMessage, history: scrubbedHistory }),
  });
};

export const getNudge = (language = 'en') => apiRequest<Nudge | null>('/tomo/nudge', {headers:{'Accept-Language':notificationLanguage(language)}});

export const getInsights = (language = 'en') => apiRequest<{ insights: Insight[] }>('/insights', {headers:{'Accept-Language':notificationLanguage(language)}});

export const dismissNudge = (id: string) => apiRequest('/tomo/nudge/dismiss', { method: 'POST', body: JSON.stringify({ id }) });
