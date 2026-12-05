import { apiRequest } from './client';
import { scrubPII } from '../utils/piiFilter';
import type { Category, TransactionType } from '../types';
import { AI_PERMISSION_VERSION, requireAiPermission } from '../lib/aiPermission';
import type { Language } from '../i18n/languages';

export interface AiParseResult {
  amount: number;
  type: TransactionType;
  category: Category;
  merchant: string | null;
  description: string;
  date: string;         // YYYY-MM-DD
  confidence: number;   // 0–1
  parseSource: 'ai';
  rawInput: string;
}

/**
 * Optional AI parser, after a separate user action and explicit provider-sharing
 * permission. We scrub PII client-side before sending;
 * the backend does it again as defense in depth.
 *
 * Caller should handle:
 *   - network error (throws)
 *   - 400 / 503 from backend (throws)
 *   - confidence < 0.70 → show the confirmation modal before saving
 */
export const parseExpenseAI = async (text: string, language: Language = 'en', stillCurrent?: () => boolean) => {
  const assertCurrent = await requireAiPermission('parse', language, stillCurrent);
  assertCurrent();
  return apiRequest<AiParseResult>('/parse/expense', {
    method: 'POST',
    headers: { 'X-Ari-AI-Permission': AI_PERMISSION_VERSION },
    body: JSON.stringify({ text: scrubPII(text) }),
  });
};
