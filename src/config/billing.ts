/** Ari's public release is free. Store purchases require an explicit opt-in. */
export function arePaidPlansEnabled(): boolean {
  return process.env.EXPO_PUBLIC_PAYWALL_ENABLED === 'true';
}
