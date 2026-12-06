const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  const acceptanceDevice = process.env.APP_VARIANT === 'release-acceptance'
    && process.env.ARI_ACCEPTANCE_DEVICE === 'true';
  // Optional Firebase identity is restricted to the existing Android device-QA profile.
  const qaFirebase = process.env.ARI_ACCEPTANCE_FIREBASE === 'true';
  const qaFirebaseFile = process.env.ARI_ACCEPTANCE_GOOGLE_SERVICES_JSON;
  let qaGoogleServicesFile;
  if (qaFirebaseFile && !qaFirebase) {
    throw new Error('[qa-firebase] Dedicated config requires the explicit QA flag.');
  }
  if (qaFirebase) {
    const qaPlatform = process.env.EAS_BUILD_PLATFORM ?? process.env.PINEGRASS_BUILD_PLATFORM;
    if (!acceptanceDevice
        || (process.env.EAS_BUILD_PROFILE && process.env.EAS_BUILD_PROFILE !== 'release-acceptance-device')
        || (qaPlatform && qaPlatform !== 'android')) {
      throw new Error('[qa-firebase] Firebase QA is restricted to Android device acceptance.');
    }
    if (qaFirebaseFile !== './google-services.acceptance.json') {
      throw new Error('[qa-firebase] Use the dedicated QA public config; no production fallback.');
    }
    const expected = {
      EXPO_PUBLIC_API_URL: 'https://ari-release-api-ari-release-staging-2026-11-28.up.railway.app/api',
      EXPO_PUBLIC_SUPABASE_URL: 'https://fzrlbodokgisxcyblmhm.supabase.co',
      EXPO_PUBLIC_PAYWALL_ENABLED: 'false',
      EXPO_PUBLIC_SENTRY_DISABLED: 'true',
    };
    if (Object.entries(expected).some(([key, value]) => process.env[key] !== value)) {
      throw new Error('[qa-firebase] Preserve the staging, free and telemetry-disabled QA environment.');
    }
    let firebase, scope;
    try {
      firebase = JSON.parse(fs.readFileSync(path.join(__dirname, qaFirebaseFile), 'utf8'));
      scope = JSON.parse(Buffer.from(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY.split('.')[1], 'base64url'));
    } catch {
      throw new Error('[qa-firebase] Missing or malformed dedicated public configuration.');
    }
    const qaClient = firebase.client?.[0];
    if (scope.role !== 'anon' || scope.ref !== 'fzrlbodokgisxcyblmhm'
        || firebase.project_info?.project_id !== 'ari-app-db12a'
        || String(firebase.project_info?.project_number) !== '884760562268'
        || firebase.configuration_version !== '1' || firebase.client?.length !== 1
        || qaClient?.client_info?.mobilesdk_app_id !== '1:884760562268:android:8f2699863e3b1dc4dcb499'
        || qaClient?.client_info?.android_client_info?.package_name !== 'com.pinegrass.ari.acceptance'
        || qaClient?.api_key?.length !== 1 || !/^AIza[A-Za-z0-9_-]{35}$/.test(qaClient.api_key[0]?.current_key ?? '')
        || (qaClient.oauth_client?.length ?? 0) !== 0
        || (qaClient.services?.appinvite_service?.other_platform_oauth_client?.length ?? 0) !== 0
        || /"private_key"|"type"\s*:\s*"service_account"/.test(JSON.stringify(firebase))) {
      throw new Error('[qa-firebase] Dedicated public identity must match the registered staging-QA app.');
    }
    qaGoogleServicesFile = qaFirebaseFile;
  }
  const localGoogleServices = path.join(__dirname, 'google-services.json');
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON ||
    (fs.existsSync(localGoogleServices) ? './google-services.json' : undefined);

  return {
    ...config,
    ...(process.env.APP_VARIANT === 'release-acceptance' ? {
      name: 'Ari Acceptance',
      updates: { ...config.updates, enabled: false },
      plugins: [...(config.plugins ?? []), './scripts/with-acceptance-ios-pods.cjs'],
    } : {}),
    ...(acceptanceDevice ? { scheme: 'ari-acceptance' } : {}),
    ...(process.env.EXPO_UPDATES_CHANNEL && process.env.APP_VARIANT !== 'release-acceptance' ? {
      updates: {
        ...config.updates,
        requestHeaders: {
          ...config.updates?.requestHeaders,
          'expo-channel-name': process.env.EXPO_UPDATES_CHANNEL,
        },
      },
    } : {}),
    android: {
      ...config.android,
      // Development overlays are unused by the public application.
      blockedPermissions: [...new Set([
        ...(config.android?.blockedPermissions ?? []), 'android.permission.SYSTEM_ALERT_WINDOW',
      ])],
      ...(acceptanceDevice ? {
        package: 'com.pinegrass.ari.acceptance',
        googleServicesFile: qaGoogleServicesFile,
        intentFilters: [],
      } : googleServicesFile ? { googleServicesFile } : {}),
    },
  };
};
