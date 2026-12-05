import type {User} from '../types';
import {currencyMinorUnit,isLegacyMoneyProfile,isSupportedMoneyProfile,MONEY_CONTRACT} from './globalLocales';

export function requiresVersionedMoneyCache(user: Pick<User,'country'|'currency'|'moneyContract'>): boolean {
  return user.moneyContract === MONEY_CONTRACT || (!!user.country && !!user.currency && !isLegacyMoneyProfile(user.country,user.currency));
}
export function validReportTimezone(timezone: unknown): timezone is string {
  if (typeof timezone !== 'string' || !timezone || timezone.length > 64) return false;
  try { new Intl.DateTimeFormat('en', {timeZone:timezone}).format(0); return true; } catch { return false; }
}
/** A profile is not permission to reinterpret its ledger in a fallback currency. */
export function isMoneyProfileReady(user: User | null | undefined): boolean {
  if (!user || user.countrySetupRequired !== false || !isSupportedMoneyProfile(user.country,user.currency)) return false;
  if (user.currencyMinorUnit !== undefined && user.currencyMinorUnit !== currencyMinorUnit(user.currency!)) return false;
  if (user.reportTimezone != null && !validReportTimezone(user.reportTimezone)) return false;
  if (user.moneyContract !== undefined && !['currency-v1',MONEY_CONTRACT].includes(user.moneyContract)) return false;
  if (isLegacyMoneyProfile(user.country,user.currency)) return true;
  return user.moneyContract === MONEY_CONTRACT && user.currencyMinorUnit === currencyMinorUnit(user.currency!) && validReportTimezone(user.reportTimezone);
}
