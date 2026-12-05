import { observeRequestAccount, resetRequestSession, requestSessionRevision, requestAccountId } from '../lib/requestSession';
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { AppState } from 'react-native';
import * as authApi from '../api/auth';
import { ApiError } from '../api/client';
import { clearPushToken } from '../api/push';
import { restorePushRegistration } from '../lib/pushRegistration';
import { identifyUser, identifyRestoredUser, resetAnalytics, track } from '../lib/analytics';
import { signOutGoogle } from '../lib/socialAuth';
import { secureStorage } from '../lib/secureStorage';
import { localStore } from '../lib/localStore';
import { setBillAccount, isBillAccount, observeInitialBillSession } from '../lib/bills';
import { cancelTomoCheckins, refreshTomoCheckins } from '../hooks/useNotifications';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { addBreadcrumb, captureError, setUserContext, clearUserContext } from '../config/sentry';
import type { User } from '../types';
import { refreshEntitlements, syncRevenueCatUser } from '../lib/revenuecat';
import { clearAriWidget } from '../widgets/updateWidget';
import { cacheUser, readCachedUser, isProfileSessionCurrent } from '../lib/accountProfileCache';
import { localTokenOwner } from '../lib/sessionIdentity';
import {
  authApiErrorCode,
  trackAuthAttempt,
  trackAuthResult,
  type AuthProvider as AuthMethodProvider,
} from '../lib/authTelemetry';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** PATCH profile fields (name, country, monthlyIncome, upiVpa) and keep
   * context + cache in sync with the server-returned user. */
  completeOnboarding: (name: string, country: string, currency: string, timezone: string) => Promise<void>;
  updateProfile: (patch: authApi.PatchMePayload) => Promise<void>;
  /** Hydrate the context from an already-persisted session (e.g. after
   * Google OAuth or phone-OTP stash the access_token themselves). */
  refreshFromSession: (user: User, provider?: Exclude<AuthMethodProvider, 'email'>) => Promise<void>;
}

/**
 * Hand the Supabase client a session minted by our Flask backend so its
 * autoRefreshToken machinery owns the token from here on. We pass
 * refresh_token straight from the backend response — if the backend hasn't
 * been redeployed with that field yet, we skip the handoff and fall back to
 * the legacy single-token path (user logs out in 1h instead of staying in).
 */
async function adoptSessionIntoSupabase(
  accessToken: string,
  refreshToken: string | undefined,
): Promise<void> {
  if (!refreshToken) return;
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
  } catch (err) {
    // Non-fatal. Login still succeeded; auto-refresh is now off, which is
    // exactly the pre-fix behavior. Capture for visibility but don't bubble.
    captureError(err instanceof Error ? err : new Error('setSession failed'), {
      where: 'AuthContext.adoptSessionIntoSupabase',
    });
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const authEpoch = useRef(0);

  // Wrap the React setter so anywhere we update `user`, the AsyncStorage
  // cache stays in lockstep. Avoids subtle drift between cache + state.
  const setUserAndCache = useCallback((u: User | null) => {
    observeRequestAccount(u?.id ?? null);
    void setBillAccount(u?.id ?? null).catch(() => {});
    void cancelTomoCheckins().then(() => { if (u && !u.countrySetupRequired) return refreshTomoCheckins(); }).catch(() => {});
    setUser(u);
    void cacheUser(u);
  }, []);

  useEffect(() => {
    if (!user?.trialEndsAt) return;
    let active = true;
    const epoch = authEpoch.current;
    const refresh = () => {
      void authApi.getMe().then(async me => {
        if (active && me.id === user.id && await isProfileSessionCurrent(me.id)
            && epoch === authEpoch.current) setUserAndCache(me);
      }).catch(() => { /* Backend still enforces trial expiry while offline. */ });
    };
    const remaining = Date.parse(user.trialEndsAt) - Date.now();
    const timer = remaining > 0 ? setTimeout(refresh, Math.min(remaining + 1000, 2147483647)) : undefined;
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => { active = false; if (timer) clearTimeout(timer); subscription.remove(); };
  }, [user?.id, user?.trialEndsAt, setUserAndCache]);

  useEffect(() => {
    let active = true;
    const epoch = authEpoch.current;
    if (!user) {
      void syncRevenueCatUser(null).catch((error) => {
        if (__DEV__) console.warn('[RevenueCat] identity sync failed', error);
      });
      return;
    }
    // Login-time entitlement refresh: SDK-side Pro + server-side free means a
    // webhook was missed — the backend verifies with RevenueCat and repairs.
    void refreshEntitlements(String(user.id), user.tier)
      .then(async (pro) => {
        if (active && pro && user.tier !== 'pro' && await isProfileSessionCurrent(user.id)
            && epoch === authEpoch.current) {
          setUserAndCache({ ...user, tier: 'pro' });
        }
      })
      .catch((error) => {
        if (__DEV__) console.warn('[RevenueCat] entitlement refresh failed', error);
      });
    return () => { active = false; };
  }, [setUserAndCache, user]);

  // Cold-start hydration. The order matters:
  //   1. Read the cached User row first so the navigator can render Main
  //      immediately on warm relaunches (no Login flash).
  //   2. Then validate against /auth/me in the background. On a real 401 we
  //      clear everything; on any other failure (offline, 5xx, timeout) we
  //      keep what we have and the user stays signed in.
  useEffect(() => {
    let cancelled = false;
    const epoch = authEpoch.current;
    (async () => {
      try {
        const token = await secureStorage.getItem('ari_token');
        if (cancelled || epoch !== authEpoch.current) return;
        if (!token) {
          resetRequestSession();
          await cacheUser(null);
          if (!cancelled) setLoading(false);
          return;
        }

        const cached = await readCachedUser(token);
        if (cached && !cancelled && epoch === authEpoch.current) {
          observeRequestAccount(cached.id);
          setUser(cached);
          // Cached data is usable offline; server validation must not block navigation.
          setLoading(false);
        }

        addBreadcrumb('auth', 'startup: validating cached session');
        if (cancelled || epoch !== authEpoch.current) return;
        try {
          const me = await authApi.getMe();
          if (!cancelled && await isProfileSessionCurrent(me.id) && epoch === authEpoch.current) {
            setUserAndCache(me); identifyRestoredUser(me.id);
          }
        } catch (err) {
          const owner = localTokenOwner(token);
          if (err instanceof ApiError && err.status === 401 && owner
              && await isProfileSessionCurrent(owner) && epoch === authEpoch.current) {
            // Real auth failure — token is invalid or expired beyond refresh.
            addBreadcrumb('auth', 'startup: 401 from /me, clearing session', 'warning');
            resetRequestSession();
            resetAnalytics();
            await secureStorage.removeItem('ari_token');
            await cacheUser(null);
            if (!cancelled) { void setBillAccount(null).catch(() => {}); void cancelTomoCheckins(); setUser(null); }
          } else {
            // Transient (network, 5xx, server cold start). Keep the cached
            // user logged in — the navigator already showed them Main.
            addBreadcrumb(
              'auth',
              `startup: /me failed transiently (${err instanceof ApiError ? err.status : 'network'}), preserving session`,
              'warning',
            );
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [setUserAndCache]);

  // Mirror Supabase's auto-refreshed access_token into 'ari_token' so
  // apiRequest (which reads only that key) always sees a fresh token.
  // Without this hook the user's session expires after 1 hour even though
  // Supabase happily refreshed it in its own session store.
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let sub: { unsubscribe: () => void } | null = null;
    try {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if(event === 'SIGNED_OUT') {
          authEpoch.current += 1;
          resetRequestSession(); resetAnalytics();
          void secureStorage.removeItem('ari_token');
          void clearAriWidget().catch(() => {});
          void setBillAccount(null).catch(() => {}); void cancelTomoCheckins();
          setUser(null); setLoading(false); void cacheUser(null);
        }
        if(session?.user?.id) {
          observeRequestAccount(session.user.id);
          if (!isBillAccount(session.user.id)) {
            // INITIAL_SESSION precedes backend /me validation; it must not
            // discard a matching cold-start tap or authorize bill access.
            if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
              void observeInitialBillSession(session.user.id).catch(() => {});
            } else { void setBillAccount(null).catch(() => {}); }
            void cancelTomoCheckins();
          }
        }
        if (event === 'TOKEN_REFRESHED' && session?.access_token) {
          addBreadcrumb('auth', 'TOKEN_REFRESHED — mirroring to ari_token');
          void secureStorage.setItem('ari_token', session.access_token);
        }
      });
      sub = data.subscription;
    } catch (err) {
      captureError(err instanceof Error ? err : new Error('onAuthStateChange wiring failed'), {
        where: 'AuthContext.subscribeAuthState',
      });
    }
    return () => {
      try { sub?.unsubscribe(); } catch { /* noop */ }
    };
  }, []);

  // Register the device's Expo push token with the backend. Silent
  // failure is fine — push notifications are an opportunistic channel.
  const attemptPushRegister = async (profile: User) => {
    try {
      await restorePushRegistration(profile.id, profile.pushNotificationsEnabled === true);
    } catch {
      /* noop */
    }
  };

  const login = useCallback(async (email: string, password: string) => {
    authEpoch.current += 1;
    addBreadcrumb('auth', 'login: attempt');
    trackAuthAttempt({ provider: 'email', flow: 'password', stage: 'credential_exchange' });
    try {
      const { token, refresh_token, user: u } = await authApi.login(email, password);
      if (typeof u.countrySetupRequired !== 'boolean') throw new ApiError(426, 'Updated account service required');
      trackAuthResult({
        provider: 'email',
        flow: 'password',
        stage: 'credential_exchange',
        outcome: 'success',
      });
      observeRequestAccount(u.id);
      await secureStorage.setItem('ari_token', token);
      await adoptSessionIntoSupabase(token, refresh_token);
      setUserAndCache(u);
      setUserContext({ id: u.id, email: u.email, name: u.name });
      identifyUser(u.id, { tier: u.tier ?? 'free', age_group: u.ageGroup });
      track('login_success', { provider: 'email' });
      addBreadcrumb('auth', 'login: success');
      if (!u.countrySetupRequired) attemptPushRegister(u);
    } catch (error) {
      trackAuthResult({
        provider: 'email',
        flow: 'password',
        stage: 'credential_exchange',
        outcome: 'failed',
        errorCode: authApiErrorCode(error instanceof ApiError ? error.status : null),
      });
      throw error;
    }
  }, [setUserAndCache]);

  const logout = useCallback(async () => {
    authEpoch.current += 1;
    // Invalidate a pending cached read before any best-effort network work.
    void cacheUser(null);
    void setBillAccount(null).catch(() => {});
    void cancelTomoCheckins();
    resetRequestSession();
    resetAnalytics();
    await clearAriWidget();
    addBreadcrumb('auth', 'logout: starting');
    // Best-effort detach the token so the backend stops pushing to this
    // device. If the network is offline we just wipe local state.
    try {
      await clearPushToken();
    } catch {
      /* noop */
    }
    // Tear down the Supabase session so onAuthStateChange stops firing
    // refreshes for a user who is no longer signed in.
    if (isSupabaseConfigured()) {
      try { await supabase.auth.signOut(); } catch { /* noop */ }
    }
    // Clear local Google session so next signIn re-prompts the account picker.
    await signOutGoogle();
    await secureStorage.removeItem('ari_token');
    await cacheUser(null);
    // Detach memory while retaining encrypted work under its original owner.
    // Logging out offline must not discard pending financial corrections.
    try {
      await localStore.detach();
    } catch {
      /* noop */
    }
    setUser(null);
    clearUserContext();
    resetAnalytics();
    addBreadcrumb('auth', 'logout: complete');
  }, []);

  const refreshFromSession = useCallback(async (
    u: User,
    provider?: Exclude<AuthMethodProvider, 'email'>,
  ) => {
    authEpoch.current += 1;
    if (typeof u.countrySetupRequired !== 'boolean') throw new ApiError(426, 'Updated account service required');
    setUserAndCache(u);
    setUserContext({ id: u.id, email: u.email, name: u.name });
    identifyUser(u.id, { tier: u.tier ?? 'free', age_group: u.ageGroup });
    if (provider) track('login_success', { provider });
    if (!u.countrySetupRequired) attemptPushRegister(u);
  }, [setUserAndCache]);

  const completeOnboarding = useCallback(async (name: string, country: string, currency: string, timezone: string) => {
    const revision = requestSessionRevision();
    const updated = await authApi.completeOnboarding(name, country, currency, timezone);
    if (revision !== requestSessionRevision() || requestAccountId() !== updated.id) throw new Error('Account changed');
    setUserAndCache(updated);
    attemptPushRegister(updated);
  }, [setUserAndCache]);

  const updateProfile = useCallback(async (patch: authApi.PatchMePayload) => {
    const revision = requestSessionRevision();
    const updated = await authApi.patchMe(patch);
    if (revision !== requestSessionRevision() || requestAccountId() !== updated.id) throw new Error('Account changed');
    setUserAndCache(updated);
  }, [setUserAndCache]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshFromSession, updateProfile, completeOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
