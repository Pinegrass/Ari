/**
 * Frontend locale engine — mirrors backend locale_config.py.
 * All currency formatting and locale data flows through this module.
 *
 * Usage:
 *   import { formatCurrency, getLocale, LOCALES } from '../utils/locale';
 *   const loc = getLocale(user.country);
 *   formatCurrency(125000, loc); // "$1,250.00" or "₹1,25,000"
 */

import {COUNTRIES, getCountryMetadata, getCurrencyMetadata} from './globalLocales';
import {parseLocalizedMoneyInput} from './moneyUnits';

export interface LocaleInfo {
  code: string;          // ISO 3166-1 alpha-2, e.g. "IN", "US"
  name: string;          // Display name, e.g. "India"
  currency: string;       // ISO 4217, e.g. "INR", "USD"
  symbol: string;         // e.g. "₹", "$", "£"
  localeTag: string;      // BCP-47 locale, e.g. "en-IN"
  numberingSystem: 'indian' | 'western';
  /** Whether entry and display support minor currency units, including paise. */
  usesDecimalAmounts: boolean;
  minorUnit?: number;
  timezone?: string;
  incomeBrackets: IncomeBracket[];
}

export interface IncomeBracket {
  label: string;
  min: number;
  max: number | null;
  value: string;  // machine-readable key
}

// ── Locale Registry ─────────────────────────────────────────────────────────

const LOCALE_DATA: Record<string, Omit<LocaleInfo, 'code' | 'incomeBrackets'> & { incomeBrackets: Omit<IncomeBracket, 'value'>[] }> = {
  IN: {
    name: 'India',
    currency: 'INR',
    symbol: '₹',
    localeTag: 'en-IN',
    numberingSystem: 'indian',
    usesDecimalAmounts: true,
    incomeBrackets: [
      { label: 'Under ₹15K', min: 0, max: 14999 },
      { label: '₹15K – ₹30K', min: 15000, max: 30000 },
      { label: '₹30K – ₹60K', min: 30001, max: 60000 },
      { label: '₹60K – ₹1L', min: 60001, max: 100000 },
      { label: '₹1L+', min: 100001, max: null },
    ],
  },
  US: {
    name: 'United States',
    currency: 'USD',
    symbol: '$',
    localeTag: 'en-US',
    numberingSystem: 'western',
    usesDecimalAmounts: true,
    incomeBrackets: [
      { label: 'Under $2K', min: 0, max: 1999 },
      { label: '$2K – $5K', min: 2000, max: 5000 },
      { label: '$5K – $10K', min: 5001, max: 10000 },
      { label: '$10K – $20K', min: 10001, max: 20000 },
      { label: '$20K+', min: 20001, max: null },
    ],
  },
  GB: {
    name: 'United Kingdom',
    currency: 'GBP',
    symbol: '£',
    localeTag: 'en-GB',
    numberingSystem: 'western',
    usesDecimalAmounts: true,
    incomeBrackets: [
      { label: 'Under £1.5K', min: 0, max: 1499 },
      { label: '£1.5K – £3K', min: 1500, max: 3000 },
      { label: '£3K – £5K', min: 3001, max: 5000 },
      { label: '£5K – £10K', min: 5001, max: 10000 },
      { label: '£10K+', min: 10001, max: null },
    ],
  },
  AU: {
    name: 'Australia',
    currency: 'AUD',
    symbol: '$',
    localeTag: 'en-AU',
    numberingSystem: 'western',
    usesDecimalAmounts: true,
    incomeBrackets: [
      { label: 'Under $2K', min: 0, max: 1999 },
      { label: '$2K – $5K', min: 2000, max: 5000 },
      { label: '$5K – $10K', min: 5001, max: 10000 },
      { label: '$10K – $20K', min: 10001, max: 20000 },
      { label: '$20K+', min: 20001, max: null },
    ],
  },
};

// Fallback locale
const GLOBAL_LOCALE: Omit<LocaleInfo, 'code' | 'incomeBrackets'> & { incomeBrackets: Omit<IncomeBracket, 'value'>[] } = {
  name: 'Global',
  currency: 'USD',
  symbol: '$',
  localeTag: 'en-US',
  numberingSystem: 'western',
  usesDecimalAmounts: true,
  incomeBrackets: [
    { label: 'Under $1K', min: 0, max: 999 },
    { label: '$1K – $3K', min: 1000, max: 3000 },
    { label: '$3K – $6K', min: 3001, max: 6000 },
    { label: '$6K – $12K', min: 6001, max: 12000 },
    { label: '$12K+', min: 12001, max: null },
  ],
};

function buildLocale(code: string, selectedCurrency?: string | null, language?: string): LocaleInfo {
  const country = getCountryMetadata(code);
  const currency = selectedCurrency ?? country?.currency ?? (country ? 'XXX' : GLOBAL_LOCALE.currency);
  const metadata = getCurrencyMetadata(currency);
  const localeTag = language ? `${language === 'pt-BR' ? 'pt' : language}-${code === 'GLOBAL' ? 'US' : code}` : country?.localeTag ?? GLOBAL_LOCALE.localeTag;
  let symbol = currency;
  try { symbol = new Intl.NumberFormat(localeTag, {style:'currency',currency,currencyDisplay:'narrowSymbol'}).formatToParts(0).find(part=>part.type==='currency')?.value ?? currency; } catch { /* ISO label remains explicit. */ }
  const data = LOCALE_DATA[code] ?? (country ? {
    ...GLOBAL_LOCALE, name:country.name, currency, symbol, localeTag,
    usesDecimalAmounts:(metadata?.minorUnit ?? 2)>0, incomeBrackets:[],
  } : GLOBAL_LOCALE);
  return {
    code,
    ...data,
    currency, symbol, localeTag, minorUnit:metadata?.minorUnit ?? 2,
    incomeBrackets: data.incomeBrackets.map((b, i) => ({
      ...b,
      value: `bracket_${i}`,
    })),
  };
}

// ── Public API ──────────────────────────────────────────────────────────────

export const SUPPORTED_COUNTRIES: string[] = Object.keys(COUNTRIES);

export function getLocale(countryCode: string | null | undefined, currency?: string | null, language?: string): LocaleInfo {
  const code = (countryCode || '').toUpperCase();
  return buildLocale(code in COUNTRIES ? code : 'GLOBAL', currency, language);
}

export function formatCurrency(amount: number, locale?: LocaleInfo | string | null): string {
  const loc = typeof locale === 'string' || !locale
    ? getLocale(typeof locale === 'string' ? locale : null)
    : locale;

  const a = Math.abs(amount);  // formatCurrency always shows absolute value
  return formatLocalizedMagnitude(a, loc);
}

function formatLocalizedMagnitude(amount: number, loc: LocaleInfo): string {
  const digits = loc.minorUnit ?? 2;
  // Hermes on iOS supports format(), but may omit formatToParts(). Keep the
  // selected denomination and scale on every path; never replace them with INR/USD.
  for (const currencyDisplay of ['narrowSymbol', 'symbol'] as const) {
    try {
      const formatter = new Intl.NumberFormat(loc.localeTag, {style:'currency',currency:loc.currency,currencyDisplay,
        maximumFractionDigits:digits,minimumFractionDigits:digits});
      try {
        if (typeof formatter.formatToParts === 'function') {
          const parts = formatter.formatToParts(amount);
          const whole = parts.some(part=>part.type==='fraction' && /^[0\u0660\u06f0\u0966]+$/.test(part.value));
          const formatted = parts.filter(part=>!whole || (part.type!=='decimal' && part.type!=='fraction')).map(part=>part.value).join('');
          if (formatted) return formatted;
        }
      } catch { /* Fall through to this same formatter's supported format API. */ }
      const formatted = formatter.format(amount);
      if (formatted) return formatted;
    } catch { /* Older runtimes may reject narrowSymbol; retry standard symbol. */ }
  }
  // If Intl itself fails, label the exact currency and scale explicitly.
  const iso = /^[A-Z]{3}$/.test(loc.currency) ? loc.currency : 'Currency unavailable';
  return Number.isFinite(amount) && Number.isInteger(digits) && digits >= 0 && digits <= 4
    ? `${iso} ${amount.toFixed(digits)}` : `${iso} —`;
}

/**
 * Format currency with the full sign-aware display (e.g. "-₹500")
 */
export function formatCurrencyFull(amount: number, locale?: LocaleInfo | string | null): string {
  const loc = typeof locale === 'string' || !locale
    ? getLocale(typeof locale === 'string' ? locale : null)
    : locale;

  return formatLocalizedMagnitude(amount, loc);
}

/**
 * Validate a raw amount-input string for the locale.
 * Precision comes from the selected currency, never from a guessed two-digit scale.
 */
export function parseAmountInput(text: string, locale?: LocaleInfo | string | null): number | null {
  const loc = typeof locale === 'string' || !locale
    ? getLocale(typeof locale === 'string' ? locale : null)
    : locale;

  return parseLocalizedMoneyInput(text, loc.minorUnit ?? (loc.usesDecimalAmounts ? 2 : 0), loc.localeTag);
}

/**
 * Select the income bracket that matches a given monthly amount.
 */
export function getIncomeBracket(amount: number, locale?: LocaleInfo | string | null): IncomeBracket | null {
  const loc = typeof locale === 'string' || !locale
    ? getLocale(typeof locale === 'string' ? locale : null)
    : locale;

  return loc.incomeBrackets.find(
    (b) => amount >= b.min && (b.max === null || amount <= b.max)
  ) ?? null;
}
