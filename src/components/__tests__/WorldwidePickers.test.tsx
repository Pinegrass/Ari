/* eslint-disable @typescript-eslint/no-require-imports -- Isolated native mock factories. */
import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import CountryPicker from '../CountryPicker';
import CurrencyPicker from '../CurrencyPicker';
import { getSupportedLocales } from '../../api/locales';
import { COUNTRIES, CURRENCIES, countryDisplayName, currencyDisplayName } from '../../utils/globalLocales';
import { getWorldwideCopy } from '../../i18n/worldwideCopy';
import type { Language } from '../../i18n/languages';
import { getLocale, parseAmountInput } from '../../utils/locale';
import AddTransactionScreen from '../../screens/AddTransactionScreen';
import { isMoneyProfileReady } from '../../utils/moneyProfile';
import type { User } from '../../types';

const mockRequest=jest.fn();let mockLanguage:Language='en';
const mockAdd=jest.fn(),mockUpdate=jest.fn(),mockDelete=jest.fn(),mockBack=jest.fn(),mockFetchCategories=jest.fn();
let mockNativeCountry='KW',mockNativeCurrency='KWD';
jest.mock('../../api/client',()=>({apiRequest:(...args:unknown[])=>mockRequest(...args)}));
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({language:mockLanguage,phrase:(text:string)=>text})}));
jest.mock('../ui/Icon',()=>()=>null);
jest.mock('react-native-safe-area-context',()=>({SafeAreaView:require('react-native').View,useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})}));
jest.mock('../../context/DataContext',()=>({useData:()=>({addTransaction:mockAdd,updateTransaction:mockUpdate,deleteTransaction:mockDelete,userCategories:[],fetchUserCategories:mockFetchCategories})}));
jest.mock('../../hooks/useLocale',()=>({useLocale:()=>({locale:require('../../utils/locale').getLocale(mockNativeCountry,mockNativeCurrency,'en')})}));
jest.mock('../../hooks/useVoiceInput',()=>({useVoiceInput:()=>({transcript:'',isAvailable:false})}));
jest.mock('../../hooks/useHaptics',()=>({useHaptics:()=>({light:jest.fn(),success:jest.fn(),error:jest.fn()})}));
jest.mock('../CategoryPicker',()=>()=>null);
jest.mock('../ConfidenceConfirmSheet',()=>()=>null);
jest.mock('../../api/parse',()=>({parseExpenseAI:jest.fn()}));
jest.mock('@react-native-community/datetimepicker',()=>()=>null);
function catalog(globalRolloutEnabled=true) {
  return {moneyContract:'currency-v2',registryVersion:'ari-global-locales-v1',registrySha256:'9d68f16901f62671ed97be218223adeeecfd4a1f658584ea1dd7de8cc9a3838d',globalRolloutEnabled,
    locales:Object.values(COUNTRIES).filter(row=>globalRolloutEnabled||['IN','US','GB','AU'].includes(row.code))
      .map(row=>({...row,allowAnyCurrency:Boolean(row.allowAnyCurrency),currencyMinorUnit:row.currency?CURRENCIES[row.currency].minorUnit:null}))};
}
beforeEach(()=>{jest.clearAllMocks();mockRequest.mockReset();mockLanguage='en';mockRequest.mockResolvedValue(catalog());mockNativeCountry='KW';mockNativeCurrency='KWD';mockAdd.mockResolvedValue({ok:true});});

it('discovery failure exposes retry instead of a built-in worldwide fallback',async()=>{
  mockRequest.mockRejectedValueOnce(new Error('Synthetic offline')).mockResolvedValueOnce(catalog());
  const onChange=jest.fn(),availability=jest.fn();const screen=render(<CountryPicker value="" onChange={onChange} onAvailabilityChange={availability}/>);
  fireEvent.press(screen.getByRole('button',{name:'Select your country'}));
  await screen.findByText(getWorldwideCopy('en').countriesUnavailable);expect(screen.queryAllByRole('radio')).toHaveLength(0);
  expect(availability).toHaveBeenLastCalledWith(null);
  fireEvent.press(screen.getByRole('button',{name:getWorldwideCopy('en').retry}));
  await waitFor(()=>expect(availability).toHaveBeenLastCalledWith(expect.arrayContaining(['BR','FR','ES','AE','JP','KW'])));
  fireEvent.changeText(screen.getByLabelText(getWorldwideCopy('en').searchCountries),'Kuwait');
  fireEvent.press(await screen.findByRole('radio',{name:/Kuwait/}));expect(onChange).toHaveBeenCalledWith('KW');
// The first native render can exceed five seconds on a cold Windows worker.
// This is a UI-test budget; the mocked API and production deadlines are unchanged.
},15000);

it.each(['hash','version','contract','minorUnit','currency','options','allowAny','localeTag','name','rollout','duplicate','empty'] as const)('rejects %s metadata inconsistency before country selection',async(field)=>{
  const wrong=catalog(),kw=wrong.locales.find(row=>row.code==='KW')!;
  if(field==='hash')wrong.registrySha256='incorrect';if(field==='version')wrong.registryVersion='old';if(field==='contract')wrong.moneyContract='currency-v1';
  if(field==='minorUnit')kw.currencyMinorUnit=2;if(field==='currency')kw.currency='USD';if(field==='options')kw.currencies=['USD'];
  if(field==='allowAny')kw.allowAnyCurrency=true;if(field==='localeTag')kw.localeTag='en-US';if(field==='name')kw.name='Wrong country';
  if(field==='rollout')wrong.globalRolloutEnabled=false;if(field==='duplicate')wrong.locales.push({...kw});if(field==='empty')wrong.locales=[];
  mockRequest.mockResolvedValue(wrong);await expect(getSupportedLocales()).rejects.toThrow();
});

it('rollout off lists only the four real legacy choices and refresh cannot restore a late expanded catalog',async()=>{
  let resolve!:(value:ReturnType<typeof catalog>)=>void;
  mockRequest.mockImplementationOnce(()=>new Promise<ReturnType<typeof catalog>>(finish=>{resolve=finish;})).mockResolvedValue(catalog(false));
  const availability=jest.fn(),onChange=jest.fn();const screen=render(<CountryPicker value="BR" onChange={onChange} onAvailabilityChange={availability} refreshKey={0}/>);
  await waitFor(()=>expect(mockRequest).toHaveBeenCalledTimes(1));
  screen.rerender(<CountryPicker value="BR" onChange={onChange} onAvailabilityChange={availability} refreshKey={1}/>);
  await waitFor(()=>expect(availability).toHaveBeenLastCalledWith(['AU','GB','IN','US']));
  await act(async()=>{resolve(catalog());});expect(availability).toHaveBeenLastCalledWith(['AU','GB','IN','US']);
  fireEvent.press(screen.getByRole('button',{name:'Select your country'}));
  fireEvent.changeText(screen.getByLabelText(getWorldwideCopy('en').searchCountries),'Brazil');
  await screen.findByText(getWorldwideCopy('en').noResults);expect(onChange).not.toHaveBeenCalled();
});

it.each(['en','hi','es','fr','pt-BR','ar'] as Language[])('country and currency radio names are readable in %s and retain ISO currency identity',async(language)=>{
  mockLanguage=language;const copy=getWorldwideCopy(language),change=jest.fn();
  const country=render(<CountryPicker value="BR" onChange={change}/>);fireEvent.press(country.getByRole('button',{name:'Select your country'}));
  const localizedName=countryDisplayName('BR',language);fireEvent.changeText(await country.findByLabelText(copy.searchCountries),localizedName);
  const row=await country.findByRole('radio',{name:new RegExp(localizedName)});expect(row.props.accessibilityState).toMatchObject({selected:true});
  fireEvent.press(row);expect(change).toHaveBeenCalledWith('BR');country.unmount();
  const currency=render(<CurrencyPicker country="KW" value="KWD" onChange={change}/>);
  fireEvent.press(currency.getByRole('button',{name:copy.chooseCurrency}));
  const name=`KWD — ${currencyDisplayName('KWD',language)}`;const selected=currency.getByRole('radio',{name});
  expect(selected.props.accessibilityState).toMatchObject({selected:true});fireEvent.press(selected);expect(change).toHaveBeenLastCalledWith('KWD');
});

it('native amount parsing follows chosen zero/three precision rather than a fixed two-digit scale',()=>{
  const yen=getLocale('JP','JPY','en'),dinar=getLocale('KW','KWD','en');
  expect(parseAmountInput('123',yen)).toBe(123);expect(parseAmountInput('123.1',yen)).toBeNull();
  expect(parseAmountInput('0.001',dinar)).toBe(0.001);expect(parseAmountInput('12.345',dinar)).toBe(12.345);expect(parseAmountInput('12.3456',dinar)).toBeNull();
});

function entry(prefill?:number) {
  return render(<AddTransactionScreen {...({navigation:{goBack:mockBack},route:{params:prefill===undefined?undefined:{prefill:{amount:prefill}}}} as unknown as React.ComponentProps<typeof AddTransactionScreen>)}/>);
}
it('actual KWD native keypad retains three decimals and blocks a fourth digit before saving',async()=>{
  const screen=entry();for(const key of ['1','2','.','3','4','5','6'])fireEvent.press(screen.getByRole('button',{name:key}));
  expect(screen.getByText(/12\.345/)).toBeTruthy();expect(screen.queryByText(/12\.3456/)).toBeNull();
  fireEvent.press(screen.getByLabelText('Save entry'));
  await waitFor(()=>expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({amount:12.345})));
});
it('actual JPY native keypad offers whole units without a decimal key',async()=>{
  mockNativeCountry='JP';mockNativeCurrency='JPY';const screen=entry();expect(screen.queryByRole('button',{name:'.'})).toBeNull();
  for(const key of ['1','2','3'])fireEvent.press(screen.getByRole('button',{name:key}));fireEvent.press(screen.getByLabelText('Save entry'));
  await waitFor(()=>expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({amount:123})));
});
it.each([['JP','JPY',1.1],['KW','KWD',1.2345]] as const)('invalid prefilled %s/%s precision cannot reach the native save boundary',async(country,currency,amount)=>{
  mockNativeCountry=country;mockNativeCurrency=currency;const screen=entry(amount);
  expect(screen.getByLabelText('Save entry')).toBeDisabled();fireEvent.press(screen.getByLabelText('Save entry'));
  await act(async()=>{await Promise.resolve();});expect(mockAdd).not.toHaveBeenCalled();
});

it.each([['IN','INR'],['US','USD'],['GB','GBP'],['AU','AUD']])('legacy %s/%s remains available but explicit invalid contract/precision/timezone fails closed',(country,currency)=>{
  const legacy={id:'synthetic-owner',country,currency,countrySetupRequired:false,moneyContract:'currency-v1',currencyMinorUnit:2,reportTimezone:'UTC'} as User;
  expect(isMoneyProfileReady(legacy)).toBe(true);
  expect(isMoneyProfileReady({...legacy,moneyContract:'currency-future'} as unknown as User)).toBe(false);
  expect(isMoneyProfileReady({...legacy,currencyMinorUnit:3})).toBe(false);
  expect(isMoneyProfileReady({...legacy,reportTimezone:'Invalid/Unknown'})).toBe(false);
});
it('expanded KWD profiles cannot use an old or missing contract even with valid precision and timezone',()=>{
  const expanded={id:'synthetic-owner',country:'KW',currency:'KWD',countrySetupRequired:false,moneyContract:'currency-v2',currencyMinorUnit:3,reportTimezone:'Asia/Kuwait'} as User;
  expect(isMoneyProfileReady(expanded)).toBe(true);
  expect(isMoneyProfileReady({...expanded,moneyContract:'currency-v1'})).toBe(false);
  expect(isMoneyProfileReady({...expanded,moneyContract:undefined})).toBe(false);
});
