import {COUNTRIES,CURRENCIES,currenciesForCountry,currencyMinorUnit,isLegacyMoneyProfile,isSupportedMoneyProfile} from '../globalLocales';

it('preserves legacy account currencies without pretending unknown countries use USD',()=>{
  for(const [country,currency] of [['IN','INR'],['US','USD'],['GB','GBP'],['AU','AUD']])expect(isLegacyMoneyProfile(country,currency)).toBe(true);
  for(const [country,currency] of [['FR','EUR'],['ES','EUR'],['BR','BRL'],['AE','AED'],['JP','JPY'],['KW','KWD']])expect(isSupportedMoneyProfile(country,currency)).toBe(true);
  expect(isSupportedMoneyProfile('ZZ','USD')).toBe(false);
  expect(isSupportedMoneyProfile('JP','USD')).toBe(false);
  expect(currencyMinorUnit('JPY')).toBe(0);expect(currencyMinorUnit('EUR')).toBe(2);expect(currencyMinorUnit('KWD')).toBe(3);
});
it('keeps every registry pair and exponent internally consistent',()=>{
  expect(Object.keys(COUNTRIES).length).toBeGreaterThan(240);
  for(const currency of Object.values(CURRENCIES))expect([0,2,3]).toContain(currency.minorUnit);
  for(const [code,country] of Object.entries(COUNTRIES)){
    expect(country.code).toBe(code);
    for(const currency of currenciesForCountry(code))expect(CURRENCIES[currency]).toBeDefined();
    if(country.currency)expect(country.currencies).toContain(country.currency);
  }
});
it('never chooses a hidden default where several or no tender currencies exist',()=>{
  const ambiguous=Object.values(COUNTRIES).filter(country=>country.currencies.length!==1);
  expect(ambiguous.length).toBeGreaterThan(0);
  for(const country of ambiguous)expect(country.currency).toBeNull();
  expect(currenciesForCountry('AQ').length).toBe(Object.keys(CURRENCIES).length);
});
