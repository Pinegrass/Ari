import { Alert } from 'react-native';
import { getAiPermissionCopy } from '../i18n/aiPermissionCopy';
import type { Language } from '../i18n/languages';
import { requestAccountId, requestSessionRevision } from './requestSession';

export const AI_PERMISSION_VERSION = 'interactive-v1';

export class AiPermissionError extends Error {
  constructor() { super('AI request not authorized'); this.name = 'AiPermissionError'; }
}

/** A caller may present the same per-request disclosure in its existing UI
 * host. This is a decision callback, never a reusable permission token. */
export type AiPermissionPresenter = (decide: (allowed: boolean) => void) => void | (() => void);

let showing = false;

/** One explicit permission per interactive provider request. No stored opt-in,
 * no implied permission from tracking consent, and no reuse across accounts.
 * Returns a guard to recheck immediately before starting the HTTP request.
 */
export async function requireAiPermission(
  kind: 'parse' | 'chat', language: Language, stillCurrent: () => boolean = () => true,
  options: { signal?: AbortSignal; present?: AiPermissionPresenter } = {},
): Promise<() => void> {
  const owner = requestAccountId(), revision = requestSessionRevision();
  const assertCurrent = () => {
    if (options.signal?.aborted || !owner || owner !== requestAccountId() || revision !== requestSessionRevision() || !stillCurrent()) {
      throw new AiPermissionError();
    }
  };
  assertCurrent();
  if (showing) throw new AiPermissionError();
  showing = true;
  const copy = getAiPermissionCopy(language);
  let allowed = false;
  try {
    allowed = await new Promise<boolean>((resolve, reject) => {
      let settled = false;
      let cleanup: void | (() => void);
      const finish = (decision: boolean) => {
        if (settled) return;
        settled = true;
        options.signal?.removeEventListener('abort', abort);
        try { cleanup?.(); } finally { resolve(decision); }
      };
      const abort = () => finish(false);
      options.signal?.addEventListener('abort', abort, { once: true });
      if (options.signal?.aborted) { finish(false); return; }
      try {
        if (options.present) {
          cleanup = options.present(finish);
          // Also clean a presenter that decided synchronously.
          if (settled) cleanup?.();
        } else {
          Alert.alert(copy.title, copy[kind], [
            { text: copy.cancel, style: 'cancel', onPress: () => finish(false) },
            { text: copy.allow, onPress: () => finish(true) },
          ], { cancelable: true, onDismiss: () => finish(false) });
        }
      } catch (error) {
        options.signal?.removeEventListener('abort', abort);
        settled = true;
        reject(error);
      }
    });
  } finally { showing = false; }
  if (!allowed) throw new AiPermissionError();
  assertCurrent();
  return assertCurrent;
}
