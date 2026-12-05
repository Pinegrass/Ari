import registry from '../data/global_locale_data.json';

export const MONEY_CONTRACT = 'currency-v2';
export interface CurrencyMetadata { code: string; name: string; numericCode: string; minorUnit: number }
export interface CountryMetadata { code: string; name: string; currency: string | null; currencies: string[]; localeTag: string; allowAnyCurrency?: boolean; codeType: string }
export const CURRENCIES: Record<string, CurrencyMetadata> = registry.currencies;
export const COUNTRIES: Record<string, CountryMetadata> = registry.countries;
export const LEGACY_COUNTRY_CURRENCIES: Record<string,string> = {IN:'INR',US:'USD',GB:'GBP',AU:'AUD'};

export function getCurrencyMetadata(currency: string | null | undefined): CurrencyMetadata | null {
  return currency && Object.prototype.hasOwnProperty.call(CURRENCIES,currency) ? CURRENCIES[currency] : null;
}
export function getCountryMetadata(country: string | null | undefined): CountryMetadata | null {
  return country && Object.prototype.hasOwnProperty.call(COUNTRIES,country) ? COUNTRIES[country] : null;
}
export function currenciesForCountry(country: string): string[] {
  const metadata = getCountryMetadata(country);
  return !metadata ? [] : metadata.allowAnyCurrency ? Object.keys(CURRENCIES).sort() : metadata.currencies;
}
export function isSupportedMoneyProfile(country: string | null | undefined, currency: string | null | undefined): boolean {
  return !!country && !!currency && !!getCurrencyMetadata(currency) && currenciesForCountry(country).includes(currency);
}
export function isLegacyMoneyProfile(country: string | null | undefined, currency: string | null | undefined): boolean {
  return !!country && !!currency && LEGACY_COUNTRY_CURRENCIES[country] === currency;
}
export function currencyMinorUnit(currency: string): number {
  const metadata = getCurrencyMetadata(currency);
  if (!metadata) throw new Error('Unsupported account currency');
  return metadata.minorUnit;
}

export function countryDisplayName(country: string, language: string): string {
  try { return new Intl.DisplayNames([language], {type:'region'}).of(country) || COUNTRIES[country]?.name || country; }
  catch { return COUNTRIES[country]?.name || country; }
}
export function currencyDisplayName(currency: string, language: string): string {
  try { return new Intl.DisplayNames([language], {type:'currency'}).of(currency) || CURRENCIES[currency]?.name || currency; }
  catch { return CURRENCIES[currency]?.name || currency; }
}
