import { Alert } from 'react-native';
import { getAiPermissionCopy } from '../i18n/aiPermissionCopy';
import type { Language } from '../i18n/languages';
import { requestAccountId, requestSessionRevision } from './requestSession';

export const AI_PERMISSION_VERSION = 'interactive-v1';

export class AiPermissionError extends Error {
  constructor() { super('AI request not authorized'); this.name = 'AiPermissionError'; }
}

let showing = false;

/** One explicit permission per interactive provider request. No stored opt-in,
 * no implied permission from tracking consent, and no reuse across accounts.
 * Returns a guard to recheck immediately before starting the HTTP request.
 */
export async function requireAiPermission(
  kind: 'parse' | 'chat', language: Language, stillCurrent: () => boolean = () => true,
): Promise<() => void> {
  const owner = requestAccountId(), revision = requestSessionRevision();
  const assertCurrent = () => {
    if (!owner || owner !== requestAccountId() || revision !== requestSessionRevision() || !stillCurrent()) {
      throw new AiPermissionError();
    }
  };
  assertCurrent();
  if (showing) throw new AiPermissionError();
  showing = true;
  const copy = getAiPermissionCopy(language);
  let allowed = false;
  try {
    allowed = await new Promise<boolean>((resolve) => {
      Alert.alert(copy.title, copy[kind], [
        { text: copy.cancel, style: 'cancel', onPress: () => resolve(false) },
        { text: copy.allow, onPress: () => resolve(true) },
      ], { cancelable: true, onDismiss: () => resolve(false) });
    });
  } finally { showing = false; }
  if (!allowed) throw new AiPermissionError();
  assertCurrent();
  return assertCurrent;
}
