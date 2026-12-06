import { apiRequest } from './client';
import { scrubPII } from '../utils/piiFilter';
import type { Category, TransactionType } from '../types';
import { AI_PERMISSION_VERSION, AiPermissionError, requireAiPermission, type AiPermissionPresenter } from '../lib/aiPermission';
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
export const AI_PARSE_PERMISSION_TIMEOUT_MS = 60_000;
export const AI_PARSE_REQUEST_TIMEOUT_MS = 15_000;
export class AiParseTimeoutError extends Error {
  constructor() { super('AI suggestion timed out'); this.name = 'AiParseTimeoutError'; }
}

export const parseExpenseAI = async (
  text: string, language: Language = 'en', stillCurrent?: () => boolean,
  options: { signal?: AbortSignal; presentPermission?: AiPermissionPresenter } = {},
): Promise<AiParseResult> => {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  options.signal?.addEventListener('abort', cancel, { once: true });
  if (options.signal?.aborted) controller.abort();
  // Race the whole async stage, not only fetch's headers. A stalled vault,
  // response body or shared auth refresh must not strand the entry UI.
  const bounded = <T>(work: () => Promise<T>, ms: number): Promise<T> => new Promise((resolve, reject) => {
    if (controller.signal.aborted) { reject(new AiPermissionError()); return; }
    let settled = false;
    const finish = (done: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      controller.signal.removeEventListener('abort', aborted);
      done();
    };
    const aborted = () => finish(() => reject(new AiPermissionError()));
    const timer = setTimeout(() => {
      finish(() => reject(new AiParseTimeoutError()));
      controller.abort();
    }, ms);
    controller.signal.addEventListener('abort', aborted, { once: true });
    try {
      work().then(value => finish(() => resolve(value)), error => finish(() => reject(error)));
    } catch (error) { finish(() => reject(error)); }
  });
  try {
    const permission = () => requireAiPermission('parse', language, stillCurrent, {
      signal: controller.signal, present: options.presentPermission,
    });
    // Only the in-sheet presenter can be removed on expiry. Native Alert has
    // no programmatic dismissal; keep its lock until its own action/dismissal.
    const assertCurrent = options.presentPermission
      ? await bounded(permission, AI_PARSE_PERMISSION_TIMEOUT_MS) : await permission();
    assertCurrent();
    const result = await bounded(() => apiRequest<AiParseResult>('/parse/expense', {
      method: 'POST', signal: controller.signal,
      headers: { 'X-Ari-AI-Permission': AI_PERMISSION_VERSION },
      body: JSON.stringify({ text: scrubPII(text) }),
    }), AI_PARSE_REQUEST_TIMEOUT_MS);
    assertCurrent();
    return result;
  } finally {
    options.signal?.removeEventListener('abort', cancel);
    controller.abort();
  }
};
