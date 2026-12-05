import { apiRequest } from './client';
import type { ChatMessage, Nudge, Insight } from '../types';
import {LegacyUpgradeRequiredError} from '../lib/legacyUpgrade';

export const chatWithTomo = (_message: string, _history: ChatMessage[]):Promise<{response:string}> =>
  Promise.reject(new LegacyUpgradeRequiredError('ai'));

export const getNudge = () => apiRequest<Nudge>('/tomo/nudge');

export const getInsights = () => apiRequest<{ insights: Insight[] }>('/insights');
