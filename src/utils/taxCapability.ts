/** Account countries are not a declaration of verified tax-year support. */
export function isTaxEstimatorAvailable(country: string | null | undefined): boolean {
  void country;
  return false;
}

export function requireTaxEstimatorAvailable(country: string | null | undefined): void {
  if (!isTaxEstimatorAvailable(country)) throw new Error('Tax estimates are unavailable while regional rules are reviewed.');
}
