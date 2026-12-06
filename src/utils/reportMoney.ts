import {currencyMinorUnit} from './globalLocales';
import {toMinorUnits} from './moneyUnits';

export interface ReportMoneyMetadata {currency?:string;currencyMinorUnit?:number;reportTimezone?:string|null}
/** Fail before interpreting values in the account's denomination. Never apply FX. */
export function assertReportCurrency(value:ReportMoneyMetadata, expectedCurrency:string):number {
  const exponent=currencyMinorUnit(expectedCurrency);
  if(value.currency!==expectedCurrency || (value.currencyMinorUnit!==undefined && value.currencyMinorUnit!==exponent)) throw new Error('Report currency unavailable or different. Refresh or update Ari.');
  return exponent;
}
export function assertMoneyValues(values:(string|number)[], currency:string):void {
  const exponent=currencyMinorUnit(currency);
  // NUMERIC(...,4) provenance can serialize USD200.50 as "200.5000".
  // Discard only insignificant decimal zeros for this read validation. Never
  // round, mutate source evidence/revisions, or relax financial input parsing.
  const exactReadValue=(value:string|number)=>typeof value==='string' && /^-?\d+\.\d*$/.test(value.trim())
    ? value.trim().replace(/0+$/,'').replace(/\.$/,'') : value;
  if(values.some(value=>toMinorUnits(exactReadValue(value),exponent)===null)) throw new Error('Report amount precision unavailable. Refresh or update Ari.');
}
