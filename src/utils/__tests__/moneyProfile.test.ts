import {isMoneyProfileReady,requiresVersionedMoneyCache} from '../moneyProfile';
import {getCountryMetadata,getCurrencyMetadata} from '../globalLocales';
import type {User} from '../../types';

const profile=(patch:Partial<User>={})=>({id:'fixture',country:'US',currency:'USD',countrySetupRequired:false,...patch}) as User;
it('keeps legacy profiles available and fences expanded currency metadata',()=>{
 expect(isMoneyProfileReady(profile())).toBe(true);
 const global=profile({country:'KW',currency:'KWD',moneyContract:'currency-v2',currencyMinorUnit:3,reportTimezone:'Asia/Kuwait'});
 expect(isMoneyProfileReady(global)).toBe(true);
 for(const patch of [{moneyContract:undefined},{currencyMinorUnit:2},{reportTimezone:undefined},{reportTimezone:'Not/AZone'},{country:'JP'},{currency:'USD'}])expect(isMoneyProfileReady({...global,...patch} as User)).toBe(false);
 expect(isMoneyProfileReady(profile({countrySetupRequired:true}))).toBe(false);
 expect(isMoneyProfileReady(profile({country:'ZZ'}))).toBe(false);
});
it('stores expanded profiles beyond the legacy fallback cache',()=>{
 expect(requiresVersionedMoneyCache(profile())).toBe(false);
 expect(requiresVersionedMoneyCache(profile({country:'BR',currency:'BRL'}))).toBe(true);
 expect(requiresVersionedMoneyCache(profile({moneyContract:'currency-v2'}))).toBe(true);
});
it.each(['__proto__','constructor','toString','ZZ'])('rejects malformed metadata key %s',key=>{
 expect(getCountryMetadata(key)).toBeNull();expect(getCurrencyMetadata(key)).toBeNull();
});
