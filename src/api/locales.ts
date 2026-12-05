import {COUNTRIES,LEGACY_COUNTRY_CURRENCIES,getCountryMetadata,currencyMinorUnit,MONEY_CONTRACT,type CountryMetadata} from '../utils/globalLocales';
import { apiRequest } from './client';

interface LocaleResponse {
  locales: {code:string;name:string;currency:string|null;currencies:string[];allowAnyCurrency:boolean;localeTag:string;currencyMinorUnit:number|null}[];
  registrySha256: string;
  registryVersion:string;
  moneyContract:string;
  globalRolloutEnabled:boolean;
}

export async function getSupportedLocales(): Promise<CountryMetadata[]> {
  const data = await apiRequest<LocaleResponse>('/locales');
  if (!Array.isArray(data?.locales) || !data.locales.length || data.moneyContract!==MONEY_CONTRACT || data.registryVersion!=='ari-global-locales-v1' || typeof data.globalRolloutEnabled!=='boolean' || data.registrySha256 !== '9d68f16901f62671ed97be218223adeeecfd4a1f658584ea1dd7de8cc9a3838d') throw new Error('Updated country metadata required');
  const codes=data.locales.map(row=>row.code);
  if(new Set(codes).size!==codes.length||codes.some(code=>!getCountryMetadata(code)||!data.globalRolloutEnabled&&!Object.prototype.hasOwnProperty.call(LEGACY_COUNTRY_CURRENCIES,code)))throw new Error('Unsupported country metadata');
  for(const row of data.locales){
    const expected=COUNTRIES[row.code];
    if(row.name!==expected.name||row.currency!==expected.currency||row.localeTag!==expected.localeTag||row.allowAnyCurrency!==!!expected.allowAnyCurrency||!Array.isArray(row.currencies)||JSON.stringify([...row.currencies].sort())!==JSON.stringify([...expected.currencies].sort())||row.currencyMinorUnit!==(expected.currency?currencyMinorUnit(expected.currency):null))throw new Error('Inconsistent country currency metadata');
  }
  return codes.map(code=>COUNTRIES[code]);
}
