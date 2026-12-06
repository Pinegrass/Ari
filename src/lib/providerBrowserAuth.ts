import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import { browserAuthConfiguration, supabase, retireSupabaseClient } from './supabase';
import { beginAuthAttempt, assertAuthAttempt, persistAuthToken, type AuthAttempt } from './authLifecycle';

export type ProviderAuthResult = { ok: boolean; cancelled?: boolean; error?: string; reauthToken?: string; attempt?: AuthAttempt };
const REDIRECT = 'ari://auth/callback';

/** Memory-only PKCE verifier binds the callback to this exact provider flow. */
export async function browserProviderSignIn(provider: 'google' | 'apple', expectedUserId?: string): Promise<ProviderAuthResult> {
  try {
    const attempt = expectedUserId ? undefined : await beginAuthAttempt();
    if (attempt) retireSupabaseClient();
    // auth-js falls back to plain PKCE without WebCrypto on React Native.
    // Use installed native Expo cryptography for both entropy and S256.
    const { url, key } = browserAuthConfiguration();
    const bytes = Crypto.getRandomValues(new Uint8Array(32));
    const verifier = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
    const challenge = (await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier,
      { encoding: Crypto.CryptoEncoding.BASE64 })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const authorize = new URL(`${url}/auth/v1/authorize`);
    authorize.searchParams.set('provider', provider);
    authorize.searchParams.set('redirect_to', REDIRECT);
    authorize.searchParams.set('code_challenge', challenge);
    authorize.searchParams.set('code_challenge_method', 's256');
    if (provider === 'google') authorize.searchParams.set('prompt', 'select_account');
    const result = await WebBrowser.openAuthSessionAsync(authorize.toString(), REDIRECT, { preferEphemeralSession: Boolean(expectedUserId) });
    if (result.type !== 'success') return { ok: false, cancelled: true };
    const callback = new URL(result.url);
    if (`${callback.protocol}//${callback.host}${callback.pathname}` !== REDIRECT
        || callback.searchParams.has('error') || !callback.searchParams.get('code')) throw new Error('Invalid callback');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    let session: { access_token: string; refresh_token: string };
    try {
      const response = await fetch(`${url}/auth/v1/token?grant_type=pkce`, { method: 'POST',
        signal: controller.signal, headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ auth_code: callback.searchParams.get('code'), code_verifier: verifier }) });
      if (!response.ok) throw new Error('Sign-in failed');
      session = await response.json();
    } finally { clearTimeout(timeout); }
    if (!session || typeof session.access_token !== 'string' || !session.access_token
        || typeof session.refresh_token !== 'string' || !session.refresh_token) throw new Error('Incomplete session');
    const { data: verified, error: verificationError } = await supabase.auth.getUser(session.access_token);
    if (verificationError || !verified.user) throw new Error('Identity unavailable');
    if (expectedUserId) return verified.user.id === expectedUserId
      ? { ok: true, reauthToken: session.access_token }
      : { ok: false, error: 'Use the same account to confirm deletion.' };
    assertAuthAttempt(attempt!);
    const auth = supabase.auth;
    const { error: adoptionError } = await auth.setSession(session);
    if (adoptionError) throw new Error('Could not save session');
    await persistAuthToken(attempt!, session.access_token, verified.user.id);
    return { ok: true, attempt };
  } catch { return { ok: false, error: 'Sign-in failed. Please try again.' }; }
}
