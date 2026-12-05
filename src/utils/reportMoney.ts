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
  if(values.some(value=>toMinorUnits(value,exponent)===null)) throw new Error('Report amount precision unavailable. Refresh or update Ari.');
}
