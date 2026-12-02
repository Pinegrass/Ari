import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const script = fileURLToPath(new URL('../verify-release-env.mjs', import.meta.url));
const baseline = {
  EAS_BUILD_PROFILE: 'production', EAS_BUILD_PLATFORM: 'ios',
  EXPO_PUBLIC_API_URL: 'https://api.example.test/api',
  EXPO_PUBLIC_SUPABASE_URL: 'https://fixture.supabase.co',
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'fixture-public-key',
  EXPO_PUBLIC_SENTRY_DSN: 'fixture-dsn',
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: 'fixture-client',
};
function check(extra = {}) {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.startsWith('EXPO_PUBLIC_') || key.startsWith('EAS_BUILD_') || key === 'PINEGRASS_BUILD_PLATFORM' || key === 'GOOGLE_SERVICES_JSON') delete env[key];
  }
  return spawnSync(process.execPath, [script], { env: { ...env, ...baseline, ...extra }, encoding: 'utf8' });
}
test('free iOS does not need a purchase key or Android Google services file', () => {
  assert.equal(check().status, 0);
});
test('free Android still needs Google services configuration', () => {
  assert.notEqual(check({ EAS_BUILD_PLATFORM: 'android' }).status, 0);
  assert.equal(check({ EAS_BUILD_PLATFORM: 'android', GOOGLE_SERVICES_JSON: '/fixture/google.json' }).status, 0);
});
test('paid iOS requires the correct store key', () => {
  assert.notEqual(check({ EXPO_PUBLIC_PAYWALL_ENABLED: 'true' }).status, 0);
  assert.notEqual(check({ EXPO_PUBLIC_PAYWALL_ENABLED: 'true', EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: 'goog_wrong' }).status, 0);
  assert.equal(check({ EXPO_PUBLIC_PAYWALL_ENABLED: 'true', EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: 'appl_fixture' }).status, 0);
});
test('paid Android requires an Android store key', () => {
  const extra = { EAS_BUILD_PLATFORM: 'android', GOOGLE_SERVICES_JSON: '/fixture/google.json', EXPO_PUBLIC_PAYWALL_ENABLED: 'true' };
  assert.notEqual(check({ ...extra, EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY: 'appl_wrong' }).status, 0);
  assert.equal(check({ ...extra, EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY: 'goog_fixture' }).status, 0);
});
test('test entitlements are rejected in all release profiles', () => {
  for (const profile of ['production', 'preview', 'internal-release', 'release-acceptance']) {
    assert.notEqual(check({ EAS_BUILD_PROFILE: profile, EXPO_PUBLIC_MAESTRO_E2E: '1' }).status, 0);
  }
});
test('unknown release platforms fail closed', () => {
  assert.notEqual(check({ EAS_BUILD_PLATFORM: '' }).status, 0);
});
test('HTTPS is required even when payments are disabled', () => {
  assert.notEqual(check({ EXPO_PUBLIC_API_URL: 'http://fixture.test/api' }).status, 0);
});
test('acceptance artifacts fail closed against production or privileged credentials', () => {
  const profile = JSON.parse(readFileSync(new URL('../../eas.json', import.meta.url), 'utf8')).build['release-acceptance'];
  const env = { ...profile.env, EAS_BUILD_PROFILE: 'release-acceptance' };
  assert.equal(check(env).status, 0);
  assert.notEqual(check({ ...env, EXPO_PUBLIC_API_URL: baseline.EXPO_PUBLIC_API_URL }).status, 0);
  assert.notEqual(check({ ...env, EXPO_PUBLIC_SUPABASE_URL: baseline.EXPO_PUBLIC_SUPABASE_URL }).status, 0);
  assert.notEqual(check({ ...env, EXPO_PUBLIC_PAYWALL_ENABLED: 'true' }).status, 0);
  const privileged = 'header.' + Buffer.from(JSON.stringify({ role: 'service_role', ref: 'fzrlbodokgisxcyblmhm' })).toString('base64url') + '.signature';
  assert.notEqual(check({ ...env, EXPO_PUBLIC_SUPABASE_ANON_KEY: privileged }).status, 0);
  assert.equal(profile.channel, 'release-acceptance');
  const config = createRequire(import.meta.url)('../../app.config.js');
  const previous = process.env.APP_VARIANT;
  process.env.APP_VARIANT = 'release-acceptance';
  try { assert.equal(config({ config: {} }).updates.enabled, false); }
  finally { if (previous === undefined) delete process.env.APP_VARIANT; else process.env.APP_VARIANT = previous; }
});
