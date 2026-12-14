import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ONBOARDING_KEY = 'ari_onboarding_done';
const READ_TIMEOUT_MS = 1500;

/** The demo is optional. Its device preference must never block account access. */
export function useGuestOnboarding(guest: boolean) {
  const [status, setStatus] = useState<'checking' | 'show' | 'done'>('checking');

  useEffect(() => {
    if (!guest || status !== 'checking') return;
    let pending = true;
    const finish = (value: string | null) => {
      if (!pending) return;
      pending = false;
      clearTimeout(timer);
      setStatus(value ? 'done' : 'show');
    };
    const timer = setTimeout(() => finish(null), READ_TIMEOUT_MS);
    const read = async () => {
      try {
        finish(await AsyncStorage.getItem(ONBOARDING_KEY));
      } catch {
        finish(null);
      }
    };
    void read();
    return () => {
      pending = false;
      clearTimeout(timer);
    };
  }, [guest, status]);

  const complete = async () => {
    setStatus('done');
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    } catch {
      // Continue this session even if the demo appears again on the next launch.
    }
  };

  return { status: guest ? status : 'done', complete };
}
