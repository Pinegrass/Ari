import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

const BIOMETRIC_ENABLED_KEY = 'ari_biometric_enabled';

async function verifyDevice(promptMessage: string): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use passcode',
      disableDeviceFallback: false,
    });
    return result.success === true;
  } catch {
    return false;
  }
}

export function useBiometric() {
  const [isAvailable, setIsAvailable] = useState(false);
  // A failed preference read leaves the lock state unknown until a retry.
  const [isEnabled, setIsEnabled] = useState<boolean | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;

    // Hardware and enrollment only determine whether Settings can offer
    // opt-in. They must never silently turn off an existing device lock.
    (async () => {
      try {
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = compatible && await LocalAuthentication.isEnrolledAsync();
        if (!cancelled) setIsAvailable(enrolled);
      } catch {
        if (!cancelled) setIsAvailable(false);
      }
    })();

    (async () => {
      try {
        const storedPref = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
        if (cancelled) return;
        const enabled = storedPref === 'true';
        setIsEnabled(enabled);
        const unlocked = !enabled || await verifyDevice('Unlock Ari');
        if (!cancelled) setIsAuthenticated(unlocked);
      } catch {
        if (!cancelled) setIsAuthenticated(false);
      } finally {
        if (!cancelled) setIsChecking(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const toggleBiometric = useCallback(async () => {
    if (!isAvailable || isEnabled === null) return;

    if (!isEnabled) {
      // Verify before enabling
      if (await verifyDevice('Verify to enable biometric lock')) {
        await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, 'true');
        setIsEnabled(true);
      }
    } else {
      await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, 'false');
      setIsEnabled(false);
    }
  }, [isAvailable, isEnabled]);

  const authenticate = useCallback(async (): Promise<boolean> => {
    if (isChecking) return false;
    setIsChecking(true);
    try {
      const enabled = isEnabled ?? ((await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY)) === 'true');
      setIsEnabled(enabled);
      const unlocked = !enabled || await verifyDevice('Unlock Ari');
      setIsAuthenticated(unlocked);
      return unlocked;
    } catch {
      setIsAuthenticated(false);
      return false;
    } finally {
      setIsChecking(false);
    }
  }, [isEnabled, isChecking]);

  return {
    isAvailable: isAvailable && isEnabled !== null,
    isEnabled: isEnabled === true,
    isAuthenticated,
    isChecking,
    toggleBiometric,
    authenticate,
  };
}
