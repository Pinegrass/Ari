import { act, renderHook } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { useBiometric } from '../useBiometric';

const read = jest.mocked(AsyncStorage.getItem);
const challenge = jest.mocked(LocalAuthentication.authenticateAsync);
const hardware = jest.mocked(LocalAuthentication.hasHardwareAsync);
const enrolled = jest.mocked(LocalAuthentication.isEnrolledAsync);

beforeEach(() => {
  jest.clearAllMocks();
  read.mockResolvedValue('true');
  hardware.mockResolvedValue(true);
  enrolled.mockResolvedValue(true);
  challenge.mockResolvedValue({ success: true });
});

async function mount() {
  const { result } = renderHook(useBiometric);
  await act(async () => {});
  expect(result.current.isChecking).toBe(false);
  return result;
}

it('keeps an enabled lock closed on native errors until an explicit retry succeeds', async () => {
  challenge.mockRejectedValueOnce(new Error('native unavailable'))
    .mockRejectedValueOnce(new Error('unavailable again'));
  const result = await mount();
  expect(result.current.isEnabled).toBe(true);
  expect(result.current.isAuthenticated).toBe(false);
  await act(async () => { expect(await result.current.authenticate()).toBe(false); });
  expect(result.current.isAuthenticated).toBe(false);
  await act(async () => { expect(await result.current.authenticate()).toBe(true); });
  expect(result.current.isAuthenticated).toBe(true);
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
});

it('retains device passcode fallback when biometric enrollment changes', async () => {
  enrolled.mockResolvedValueOnce(false);
  challenge.mockResolvedValueOnce({ success: false, error: 'user_cancel' });
  const result = await mount();
  expect(result.current.isAuthenticated).toBe(false);
  expect(challenge).toHaveBeenCalledWith(expect.objectContaining({ disableDeviceFallback: false }));
  await act(async () => { await result.current.authenticate(); });
  expect(result.current.isAuthenticated).toBe(true);
});

it('does not treat an unavailable hardware probe as a successful challenge', async () => {
  hardware.mockRejectedValueOnce(new Error('unavailable'));
  challenge.mockResolvedValueOnce({ success: false, error: 'not_available' });
  const result = await mount();
  expect(result.current.isAuthenticated).toBe(false);
  expect(result.current.isEnabled).toBe(true);
});

it.each([null, 'false'])('allows access without opt-in when the preference is %p', async pref => {
  read.mockResolvedValueOnce(pref);
  hardware.mockRejectedValueOnce(new Error('unavailable'));
  const result = await mount();
  expect(result.current.isAuthenticated).toBe(true);
  expect(challenge).not.toHaveBeenCalled();
});

it('rechecks a temporarily unreadable preference before allowing access', async () => {
  read.mockRejectedValueOnce(new Error('storage unavailable')).mockResolvedValueOnce(null);
  const result = await mount();
  expect(result.current.isAuthenticated).toBe(false);
  await act(async () => { expect(await result.current.authenticate()).toBe(true); });
  expect(result.current.isAuthenticated).toBe(true);
  expect(read).toHaveBeenCalledTimes(2);
  expect(challenge).not.toHaveBeenCalled();
});

it('does not enable the preference if the opt-in challenge fails', async () => {
  read.mockResolvedValueOnce(null);
  challenge.mockRejectedValueOnce(new Error('unavailable'));
  const result = await mount();
  expect(result.current.isAvailable).toBe(true);
  await act(async () => { await result.current.toggleBiometric(); });
  expect(challenge).toHaveBeenCalledTimes(1);
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  expect(result.current.isEnabled).toBe(false);
});
