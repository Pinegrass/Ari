import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { signInWithApple } from '../appleAuth';
import { secureStorage } from '../secureStorage';
import { supabase, createTransientAuthClient } from '../supabase';
import { trackAuthAttempt, trackAuthResult } from '../authTelemetry';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'fresh-nonce', digestStringAsync: jest.fn(async () => 'hashed-nonce'), CryptoDigestAlgorithm: { SHA256: 'SHA-256' } }));
jest.mock('../providerBrowserAuth', () => ({ browserProviderSignIn: jest.fn() }));
jest.mock('expo-apple-authentication', () => ({
  isAvailableAsync: jest.fn(),
  signInAsync: jest.fn(),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));
jest.mock('../supabase', () => ({
  retireSupabaseClient: jest.fn(),
  isSupabaseConfigured: jest.fn(() => true),
  createTransientAuthClient: jest.fn(),
  supabase: {
    auth: {
      signInWithIdToken: jest.fn(),
      updateUser: jest.fn(),
    },
  },
}));
jest.mock('../secureStorage', () => ({
  secureStorage: { setItem: jest.fn(), getItemStrict: jest.fn(async () => `header.${btoa(JSON.stringify({sub:'owner'}))}.signature`) },
}));
jest.mock('../../config/sentry', () => ({
  addBreadcrumb: jest.fn(),
  captureError: jest.fn(),
  Sentry: { captureMessage: jest.fn() },
}));
jest.mock('../authTelemetry', () => ({
  trackAuthAttempt: jest.fn(),
  trackAuthResult: jest.fn(),
}));

describe('Apple authentication telemetry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Platform as { OS: string }).OS = 'ios';
    (AppleAuthentication.isAvailableAsync as jest.Mock).mockResolvedValue(true);
    (AppleAuthentication.signInAsync as jest.Mock).mockResolvedValue({
      identityToken: 'identity-token',
      fullName: null,
    });
    (supabase.auth.signInWithIdToken as jest.Mock).mockResolvedValue({
      data: { session: { access_token: `header.${btoa(JSON.stringify({sub:'owner'}))}.signature`, user: {id:'owner'} } },
      error: null,
    });
    (secureStorage.setItem as jest.Mock).mockResolvedValue(undefined);
  });

  it('records every successful provider stage', async () => {
    await expect(signInWithApple()).resolves.toMatchObject({ ok: true, attempt: {generation:expect.any(Number)} });

    expect(trackAuthAttempt).toHaveBeenCalledWith(expect.objectContaining({
      provider: 'apple',
      stage: 'configuration',
    }));
    expect(trackAuthResult).toHaveBeenCalledWith(expect.objectContaining({
      provider: 'apple',
      stage: 'supabase_exchange',
      outcome: 'success',
    }));
    expect(trackAuthResult).toHaveBeenCalledWith(expect.objectContaining({
      provider: 'apple',
      stage: 'session_persisted',
      outcome: 'success',
    }));
  });

  it('records provider cancellation instead of dropping the result event', async () => {
    (AppleAuthentication.signInAsync as jest.Mock).mockRejectedValue({
      code: 'ERR_REQUEST_CANCELED',
    });

    await expect(signInWithApple()).resolves.toEqual({ ok: false, cancelled: true });
    expect(trackAuthResult).toHaveBeenCalledWith(expect.objectContaining({
      provider: 'apple',
      stage: 'provider_picker',
      outcome: 'cancelled',
      errorCode: 'provider_cancelled',
    }));
  });
});

it('binds the Apple challenge to the Supabase exchange with a fresh nonce', async () => {
  (Platform as { OS: string }).OS = 'ios';
  (AppleAuthentication.isAvailableAsync as jest.Mock).mockResolvedValue(true);
  (AppleAuthentication.signInAsync as jest.Mock).mockResolvedValue({ identityToken: 'fixture', fullName: null });
  (supabase.auth.signInWithIdToken as jest.Mock).mockResolvedValue({ data: { session: { access_token: 'proof' } }, error: null });
  await signInWithApple();
  expect(AppleAuthentication.signInAsync).toHaveBeenCalledWith(expect.objectContaining({ nonce: 'hashed-nonce' }));
  expect(supabase.auth.signInWithIdToken).toHaveBeenCalledWith(expect.objectContaining({ nonce: 'fresh-nonce' }));
});
it.each(['owner', 'other'])('reauthentication for %s does not replace or persist the active account', async uid => {
  jest.clearAllMocks();
  (Platform as { OS: string }).OS = 'ios';
  (AppleAuthentication.isAvailableAsync as jest.Mock).mockResolvedValue(true);
  (AppleAuthentication.signInAsync as jest.Mock).mockResolvedValue({ identityToken: 'fixture', fullName: null });
  const exchange = jest.fn().mockResolvedValue({ data: { session: { access_token: 'proof', user: { id: uid } } }, error: null });
  jest.mocked(createTransientAuthClient).mockReturnValue({ auth: { signInWithIdToken: exchange } } as never);
  const result = await signInWithApple('owner');
  expect(result.ok).toBe(uid === 'owner');
  expect(result.reauthToken).toBe(uid === 'owner' ? 'proof' : undefined);
  expect(supabase.auth.signInWithIdToken).not.toHaveBeenCalled();
  expect(secureStorage.setItem).not.toHaveBeenCalled();
});
