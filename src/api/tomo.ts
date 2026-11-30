import { apiRequest } from './client';
import type { ChatMessage, Nudge, Insight } from '../types';
import { scrubPII } from '../utils/piiFilter';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isLanguage } from '../i18n/languages';

export const chatWithTomo = async (message: string, history: ChatMessage[]) => {
  const savedLanguage = await AsyncStorage.getItem('ari_language').catch(() => null);
  const language = isLanguage(savedLanguage) ? savedLanguage : 'en';
  // Spec §7 — MANDATORY: strip cards/accounts/OTPs/passwords before any AI call.
  const scrubbedMessage = scrubPII(message);
  const scrubbedHistory = history.slice(-8).map((m) =>
    m.role === 'user' ? { ...m, content: scrubPII(m.content) } : m,
  );
  return apiRequest<{ response: string }>('/tomo/chat', {
    method: 'POST',
    headers: { 'Accept-Language': language },
    body: JSON.stringify({ message: scrubbedMessage, history: scrubbedHistory }),
  });
};

export const getNudge = () => apiRequest<Nudge | null>('/tomo/nudge');

export const getInsights = () => apiRequest<{ insights: Insight[] }>('/insights');

export const dismissNudge = (id: string) => apiRequest('/tomo/nudge/dismiss', { method: 'POST', body: JSON.stringify({ id }) });
