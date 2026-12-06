import { formatCurrency, formatCurrencyFull, getLocale } from '../locale';
import { decimalSeparator, parseLocalizedMoneyInput } from '../moneyUnits';
import { getCurrentMonth, todayISO } from '../dateHelpers';
import { calendarToday, zonedInstant } from '../../lib/billSchedule';
import { zonedDateTimeParts } from '../zonedDateTimeParts';

const nativeNumberFormat = Intl.NumberFormat;
const numberParts = Object.getOwnPropertyDescriptor(Intl.NumberFormat.prototype, 'formatToParts')!;
const dateParts = Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, 'formatToParts')!;
const numberFormat = Object.getOwnPropertyDescriptor(Intl.NumberFormat.prototype, 'format')!;
const dateFormat = Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, 'format')!;

describe.each(['missing', 'throwing'] as const)('Hermes Intl parts %s', mode => {
  beforeEach(() => {
    const value = mode === 'missing' ? undefined : () => { throw new TypeError('Unsupported Intl parts'); };
    Object.defineProperty(Intl.NumberFormat.prototype, 'formatToParts', { configurable: true, writable: true, value });
    Object.defineProperty(Intl.DateTimeFormat.prototype, 'formatToParts', { configurable: true, writable: true, value });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(Intl.NumberFormat.prototype, 'formatToParts', numberParts);
    Object.defineProperty(Intl.DateTimeFormat.prototype, 'formatToParts', dateParts);
    Object.defineProperty(Intl.NumberFormat.prototype, 'format', numberFormat);
    Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', dateFormat);
  });

  it.each([['JP','JPY',123,0,'en'],['GB','GBP',12.34,2,'en'],['KW','KWD',1.234,3,'ar']] as const)(
    'preserves %s currency/precision and signs using the actual format API', (country,currency,amount,digits,language) => {
      const locale=getLocale(country,currency,language);
      const formatter=new nativeNumberFormat(locale.localeTag,{style:'currency',currency,currencyDisplay:'narrowSymbol',minimumFractionDigits:digits,maximumFractionDigits:digits});
      expect(formatCurrency(amount,locale)).toBe(formatter.format(amount));
      expect(formatCurrency(-amount,locale)).toBe(formatter.format(amount));
      expect(formatCurrencyFull(-amount,locale)).toBe(formatter.format(-amount));
      expect(formatCurrency(0,locale)).toBe(formatter.format(0));
    });

  it('retries a rejected narrow symbol with standard symbol at the same scale', () => {
    const locale=getLocale('KW','KWD','en');
    const expected=new nativeNumberFormat(locale.localeTag,{style:'currency',currency:'KWD',currencyDisplay:'symbol',minimumFractionDigits:3,maximumFractionDigits:3}).format(-1.234);
    const spy=jest.spyOn(Intl,'NumberFormat').mockImplementation((locales,options) => {
      if (options?.currencyDisplay==='narrowSymbol') throw new RangeError('Unsupported narrowSymbol');
      return new nativeNumberFormat(locales,options);
    });
    expect(formatCurrencyFull(-1.234,locale)).toBe(expected);
    expect(spy.mock.calls.map(call=>call[1]?.currencyDisplay)).toEqual(['narrowSymbol','symbol']);
  });

  it('uses explicit ISO and the confirmed exponent if all Intl currency formatting fails', () => {
    const kw=getLocale('KW','KWD'),jp=getLocale('JP','JPY');
    jest.spyOn(Intl,'NumberFormat').mockImplementation(()=>{throw new Error('Unavailable formatter');});
    expect(formatCurrencyFull(-1.234,kw)).toBe('KWD -1.234');
    expect(formatCurrency(1.234,kw)).toBe('KWD 1.234');
    expect(formatCurrency(123,jp)).toBe('JPY 123');
  });

  it.each([
    ['en-GB','12.34',2,12.34,'.'],['hi-IN','१२.३४',2,12.34,'.'],['es-ES','12,34',2,12.34,','],
    ['fr-FR','12,34',2,12.34,','],['pt-BR','12,34',2,12.34,','],['ar-KW','\u061c\u202b١٢٫٣٤٥\u202c\u200f',3,12.345,'٫'],
  ] as const)('accepts ungrouped %s entry without guessing its separator', (locale,text,scale,value,separator) => {
    expect(decimalSeparator(locale)).toBe(separator);
    expect(parseLocalizedMoneyInput(text,scale,locale)).toBe(value);
  });
  it.each([['en-GB','1,000.00',2],['en-GB','1,000',3],['pt-BR','1.000,00',2],['fr-FR','1\u202f000,00',2],['ar-KW','١٬٠٠٠٫٠٠٠',3],['en-JP','1.1',0],['ar-KW','١٫٠٠٠١',3]] as const)(
    'rejects grouped or excess-precision %s input %s', (locale,text,scale)=>expect(parseLocalizedMoneyInput(text,scale,locale)).toBeNull());
  it('rejects unavailable or ambiguous decimal formatting instead of guessing dot/comma', () => {
    Object.defineProperty(Intl.NumberFormat.prototype,'format',{configurable:true,get:()=>()=> '1,1.0'});
    expect(()=>decimalSeparator('pt-BR')).toThrow('Unavailable locale decimal separator');
    expect(parseLocalizedMoneyInput('12,34',2,'pt-BR')).toBeNull();
  });

  it('preserves selected-account midnight/month/year across extreme zones', () => {
    const now=new Date('2026-12-31T23:30:00Z');
    expect(todayISO('Pacific/Kiritimati',now)).toBe('2027-01-01');
    expect(getCurrentMonth('Pacific/Kiritimati',now)).toBe('2027-01');
    expect(todayISO('Etc/GMT+12',now)).toBe('2026-12-31');
    expect(calendarToday(now,'America/New_York')).toEqual({year:2026,month:12,day:31});
    expect(zonedDateTimeParts(new Date('2026-12-05T00:30:00Z'),'UTC')).toEqual({year:2026,month:12,day:5,hour:0,minute:30});
  });
  it('keeps reminder DST offsets and rejects a nonexistent local time', () => {
    expect(zonedInstant({year:2026,month:3,day:8},9,0,'America/New_York').toISOString()).toBe('2026-03-08T13:00:00.000Z');
    expect(zonedInstant({year:2026,month:11,day:1},9,0,'America/New_York').toISOString()).toBe('2026-11-01T14:00:00.000Z');
    expect(()=>zonedInstant({year:2026,month:3,day:8},2,30,'America/New_York')).toThrow('Unavailable local reminder time');
    expect(()=>todayISO('Not/AZone',new Date())).toThrow();
  });
  it('validates h24 and optional AM/PM without changing the calendar date', () => {
    let formatted='12/05/2026, 24:30';
    Object.defineProperty(Intl.DateTimeFormat.prototype,'format',{configurable:true,get:()=>()=>formatted});
    expect(zonedDateTimeParts(new Date(),'UTC')).toEqual({year:2026,month:12,day:5,hour:0,minute:30});
    formatted='12/05/2026, 12:30 AM';
    expect(zonedDateTimeParts(new Date(),'UTC').hour).toBe(0);
    formatted='12/05/2026, 12:30 PM';
    expect(zonedDateTimeParts(new Date(),'UTC').hour).toBe(12);
    formatted='02/30/2026, 09:00';
    expect(()=>todayISO('UTC',new Date())).toThrow('Unavailable account date/time');
    formatted='ambiguous';
    expect(()=>calendarToday(new Date(),'UTC')).toThrow('Unavailable account date/time');
  });
});
