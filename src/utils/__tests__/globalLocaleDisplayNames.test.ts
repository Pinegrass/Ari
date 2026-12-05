import displayNames from '../../data/locale_display_names.json';
import {COUNTRIES,CURRENCIES,countryDisplayName,currencyDisplayName,currencyMinorUnit} from '../globalLocales';
const languages=['en','hi','es','fr','pt-BR','ar'] as const;
const brazil={en:'Brazil',hi:'ब्राज़ील',es:'Brasil',fr:'Brésil','pt-BR':'Brasil',ar:'البرازيل'};
const original=Object.getOwnPropertyDescriptor(Intl,'DisplayNames')!;
afterEach(()=>Object.defineProperty(Intl,'DisplayNames',original));
it('pins the same canonical registry and complete CLDR maps, without altering codes or exponents',()=>{
  expect(displayNames.registrySha256).toBe('9d68f16901f62671ed97be218223adeeecfd4a1f658584ea1dd7de8cc9a3838d');
  expect(displayNames.source.version).toBe('48.0.0');expect(displayNames.source.licenseNotice).toContain('UNICODE LICENSE');
  expect(Object.keys(displayNames.languages)).toEqual(languages);
  for(const language of languages){
    const map=displayNames.languages[language];
    expect(Object.keys(map.countries).sort()).toEqual(Object.keys(COUNTRIES).sort());
    expect(Object.keys(map.currencies).sort()).toEqual(Object.keys(CURRENCIES).sort());
    for(const name of [...Object.values(map.countries),...Object.values(map.currencies)])expect(name.trim().length).toBeGreaterThan(1);
  }
  expect(currencyMinorUnit('JPY')).toBe(0);expect(currencyMinorUnit('USD')).toBe(2);expect(currencyMinorUnit('KWD')).toBe(3);
});
it.each(languages)('uses localized %s maps when Hermes Intl.DisplayNames is absent, throwing or English-only',language=>{
  for(const implementation of [undefined,class{constructor(){throw new Error('Unsupported');}},class{of(){return 'Brazil';}}]){
    Object.defineProperty(Intl,'DisplayNames',{configurable:true,writable:true,value:implementation});
    expect(countryDisplayName('BR',language)).toBe(brazil[language]);
    const map=displayNames.languages[language];
    for(const code of Object.keys(COUNTRIES))expect(countryDisplayName(code,language)).toBe(map.countries[code as keyof typeof map.countries]);
    for(const code of Object.keys(CURRENCIES))expect(currencyDisplayName(code,language)).toBe(map.currencies[code as keyof typeof map.currencies]);
  }
});
it('has Arabic names for newer CLDR territory/currency codes, regional aliases and stable unknown ISO identities',()=>{
  Object.defineProperty(Intl,'DisplayNames',{configurable:true,writable:true,value:undefined});
  expect(countryDisplayName('CQ','ar')).toBe('سارك');expect(currencyDisplayName('XCG','ar')).toBe('غيلدر كاريبي');expect(currencyDisplayName('ZWG','ar')).toBe('ذهب زيمبابوي');
  expect(countryDisplayName('BR','ar-SA')).toBe('البرازيل');expect(countryDisplayName('BR','pt_br')).toBe('Brasil');
  for(const code of ['ZZ','__proto__','constructor'])expect(countryDisplayName(code,'ar')).toBe(code);
  for(const code of ['ZZZ','__proto__','constructor'])expect(currencyDisplayName(code,'ar')).toBe(code);
  expect(currencyDisplayName('KWD','unsupported!')).toBe(CURRENCIES.KWD.name);
});
