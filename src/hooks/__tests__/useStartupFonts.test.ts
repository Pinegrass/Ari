import { act, renderHook } from '@testing-library/react-native';
import { captureError } from '../../config/sentry';
import { useStartupFonts } from '../useStartupFonts';

jest.mock('../../config/sentry', () => ({ captureError: jest.fn() }));

function start() {
  return renderHook(({ loaded, error }: { loaded: boolean; error: Error | null }) =>
    useStartupFonts(loaded, error), { initialProps: { loaded: false, error: null as Error | null } });
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(captureError).mockReset();
});
afterEach(() => { jest.useRealTimers(); });

it('waits for the brand fonts and cancels the fallback on success', () => {
  const { result, rerender } = start();
  expect(result.current).toBe(false);
  rerender({ loaded: true, error: null });
  expect(result.current).toBe(true);
  act(() => { jest.advanceTimersByTime(4000); });
  expect(captureError).not.toHaveBeenCalled();
});

it('allows immediate rendering after a font failure even if diagnostics fail', () => {
  jest.mocked(captureError).mockImplementationOnce(() => { throw new Error('offline'); });
  const { result, rerender } = start();
  rerender({ loaded: false, error: new Error('asset path omitted') });
  expect(result.current).toBe(true);
  expect(captureError).toHaveBeenCalledWith(expect.any(Error), {
    area: 'startup', op: 'fonts', status: 'error',
  });
});

it('bounds startup waiting and accepts late font loading without a second report', () => {
  const { result, rerender } = start();
  act(() => { jest.advanceTimersByTime(3000); });
  expect(result.current).toBe(true);
  rerender({ loaded: true, error: null });
  expect(result.current).toBe(true);
  expect(captureError).toHaveBeenCalledTimes(1);
  expect(captureError).toHaveBeenCalledWith(expect.any(Error), expect.objectContaining({ status: 'timeout' }));
});
