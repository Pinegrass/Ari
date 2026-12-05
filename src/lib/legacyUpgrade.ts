/** Finite build57 bridge: no receipt/permission emulation or storage migration. */
export const LEGACY_SUPPORT_EMAIL='support@pinegrass.in';
export const LEGACY_PLAY_URL='https://play.google.com/store/apps/details?id=com.pinegrass.ari';
export const LEGACY_WEB_URL='https://aritomo.in/login';
export type LegacyFeature='goals'|'ai'|'setup'|'signup';
export const legacyUpgradeCopy:Record<LegacyFeature,string>={
 goals:'Adding savings needs a newer Ari version with safe retry and currency confirmation. Existing recorded goals remain available; no balance is changed here.',
 ai:'AI suggestions and Tomo requests need a newer Ari version with sharing controls. Your text stays here. Manual entries and recorded reports remain available.',
 setup:'This account needs country and currency setup in a newer Ari version. This version cannot complete setup safely. Your saved records are kept.',
 signup:'New accounts use Google or Apple with country and currency setup in a newer Ari version. Existing email and provider sign-in remain available.',
};
export class LegacyUpgradeRequiredError extends Error {
 readonly code='legacy_upgrade_required';
 constructor(public readonly feature:LegacyFeature){super(legacyUpgradeCopy[feature]);}
}
export function requiresLegacySetup(value:unknown):boolean{return !!value&&typeof value==='object'&&(value as{countrySetupRequired?:unknown}).countrySetupRequired===true;}
export function legacyGoalCurrencyKnown(goal:unknown,currency:string):boolean{
 return ['INR','USD','GBP','AUD'].includes(currency)&&!!goal&&typeof goal==='object'&&(goal as{currency?:unknown}).currency===currency;
}
