import registry from '../data/global_locale_data.json';
import displayNames from '../data/locale_display_names.json';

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

// Supported UI names are bundled from pinned CLDR, independent of Hermes Intl coverage.
const bundledNames:Record<string,{countries:Record<string,string>;currencies:Record<string,string>}>=displayNames.languages;
function namesForLanguage(language:string){
  const tag=language.trim().replace(/_/g,'-').toLowerCase();
  const key=tag==='pt'||tag==='pt-br'?'pt-BR':['en','hi','es','fr','ar'].find(value=>tag===value||tag.startsWith(`${value}-`));
  return key&&Object.prototype.hasOwnProperty.call(bundledNames,key)?bundledNames[key]:null;
}
export function countryDisplayName(country: string, language: string): string {
  const metadata=getCountryMetadata(country);if(!metadata)return country;
  const bundled=namesForLanguage(language)?.countries;
  if(bundled&&Object.prototype.hasOwnProperty.call(bundled,country))return bundled[country];
  try { return new Intl.DisplayNames([language], {type:'region',fallback:'none'}).of(country) || metadata.name; }
  catch { return metadata.name; }
}
export function currencyDisplayName(currency: string, language: string): string {
  const metadata=getCurrencyMetadata(currency);if(!metadata)return currency;
  const bundled=namesForLanguage(language)?.currencies;
  if(bundled&&Object.prototype.hasOwnProperty.call(bundled,currency))return bundled[currency];
  try { return new Intl.DisplayNames([language], {type:'currency',fallback:'none'}).of(currency) || metadata.name; }
  catch { return metadata.name; }
}
