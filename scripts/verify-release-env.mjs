const releaseProfiles = new Set(['preview', 'production', 'internal-release', 'release-acceptance', 'release-acceptance-device']);
const profile = process.env.EAS_BUILD_PROFILE;
const acceptanceDevice = profile === 'release-acceptance-device';
const acceptance = profile === 'release-acceptance' || acceptanceDevice;

if (process.env.ARI_ACCEPTANCE_DEVICE === 'true' && !acceptanceDevice) {
  throw new Error('[release-env] Device acceptance identity is restricted to its staging profile.');
}

if (!releaseProfiles.has(profile)) {
  console.log(`[release-env] Skipping release checks for profile ${profile ?? 'local'}.`);
  process.exit(0);
}

if (process.env.EXPO_PUBLIC_MAESTRO_E2E === '1') {
  throw new Error('[release-env] Test entitlement overrides must not be included in release builds.');
}

const platform = process.env.EAS_BUILD_PLATFORM ?? process.env.PINEGRASS_BUILD_PLATFORM;
if (!['android', 'ios'].includes(platform)) {
  throw new Error('[release-env] Release platform must be android or ios.');
}
if (acceptanceDevice && (platform !== 'android' || process.env.ARI_ACCEPTANCE_DEVICE !== 'true')) {
  throw new Error('[release-env] Device acceptance requires Android and its isolated identity flag.');
}
const paidPlansEnabled = process.env.EXPO_PUBLIC_PAYWALL_ENABLED === 'true';
const required = [
  'EXPO_PUBLIC_API_URL',
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
];
if (!acceptance) required.push('EXPO_PUBLIC_SENTRY_DSN');

if (platform === 'ios' && paidPlansEnabled) {
  required.push('EXPO_PUBLIC_REVENUECAT_IOS_API_KEY');
} else if (platform === 'android') {
  if (!acceptanceDevice) required.push('GOOGLE_SERVICES_JSON');
  if (paidPlansEnabled) required.push('EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY');
}
const missing = required.filter((name) => !process.env[name]?.trim());

if (missing.length > 0) {
  throw new Error(`[release-env] Missing required variables: ${missing.join(', ')}`);
}

for (const name of ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_SUPABASE_URL']) {
  if (new URL(process.env[name]).protocol !== 'https:') {
    throw new Error(`[release-env] ${name} must use HTTPS.`);
  }
}

if (acceptance) {
  const expected = {
    APP_VARIANT: 'release-acceptance',
    EXPO_PUBLIC_API_URL: 'https://ari-release-api-ari-release-staging-2026-11-28.up.railway.app/api',
    EXPO_PUBLIC_SUPABASE_URL: 'https://fzrlbodokgisxcyblmhm.supabase.co',
    EXPO_PUBLIC_PAYWALL_ENABLED: 'false',
    EXPO_PUBLIC_SENTRY_DISABLED: 'true',
  };
  const mismatches = Object.keys(expected).filter((name) => process.env[name] !== expected[name]);
  if (mismatches.length) {
    throw new Error(`[release-env] Acceptance staging configuration mismatch: ${mismatches.join(', ')}`);
  }
  let keyScope;
  try {
    keyScope = JSON.parse(Buffer.from(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY.split('.')[1], 'base64url').toString());
  } catch {
    throw new Error('[release-env] Acceptance builds require the staging public anon key.');
  }
  if (keyScope.role !== 'anon' || keyScope.ref !== 'fzrlbodokgisxcyblmhm') {
    throw new Error('[release-env] Acceptance key must be public and belong to staging.');
  }
}

if (paidPlansEnabled && platform === 'android' && !process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY.startsWith('goog_')) {
  throw new Error('[release-env] RevenueCat Android key must be a Play public SDK key.');
}

if (paidPlansEnabled && platform === 'ios' && !process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY.startsWith('appl_')) {
  throw new Error('[release-env] RevenueCat iOS key must be an App Store public SDK key.');
}

console.log(`[release-env] ${profile} configuration is complete.`);
