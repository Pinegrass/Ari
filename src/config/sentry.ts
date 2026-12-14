import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN ?? '';
let userContextRevision = 0;

// Retain stack locations and a few fixed diagnostic tags, but never attach
// request bodies, URLs, breadcrumbs or exception text containing user input.
export function scrubSentryEvent(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  const safeTags = Object.fromEntries(
    Object.entries(event.tags ?? {}).filter(([key]) =>
      ['area', 'op', 'status'].includes(key))
  );
  const safeValues = event.exception?.values?.map((value) => ({
    ...value,
    value: value.type ?? 'Application error',
  }));
  return {
    ...event,
    message: safeValues?.[0]?.type ?? 'Application error',
    request: undefined,
    extra: undefined,
    contexts: undefined,
    breadcrumbs: undefined,
    fingerprint: undefined,
    transaction: undefined,
    logentry: undefined,
    user: event.user?.id ? { id: event.user.id } : undefined,
    tags: safeTags,
    exception: event.exception ? { ...event.exception, values: safeValues } : undefined,
  };
}

// Resolve release + dist + environment from Expo config so Sentry events
// are correctly grouped per build. release is `${slug}@${version}+${build}`
// (Sentry's convention); dist is the EAS native build number.
function resolveRelease(): { release: string; dist?: string } {
  const slug = Constants.expoConfig?.slug ?? 'ari';
  const version = Constants.expoConfig?.version ?? '1.0.0';
  // Codemagic stamps CFBundleVersion after prebuild. The embedded config
  // can omit that number, and a downloaded manifest can report another.
  const buildNumber = Platform.OS === 'ios'
    ? Constants.platform?.ios?.buildNumber ?? Constants.expoConfig?.ios?.buildNumber
    : Constants.expoConfig?.android?.versionCode?.toString();
  const release = buildNumber
    ? `${slug}@${version}+${buildNumber}`
    : `${slug}@${version}`;
  return { release, dist: buildNumber };
}

function resolveEnvironment(): string {
  if (__DEV__) return 'development';
  // EAS sets APP_VARIANT in eas.json to 'production' or 'preview'.
  const appVariant = process.env.APP_VARIANT;
  if (appVariant === 'preview' || appVariant === 'production') return appVariant;
  return 'production';
}

export function initSentry() {
  if (process.env.EXPO_PUBLIC_SENTRY_DISABLED === 'true') return;
  if (!SENTRY_DSN) {
    console.log('[Sentry] No DSN configured, skipping initialization');
    return;
  }

  try {
    configureSentry();
  } catch {
    // An unavailable diagnostics SDK must not prevent root registration.
    if (__DEV__) console.warn('[Sentry] Initialization unavailable');
  }
}

function configureSentry() {
  const { release, dist } = resolveRelease();
  Sentry.init({
    dsn: SENTRY_DSN,
    release,
    dist,
    tracesSampleRate: 0,
    profilesSampleRate: 0,
    enableAutoSessionTracking: true,
    sessionTrackingIntervalMillis: 30000,
    attachScreenshot: false,
    environment: resolveEnvironment(),
    beforeSend(event) {
      // Don't send events in dev mode
      if (__DEV__) {
        return null;
      }
      return scrubSentryEvent(event);
    },
    beforeBreadcrumb(breadcrumb) {
      return { category: breadcrumb.category, level: breadcrumb.level };
    },
  });
}

export function captureError(error: Error, context?: Record<string, string>) {
  if (context) {
    Sentry.withScope((scope) => {
      Object.entries(context).forEach(([key, value]) => {
        scope.setTag(key, value);
      });
      Sentry.captureException(error);
    });
  } else {
    Sentry.captureException(error);
  }
}

export function setUserContext(user: { id: string; email: string; name: string }) {
  const current = ++userContextRevision;
  void Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256, `ari-support:${user.id}`
  ).then((id) => {
    if (current === userContextRevision) Sentry.setUser({ id });
  }).catch(() => { /* Diagnostics must never block sign-in. */ });
}

export function clearUserContext() {
  userContextRevision += 1;
  Sentry.setUser(null);
}

export function addBreadcrumb(
  category: string,
  message: string,
  level: Sentry.SeverityLevel = 'info'
) {
  Sentry.addBreadcrumb({ category, message, level });
}

export { Sentry };
