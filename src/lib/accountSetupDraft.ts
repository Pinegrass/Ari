import AsyncStorage from '@react-native-async-storage/async-storage';
import {assertAccountStorageActive,withAccountStorage} from './accountStorage';
import {getCountryMetadata,isSupportedMoneyProfile} from '../utils/globalLocales';
import {validReportTimezone} from '../utils/moneyProfile';

export type AccountSetupDraft={country:string;currency:string;timezone:string|null};
const PREFIX='ari_account_setup_draft_v1:';
function key(owner:string){return PREFIX+encodeURIComponent(owner);}
function valid(value:unknown):value is AccountSetupDraft{
 if(!value||typeof value!=='object')return false;
 const draft=value as AccountSetupDraft;
 return typeof draft.country==='string'&&typeof draft.currency==='string'
  &&(draft.country===''?draft.currency==='':!!getCountryMetadata(draft.country)&&(draft.currency===''||isSupportedMoneyProfile(draft.country,draft.currency)))
  &&(draft.timezone===null||validReportTimezone(draft.timezone));
}
function assertCurrent(current:()=>boolean){if(!current())throw new Error('Account changed');}
export function readAccountSetupDraft(owner:string,allowedCountries:readonly string[],current:()=>boolean):Promise<AccountSetupDraft|null>{
 return withAccountStorage(owner,async()=>{
  assertCurrent(current);await assertAccountStorageActive(owner);assertCurrent(current);
  const stored=await AsyncStorage.getItem(key(owner));assertCurrent(current);await assertAccountStorageActive(owner);assertCurrent(current);
  if(!stored)return null;
  try{
   const value=JSON.parse(stored);
   if(value.owner!==owner||!valid(value.draft)||value.draft.country&&!allowedCountries.includes(value.draft.country))return null;
   return value.draft;
  }catch{return null;}
 });
}
export function writeAccountSetupDraft(owner:string,draft:AccountSetupDraft,allowedCountries:readonly string[],current:()=>boolean):Promise<void>{
 if(!valid(draft)||(draft.country&&!allowedCountries.includes(draft.country)))return Promise.reject(new Error('Invalid account setup draft'));
 return withAccountStorage(owner,async()=>{
  assertCurrent(current);await assertAccountStorageActive(owner);assertCurrent(current);
  // No name, email, token or financial record belongs in this preference draft.
  await AsyncStorage.setItem(key(owner),JSON.stringify({owner,draft:{country:draft.country,currency:draft.currency,timezone:draft.timezone}}));
 });
}
/** Called only after confirmed setup/deletion, including after the deletion fence. */
export function eraseDeletedAccountSetupDraft(owner:string):Promise<void>{
 return withAccountStorage(owner,()=>AsyncStorage.removeItem(key(owner)));
}
