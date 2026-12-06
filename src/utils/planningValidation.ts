import type {PlanningInputs} from '../api/product';
import {toLocalISODate} from './dateHelpers';
import {getCurrencyMetadata} from './globalLocales';
import {decimalSeparator,fromMinorUnits,toMinorUnits} from './moneyUnits';
/** UI drafts stay localized; only a validated copy becomes canonical wire data. */
export function normalizePlanningAmount(value:string,currency:string,localeTag?:string):string|null {
  const metadata=getCurrencyMetadata(currency);if(!metadata)return null;
  let text=value.trim().replace(/[\u061c\u200e\u200f\u2066-\u2069]/g,'').replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]/g,c=>{const n=c.charCodeAt(0);return String(n-(n>=0x0966?0x0966:n>=0x06f0?0x06f0:0x0660));});
  const separator=localeTag?decimalSeparator(localeTag):'.';
  if(separator!=='.'){if(text.includes('.'))return null;text=text.split(separator).join('.');}
  if(text.startsWith('.'))text='0'+text;
  if(!/^\d+(?:\.\d+)?$/.test(text))return null;
  const units=toMinorUnits(text,metadata.minorUnit);
  return units!==null&&units>=0&&fromMinorUnits(units,metadata.minorUnit)<=999999999.99?String(fromMinorUnits(units,metadata.minorUnit)):null;
}
export function localizePlanningInputs(form:PlanningInputs,localeTag?:string):PlanningInputs {
  const local=(value:string)=>localeTag?value.replace('.',decimalSeparator(localeTag)):value;
  return {...form,cash:local(form.cash),reserve:local(form.reserve),obligations:form.obligations.map(row=>({...row,amount:local(row.amount)}))};
}
export function canonicalPlanningInputs(form:PlanningInputs,localeTag?:string):PlanningInputs {
  const amount=(value:string)=>{const result=normalizePlanningAmount(value,form.currency,localeTag);if(result===null)throw new Error('Invalid planning amount');return result;};
  return {...form,cash:amount(form.cash),reserve:amount(form.reserve),obligations:form.obligations.map(row=>({...row,amount:amount(row.amount)}))};
}
export function validatePlanning(form:PlanningInputs,now=new Date(),timeZone?:string|null,localeTag?:string) {
  const errors:Record<string,'planningAmountInvalid'|'planningPaydayInvalid'|'planningDueInvalid'|'planningConfirmRequired'>={};
  const today=toLocalISODate(now,timeZone);
  // Calendar arithmetic on the account's date, independent of host zone/DST.
  const limit=new Date(today+'T12:00:00Z');limit.setUTCDate(limit.getUTCDate()+90);
  const lastDay=limit.toISOString().slice(0,10);
  const validDate=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
  const validAmount=(v:string)=>normalizePlanningAmount(v,form.currency,localeTag)!==null;
  for(const key of ['cash','reserve'] as const)if(!validAmount(form[key]))errors[key]='planningAmountInvalid';
  if(!validDate(form.payday)||form.payday<=today||form.payday>lastDay)errors.payday='planningPaydayInvalid';
  form.obligations.forEach((row,i)=>{
    if(!validAmount(row.amount))errors[`amount${i}`]='planningAmountInvalid';
    if(!validDate(row.dueOn)||row.dueOn<today||row.dueOn>form.payday)errors[`dueOn${i}`]='planningDueInvalid';
  });
  if(!form.complete)errors.complete='planningConfirmRequired';
  return errors;
}
