import { act, renderHook } from '@testing-library/react-native';
import { AppState, Platform } from 'react-native';
import * as Updates from 'expo-updates';
import { checkForStartupUpdate, registerOtaReloadHandler } from '../otaUpdates';
import { useOTAUpdates } from '../../hooks/useOTAUpdates';

jest.mock('expo-updates', () => ({
  isEnabled: true, isEmbeddedLaunch: true, checkForUpdateAsync: jest.fn(async () => ({ isAvailable: true })),
  fetchUpdateAsync: jest.fn(async () => ({ isNew: true })), reloadAsync: jest.fn(),
}));
jest.mock('../../config/sentry', () => ({ addBreadcrumb: jest.fn() }));
jest.mock('../analytics', () => ({ track: jest.fn() }));

it('keeps iOS on native cold-start updates and stages manual downloads without a React reload', async () => {
  expect(Platform.OS).toBe('ios');
  expect(require('../../../app.json').expo.updates.checkAutomatically).toBe('ON_LOAD');
  const listener = jest.spyOn(AppState, 'addEventListener');
  const development = __DEV__;
  try {
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    const dispose = registerOtaReloadHandler();
    await checkForStartupUpdate();
    const { result, unmount } = renderHook(useOTAUpdates);
    await act(async () => {});
    expect(Updates.checkForUpdateAsync).not.toHaveBeenCalled();
    await act(async () => { await result.current.checkManually(); });
    expect(Updates.checkForUpdateAsync).toHaveBeenCalledTimes(1);
    expect(Updates.fetchUpdateAsync).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('staged');
    expect(listener).not.toHaveBeenCalledWith('change', expect.any(Function));
    expect(Updates.reloadAsync).not.toHaveBeenCalled();
    dispose();
    unmount();
  } finally {
    (globalThis as { __DEV__?: boolean }).__DEV__ = development;
    listener.mockRestore();
  }
});
