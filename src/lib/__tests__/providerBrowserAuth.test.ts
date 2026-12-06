import { browserProviderSignIn } from '../providerBrowserAuth';
import { supabase } from '../supabase';
import { secureStorage } from '../secureStorage';
import * as WebBrowser from 'expo-web-browser';
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));
jest.mock('../supabase', () => ({ retireSupabaseClient: jest.fn(), browserAuthConfiguration: () => ({ url: 'https://fixture.invalid', key: 'public-key' }), supabase: { auth: { setSession: jest.fn(), getUser: jest.fn() } } }));
jest.mock('expo-crypto', () => ({ getRandomValues: (values: Uint8Array) => values.fill(17), digestStringAsync: jest.fn(async () => 'known+digest/=='), CryptoDigestAlgorithm: { SHA256: 'SHA-256' }, CryptoEncoding: { BASE64: 'base64' } }));
const proof = `header.${btoa(JSON.stringify({sub:'owner'}))}.signature`;
jest.mock('../secureStorage', () => ({ secureStorage: { setItem: jest.fn(), getItemStrict: jest.fn(async () => `header.${btoa(JSON.stringify({sub:'owner'}))}.signature`) } }));
const exchange = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = exchange;
  exchange.mockResolvedValue({ ok: true, json: async () => ({ access_token: proof, refresh_token: 'refresh' }) });
  jest.mocked(supabase.auth.getUser).mockResolvedValue({ data: { user: { id: 'owner' } }, error: null } as never);
  jest.mocked(WebBrowser.openAuthSessionAsync).mockResolvedValue({ type: 'success', url: 'ari://auth/callback?code=one-time-code' });
  jest.mocked(supabase.auth.setSession).mockResolvedValue({ error: null } as never);
});
it('exchanges a PKCE code before adopting a normal sign-in session', async () => {
  expect(await browserProviderSignIn('google')).toMatchObject({ ok: true, attempt: {generation:expect.any(Number)} });
  const options = exchange.mock.calls[0][1];
  expect(JSON.parse(options.body)).toEqual({ auth_code: 'one-time-code', code_verifier: '11'.repeat(32) });
  const authorize = new URL(jest.mocked(WebBrowser.openAuthSessionAsync).mock.calls[0][0]);
  expect(authorize.searchParams.get('code_challenge_method')).toBe('s256');
  expect(authorize.searchParams.get('code_challenge')).toBe('known-digest_');
  expect(supabase.auth.setSession).toHaveBeenCalledTimes(1);
  expect(secureStorage.setItem).toHaveBeenCalledWith('ari_token', proof);
});
it.each(['owner', 'other'])('never adopts the %s reauthentication session', async owner => {
  const result = await browserProviderSignIn('apple', owner);
  expect(result.ok).toBe(owner === 'owner');
  expect(result.reauthToken).toBe(owner === 'owner' ? proof : undefined);
  expect(supabase.auth.setSession).not.toHaveBeenCalled();
  expect(secureStorage.setItem).not.toHaveBeenCalled();
});
it.each(['ari://other/callback?code=bad', 'ari://auth/callback#access_token=unbound', 'ari://auth/callback?error=denied'])('rejects an unbound or invalid callback: %s', async url => {
  jest.mocked(WebBrowser.openAuthSessionAsync).mockResolvedValue({ type: 'success', url });
  expect((await browserProviderSignIn('google')).ok).toBe(false);
  expect(exchange).not.toHaveBeenCalled();
  expect(supabase.auth.setSession).not.toHaveBeenCalled();
});
it('cancellation leaves the original account untouched', async () => {
  jest.mocked(WebBrowser.openAuthSessionAsync).mockResolvedValue({ type: 'cancel' } as never);
  expect(await browserProviderSignIn('apple')).toEqual({ ok: false, cancelled: true });
  expect(exchange).not.toHaveBeenCalled();
  expect(secureStorage.setItem).not.toHaveBeenCalled();
});
