import { useEffect, useState } from 'react';
import { captureError } from '../config/sentry';

const FONT_WAIT_MS = 3000;

/** Brand fonts are optional. A failed or stalled asset must not hide the UI. */
export function useStartupFonts(loaded: boolean, error: Error | null): boolean {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (loaded || error || expired) return;
    const timer = setTimeout(() => setExpired(true), FONT_WAIT_MS);
    return () => clearTimeout(timer);
  }, [loaded, error, expired]);

  const fallback = !loaded && (expired || !!error);
  useEffect(() => {
    if (!fallback) return;
    try {
      captureError(new Error('Startup fonts unavailable'), {
        area: 'startup', op: 'fonts', status: expired ? 'timeout' : 'error',
      });
    } catch {
      // Diagnostics are optional too.
    }
  }, [fallback, expired]);
  return loaded || fallback;
}
