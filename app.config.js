const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  const acceptanceDevice = process.env.APP_VARIANT === 'release-acceptance'
    && process.env.ARI_ACCEPTANCE_DEVICE === 'true';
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
        googleServicesFile: undefined,
        intentFilters: [],
      } : googleServicesFile ? { googleServicesFile } : {}),
    },
  };
};
