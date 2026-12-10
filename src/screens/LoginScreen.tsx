
import { useLanguage } from '../i18n/LanguageContext';
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import ScreenShell from '../components/ScreenShell';
import type { StackScreenProps } from '@react-navigation/stack';
import type { AuthStackParamList } from '../navigation/navigationTypes';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import ErrorBanner from '../components/ui/ErrorBanner';
import { color, font } from '../theme/tokens';
import Icon from '../components/ui/Icon';
import { useGoogleSignIn } from '../lib/socialAuth';
import * as AppleAuthentication from 'expo-apple-authentication';
import { isAppleSignInAvailable, signInWithApple } from '../lib/appleAuth';
import * as authApi from '../api/auth';
import { Sentry, addBreadcrumb } from '../config/sentry';
import { trackAuthAttempt, trackAuthResult } from '../lib/authTelemetry';
import LanguageControl from '../components/LanguageControl';
import {authRecoveryMessage,AUTH_RECOVERY_MESSAGES} from '../lib/authLifecycle';
import {publicToolsCopy} from '../i18n/publicToolsCopy';

// Map backend / network failures to messages a user can actually act on.
// Anything we don't recognise gets a generic fallback + a Sentry capture so
// we can grow the lookup table without leaking raw 502 bodies to users.
function humanizeLoginError(err: unknown): string {
  const recovery = authRecoveryMessage(err);
  if (recovery) return recovery;
  if (err instanceof ApiError) {
    if (err.body && typeof err.body === 'object'
        && (err.body as { code?: unknown }).code === 'email_not_confirmed') return 'Check your email';
    if (err.status === 401) return 'Wrong email or password. Please try again.';
    if (err.status === 400) return 'Please enter a valid email and password.';
    if (err.status === 404) return 'No account found for this email. Please sign up first.';
    if (err.status === 429) return 'Too many attempts. Please wait a minute and try again.';
    if (err.status >= 500) {
      Sentry.captureMessage(`login_failed_${err.status}`, {
        level: 'error',
        extra: { message: err.message },
      });
      return 'Our servers are having a moment. Please try again shortly.';
    }
    if (err.status === 0) return 'No internet connection. Please check your network and try again.';
  }
  Sentry.captureMessage('login_failed_unknown', {
    level: 'error',
    extra: { message: err instanceof Error ? err.message : String(err) },
  });
  return 'Login failed. Please try again.';
}

type Props = StackScreenProps<AuthStackParamList, 'Login' | 'Register'>;

export default function LoginScreen({ navigation }: Props) {
  const { phrase, language } = useLanguage();
  const { login, logout, refreshFromSession, authIssue } = useAuth();
  const google = useGoogleSignIn();
  const busy = useRef(false);
  const [showEmail, setShowEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | 'apple' | null>(null);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (Platform.OS === 'ios') void isAppleSignInAvailable().then(setAppleAvailable);
    else setAppleAvailable(true);
  }, []);

  const handleGoogle = async () => {
    if (busy.current) return;
    busy.current = true;
    let profileFetchStarted = false;
    setError('');
    setSocialLoading('google');
    addBreadcrumb('auth', 'LoginScreen: google tapped');
    trackAuthAttempt({
      provider: 'google',
      flow: Platform.OS === 'ios' ? 'browser' : 'native',
      stage: 'button_tapped',
    });
    try {
      const res = await google.signIn();
      if (!res.ok) {
        if (!res.cancelled) setError(res.error ?? 'Google sign-in failed. Please try again.');
        return;
      }
      trackAuthAttempt({
        provider: 'google',
        flow: Platform.OS === 'ios' ? 'browser' : 'native',
        stage: 'profile_fetch',
      });
      profileFetchStarted = true;
      const me = await authApi.getProviderProfile();
      trackAuthResult({
        provider: 'google',
        flow: Platform.OS === 'ios' ? 'browser' : 'native',
        stage: 'profile_fetch',
        outcome: 'success',
      });
      await refreshFromSession(me, 'google', res.attempt);
    } catch (e) {
      if (profileFetchStarted) {
        trackAuthResult({
          provider: 'google',
          flow: Platform.OS === 'ios' ? 'browser' : 'native',
          stage: 'profile_fetch',
          outcome: 'failed',
          errorCode: 'profile_fetch_failed',
        });
      }
      // Anything reaching here is unexpected (socialAuth handles its own
      // failure cases). Log, show generic.
      Sentry.captureException(e instanceof Error ? e : new Error(String(e)), {
        tags: { where: 'LoginScreen.handleGoogle' },
      });
      setError('Sign-in failed. Please try again or use your email.');
    } finally {
      busy.current = false;
      setSocialLoading(null);
    }
  };

  const handleApple = async () => {
    let profileFetchStarted = false;
    if (busy.current) return;
    busy.current = true;
    setError('');
    setSocialLoading('apple');
    addBreadcrumb('auth', 'LoginScreen: apple tapped');
    trackAuthAttempt({ provider: 'apple', flow: 'native', stage: 'button_tapped' });
    try {
      const res = await signInWithApple();
      if (!res.ok) {
        if (!res.cancelled) setError(res.error ?? 'Apple sign-in failed. Please try again.');
        return;
      }
      trackAuthAttempt({ provider: 'apple', flow: 'native', stage: 'profile_fetch' });
      profileFetchStarted = true;
      const me = await authApi.getProviderProfile();
      trackAuthResult({
        provider: 'apple',
        flow: 'native',
        stage: 'profile_fetch',
        outcome: 'success',
      });
      await refreshFromSession(me, 'apple', res.attempt);
    } catch (e) {
      if (profileFetchStarted) {
        trackAuthResult({
          provider: 'apple',
          flow: 'native',
          stage: 'profile_fetch',
          outcome: 'failed',
          errorCode: 'profile_fetch_failed',
        });
      }
      Sentry.captureException(e instanceof Error ? e : new Error(String(e)), {
        tags: { where: 'LoginScreen.handleApple' },
      });
      setError('Sign-in failed. Please try again or use your email.');
    } finally {
      busy.current = false;
      setSocialLoading(null);
    }
  };

  const handleLogin = async () => {
    setError('');
    if (!email.trim()) { setError('Email is required'); return; }
    if (!password) { setError('Password is required'); return; }

    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    addBreadcrumb('auth', 'LoginScreen: submitting');
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      setError(humanizeLoginError(err));
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  const retryLogout = async () => {
    if (busy.current) return;
    busy.current = true; setLoading(true); setError('');
    try { await logout(); }
    catch { setError(AUTH_RECOVERY_MESSAGES.logout_storage); }
    finally { busy.current = false; setLoading(false); }
  };

  return (
    <ScreenShell edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back */}
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.back}
            accessibilityLabel={phrase("Go back")}
            accessibilityRole="button"
          >
            <Text style={styles.backText}>{phrase("← Back")}</Text>
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Icon name="user" size={48} color={color.forest} />
            <Text style={styles.title}>{phrase("Continue with Ari")}</Text>
            <Text style={styles.subtitle}>{phrase("Use Google or Apple to create an account or sign in.")}</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Button variant="secondary" disabled={loading || socialLoading !== null}
              onPress={() => navigation.navigate('PublicTools')}>
              {publicToolsCopy(language).explore}
            </Button>
            <LanguageControl />
            <ErrorBanner message={phrase(error || authIssue || '')} />
            {authIssue && <Button onPress={() => void retryLogout()} loading={loading}
              disabled={loading || socialLoading !== null} accessibilityLabel={phrase('Try again')}>
              {phrase('Try again')}
            </Button>}
            <TouchableOpacity
              onPress={handleGoogle}
              style={styles.socialBtn}
              disabled={loading || socialLoading !== null}
              accessibilityRole="button"
              accessibilityLabel={phrase("Continue with Google")}
            >
              <Icon name="user" size={16} color={color.ink} />
              <Text style={styles.socialText}>
                {socialLoading === 'google' ? phrase("Signing in…") : phrase("Continue with Google")}
              </Text>
            </TouchableOpacity>

            {appleAvailable && Platform.OS !== 'ios' && <TouchableOpacity onPress={handleApple} disabled={loading || socialLoading !== null}
              style={styles.socialBtn} accessibilityRole="button" accessibilityLabel={phrase('Continue with Apple')}>
              <Text style={styles.socialText}>{phrase(socialLoading === 'apple' ? 'Signing in…' : 'Continue with Apple')}</Text>
            </TouchableOpacity>}
            {appleAvailable && Platform.OS === 'ios' && (
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                cornerRadius={10}
                onPress={() => void handleApple()}
                style={[styles.appleBtn, socialLoading !== null && styles.socialDisabled]}
                pointerEvents={!loading && socialLoading === null ? 'auto' : 'none'}
              />
            )}
            <TouchableOpacity style={styles.footer} accessibilityRole="button"
              accessibilityState={{ expanded: showEmail }} disabled={loading || socialLoading !== null}
              onPress={() => setShowEmail(value => !value)}>
              <Text style={styles.footerLink}>{phrase("Existing email account? Sign in")}</Text>
            </TouchableOpacity>
            {showEmail && <View style={{ marginTop: 20 }}>
            <Input
              label={phrase("Email")}
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
            />
            <Input
              label={phrase("Password")}
              placeholder={phrase("Your password")}
              value={password}
              onChangeText={setPassword}
              showPasswordToggle
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <Button
              onPress={handleLogin}
              loading={loading}
              fullWidth
              accessibilityLabel={phrase("Sign In")}
              accessibilityRole="button"
            >
              {phrase("Sign In")}</Button>

              <Text style={styles.subtitle}>{phrase("Use your existing email and password. New accounts use Google or Apple.")}</Text>
            </View>}
            <Text style={[styles.subtitle, { marginTop: 20 }]}>{phrase("Use the same sign-in method to keep your existing account and history.")}</Text>

          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 32,
  },
  back: { marginBottom: 24, alignSelf: 'flex-start' },
  backText: { fontFamily: font.body, fontSize: 16, color: color.inkSoft },
  header: { alignItems: 'center', marginBottom: 40 },
  headerIcon: { marginBottom: 12 },
  title: {
    fontFamily: font.displayBold,
    fontSize: 28,
    color: color.ink,
    marginBottom: 8,
  },
  subtitle: { fontFamily: font.body, fontSize: 15, color: color.inkSoft, textAlign: 'center' },
  form: { flex: 1 },
  divider: {
    flexDirection: 'row', alignItems: 'center',
    marginVertical: 20, gap: 12,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: color.line },
  dividerText: { fontFamily: font.body, fontSize: 12, color: color.inkFaint, letterSpacing: 0.5 },
  socialBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 14, borderRadius: 10,
    backgroundColor: color.cream2,
    borderWidth: 1, borderColor: color.line,
    marginBottom: 10,
  },
  socialText: { fontFamily: font.bodySemi, fontSize: 14, color: color.ink },
  appleBtn: { width: '100%', height: 48, marginBottom: 10 },
  socialDisabled: { opacity: 0.5 },
  demoBtn: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: color.cream2,
    borderWidth: 1,
    borderColor: color.line,
  },
  demoContent: { flexDirection: 'row' as const, alignItems: 'center' as const },
  demoText: { fontFamily: font.body, fontSize: 14, color: color.inkSoft },
  footer: { alignItems: 'center', marginTop: 32 },
  footerText: { fontFamily: font.body, fontSize: 14, color: color.inkSoft },
  footerLink: { color: color.forest, fontFamily: font.bodySemi },
});
