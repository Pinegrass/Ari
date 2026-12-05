import {groupCopy} from '../i18n/groupFlowCopy';
import {getCurrencyMetadata} from './globalLocales';
import {toMinorUnits} from './moneyUnits';

export class GroupCurrencyUnavailable extends Error {
  readonly code='unsupported_group_currency';
  constructor(){super('Update Ari to view this recorded group currency.');}
}
export function isGroupCurrencyUnavailable(error:unknown):boolean{
  return error instanceof GroupCurrencyUnavailable || !!error&&typeof error==='object'&&'status' in error&&error.status===426;
}
export function groupCurrencyUpdateCopy(language:string):string{
  return ({en:'Update Ari to view this group’s currency safely.',hi:'इस समूह की मुद्रा सुरक्षित रूप से देखने के लिए Ari अपडेट करें।',es:'Actualiza Ari para ver la moneda de este grupo de forma segura.',fr:'Mettez Ari à jour pour afficher la devise de ce groupe en toute sécurité.','pt-BR':'Atualize o Ari para ver a moeda deste grupo com segurança.',ar:'حدّث Ari لعرض عملة هذه المجموعة بأمان.'} as Record<string,string>)[language]??'Update Ari to view this group’s currency safely.';
}
export function groupCurrencyChooseCopy(language:string):string{
  return ({en:'Choose recorded currency',hi:'दर्ज मुद्रा चुनें',es:'Elegir la moneda registrada',fr:'Choisir la devise enregistrée','pt-BR':'Escolher a moeda registrada',ar:'اختر العملة المسجلة'} as Record<string,string>)[language]??'Choose recorded currency';
}
export function groupCurrencyPrecisionCopy(language:string):string{
  return ({en:'Recorded amounts do not fit this currency’s decimal places. Check the original records; no amounts were converted.',hi:'दर्ज रकम इस मुद्रा के दशमलव स्थानों से मेल नहीं खाती। मूल रिकॉर्ड जाँचें; कोई रकम परिवर्तित नहीं की गई है।',es:'Los importes registrados no coinciden con los decimales de esta moneda. Revisa los registros originales; no se ha convertido ningún importe.',fr:'Les montants enregistrés ne correspondent pas aux décimales de cette devise. Vérifiez les données d’origine ; aucun montant n’a été converti.','pt-BR':'Os valores registrados não correspondem às casas decimais desta moeda. Confira os registros originais; nenhum valor foi convertido.',ar:'لا تتوافق المبالغ المسجلة مع المنازل العشرية لهذه العملة. راجع السجلات الأصلية؛ لم يتم تحويل أي مبلغ.'} as Record<string,string>)[language]??'Recorded amounts do not fit this currency’s decimal places. Check the original records; no amounts were converted.';
}
export function assertGroupCurrency(currency:unknown):asserts currency is string|null{
  if(currency!==null&&(typeof currency!=='string'||!getCurrencyMetadata(currency)))throw new GroupCurrencyUnavailable();
}
export function assertGroupAmount(amount:unknown,currency:string|null,allowNegative=false):asserts amount is number{
  assertGroupCurrency(currency);
  if(typeof amount!=='number'||!Number.isFinite(amount)||(!allowNegative&&amount<0)||toMinorUnits(amount,currency?getCurrencyMetadata(currency)!.minorUnit:4)===null)throw new GroupCurrencyUnavailable();
}

/** Recorded group units never follow the viewer's changing profile currency. */
export function formatGroupAmount(amount: number, currency: string | null, language: string, isPrivate = false) {
  if (isPrivate) return '••••';
  if(currency!==null&&!getCurrencyMetadata(currency))return groupCurrencyUpdateCopy(language);
  if(!Number.isFinite(amount))return groupCurrencyUpdateCopy(language);
  const number = Math.abs(amount);
  if (!currency) return toMinorUnits(number,4)===null?groupCurrencyUpdateCopy(language):`${number} (${groupCopy(language, 'Recorded currency unknown')})`;
  const minorUnit=getCurrencyMetadata(currency)!.minorUnit;
  if(toMinorUnits(number,minorUnit)===null)return groupCurrencyUpdateCopy(language);
  return new Intl.NumberFormat(language, {
    style: 'currency', currency, currencyDisplay: 'code', minimumFractionDigits: minorUnit, maximumFractionDigits: minorUnit,
  }).format(number);
}
