import { scrubSentryEvent } from '../sentry';
import type * as Sentry from '@sentry/react-native';

jest.mock('@sentry/react-native', () => ({ init: jest.fn() }));
jest.mock('expo-constants', () => ({ expoConfig: {} }));

it('does not initialize telemetry for isolated acceptance artifacts', () => {
  const previous = process.env.EXPO_PUBLIC_SENTRY_DISABLED;
  const previousDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  process.env.EXPO_PUBLIC_SENTRY_DISABLED = 'true';
  process.env.EXPO_PUBLIC_SENTRY_DSN = 'https://public@example.test/1';
  try {
    jest.isolateModules(() => {
      jest.requireActual<typeof import('../sentry')>('../sentry').initSentry();
      expect(jest.requireMock('@sentry/react-native').init).not.toHaveBeenCalled();
    });
  } finally {
    if (previous === undefined) delete process.env.EXPO_PUBLIC_SENTRY_DISABLED; else process.env.EXPO_PUBLIC_SENTRY_DISABLED = previous;
    if (previousDsn === undefined) delete process.env.EXPO_PUBLIC_SENTRY_DSN; else process.env.EXPO_PUBLIC_SENTRY_DSN = previousDsn;
  }
});

it('keeps stack frames but strips financial and authentication data', () => {
  const event = scrubSentryEvent({
    message: 'purchase token=secret amount 100',
    request: { url: 'https://example.com/?access_token=secret', data: 'salary' },
    extra: { description: 'private transaction' },
    contexts: { payment: { account: 'secret' } },
    breadcrumbs: [{ message: 'voice input: rent', category: 'voice' }],
    tags: { area: 'sync', account: 'private', status: '409' },
    exception: { values: [{ type: 'ApiError', value: 'token and salary',
      stacktrace: { frames: [{ filename: 'src/lib/syncEngine.ts', lineno: 42 }] } }] },
  } as unknown as Sentry.ErrorEvent);
  expect(event.message).toBe('ApiError');
  expect(event.exception?.values?.[0].stacktrace?.frames?.[0].filename).toBe('src/lib/syncEngine.ts');
  expect(event.exception?.values?.[0].value).toBe('ApiError');
  expect(event.tags).toEqual({ area: 'sync', status: '409' });
  expect(JSON.stringify(event)).not.toMatch(/secret|salary|rent|private|access_token/);
});
