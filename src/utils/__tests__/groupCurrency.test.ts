import {formatGroupAmount,groupCurrencyUpdateCopy} from '../groupCurrency';

it('keeps zero- and three-place group units without profile-currency fallback',()=>{
  expect(formatGroupAmount(123,'JPY','en')).toMatch(/JPY.*123$/);
  expect(formatGroupAmount(1.001,'KWD','en')).toMatch(/KWD.*1\.001$/);
  expect(formatGroupAmount(1.001,'KWD','fr')).toContain('1,001');
  // CLDR/ICU versions choose Latin or Arabic digits for generic "ar"; both
  // must retain the recorded third decimal rather than rounding to cents.
  expect(formatGroupAmount(1.001,'KWD','ar')).toMatch(/1\.001|١٫٠٠١/);
});
it('preserves unconfirmed historical digits and masks private amounts',()=>{
  expect(formatGroupAmount(1.001,null,'en')).toBe('1.001 (Recorded currency unknown)');
  expect(formatGroupAmount(1.001,'KWD','en',true)).toBe('••••');
});
it('replaces unsupported or wrongly scaled values with a clear update state',()=>{
  expect(formatGroupAmount(1,'ZZZ','en')).toBe(groupCurrencyUpdateCopy('en'));
  expect(formatGroupAmount(1.001,'JPY','en')).toBe(groupCurrencyUpdateCopy('en'));
  expect(formatGroupAmount(Number.NaN,'KWD','en')).toBe(groupCurrencyUpdateCopy('en'));
});
