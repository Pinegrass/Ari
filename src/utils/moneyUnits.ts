/** Exact input/split arithmetic. Amounts stay major units in storage and APIs. */
export function validMinorUnit(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 4;
}

/** Reject excess precision instead of rounding a financial input. */
export function toMinorUnits(value: string | number, minorUnit: number): number | null {
  if (!validMinorUnit(minorUnit) || (typeof value === 'number' && !Number.isFinite(value))) return null;
  const text = String(value).trim();
  if (!/^-?\d+(?:\.\d*)?$/.test(text)) return null;
  const negative = text.startsWith('-');
  const [whole, fraction = ''] = (negative ? text.slice(1) : text).split('.');
  if (fraction.length > minorUnit) return null;
  const digits = whole + fraction.padEnd(minorUnit, '0');
  const units = Number(digits);
  if (!Number.isSafeInteger(units)) return null;
  return negative ? -units : units;
}

export function fromMinorUnits(units: number, minorUnit: number): number {
  if (!validMinorUnit(minorUnit) || !Number.isSafeInteger(units)) throw new Error('Invalid monetary units');
  return units / 10 ** minorUnit;
}

function latinDigits(text: string): string {
  return text.replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]/g, character => {
    const code = character.charCodeAt(0);
    return String(code - (code >= 0x0966 ? 0x0966 : code >= 0x06f0 ? 0x06f0 : 0x0660));
  });
}

export function decimalSeparator(localeTag: string): string {
  // formatToParts is not available on every iOS Hermes runtime. An ungrouped
  // fixed one-decimal sample identifies the actual separator without guessing.
  const sample = latinDigits(new Intl.NumberFormat(localeTag, {
    useGrouping:false, minimumFractionDigits:1, maximumFractionDigits:1,
  }).format(1.1).replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim());
  const match = /^1([.,\u066b])1$/.exec(sample);
  if (!match) throw new Error('Unavailable locale decimal separator');
  return match[1];
}

/** Ungrouped localized input only: never guess whether a separator means thousands. */
export function parseLocalizedMoneyInput(text: string, minorUnit: number, localeTag: string, options: {allowZero?: boolean} = {}): number | null {
  let normalized = latinDigits(text.trim().replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ''));
  let separator: string;
  try { separator = decimalSeparator(localeTag); } catch { return null; }
  if (separator !== '.') {
    if (normalized.includes('.')) return null;
    normalized = normalized.split(separator).join('.');
  }
  if (normalized.startsWith('.')) normalized = '0' + normalized;
  const units = toMinorUnits(normalized, minorUnit);
  return units !== null && (units > 0 || options.allowZero && units === 0) ? fromMinorUnits(units, minorUnit) : null;
}

/** Stable remainder allocation conserves even zero- and three-decimal currencies. */
export function splitMoneyEqually(amount: number, count: number, minorUnit: number): number[] {
  const total = toMinorUnits(amount, minorUnit);
  if (total === null || total <= 0 || !Number.isSafeInteger(count) || count < 1) throw new Error('Invalid shared amount');
  const base = Math.floor(total / count), remainder = total % count;
  return Array.from({ length: count }, (_, index) => fromMinorUnits(base + (index < remainder ? 1 : 0), minorUnit));
}
