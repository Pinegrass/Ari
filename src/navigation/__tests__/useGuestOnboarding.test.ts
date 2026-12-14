import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { useGuestOnboarding } from '../useGuestOnboarding';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

const read = jest.mocked(AsyncStorage.getItem);
const write = jest.mocked(AsyncStorage.setItem);
const start = (guest = true) => renderHook(useGuestOnboarding, { initialProps: guest });

beforeEach(() => {
  jest.useFakeTimers();
  read.mockReset().mockResolvedValue(null);
  write.mockReset().mockResolvedValue(undefined);
});
afterEach(() => { jest.useRealTimers(); });

it('shows the optional demo on a fresh install and remembers completion', async () => {
  const { result } = start();
  await act(async () => {});
  expect(result.current.status).toBe('show');
  await act(async () => { await result.current.complete(); });
  expect(write).toHaveBeenCalledWith('ari_onboarding_done', 'true');
  expect(result.current.status).toBe('done');
});

it('skips the demo when a previous completion is stored', async () => {
  read.mockResolvedValueOnce('true');
  const { result } = start();
  await act(async () => {});
  expect(result.current.status).toBe('done');
  expect(read).toHaveBeenCalledWith('ari_onboarding_done');
});

it('lets a guest skip even when reading and saving the preference both fail', async () => {
  read.mockRejectedValueOnce(new Error('read failed'));
  write.mockRejectedValueOnce(new Error('write failed'));
  const { result } = start();
  await act(async () => {});
  expect(result.current.status).toBe('show');
  await act(async () => { await result.current.complete(); });
  expect(result.current.status).toBe('done');
});

it('bounds a stalled read, continues during a stalled write and ignores late reads', async () => {
  let resolveRead!: (value: null) => void;
  read.mockReturnValueOnce(new Promise(resolve => { resolveRead = resolve; }));
  write.mockReturnValueOnce(new Promise(() => {}));
  const { result } = start();
  expect(result.current.status).toBe('checking');
  act(() => { jest.advanceTimersByTime(1500); });
  expect(result.current.status).toBe('show');
  act(() => { void result.current.complete(); });
  expect(result.current.status).toBe('done');
  await act(async () => { resolveRead(null); });
  expect(result.current.status).toBe('done');
});

it('never gates a signed-in user and discards results from a previous guest session', async () => {
  let resolveOld!: (value: string) => void;
  read.mockReturnValueOnce(new Promise(resolve => { resolveOld = resolve; }));
  const { result, rerender } = start(false);
  expect(read).not.toHaveBeenCalled();
  expect(result.current.status).toBe('done');
  rerender(true);
  expect(result.current.status).toBe('checking');
  rerender(false);
  expect(result.current.status).toBe('done');
  await act(async () => { resolveOld('true'); });
  rerender(true);
  await act(async () => {});
  expect(result.current.status).toBe('show');
  rerender(false);
  expect(result.current.status).toBe('done');
});
