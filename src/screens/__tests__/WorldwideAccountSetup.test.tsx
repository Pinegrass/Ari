import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import LanguageControl from '../../components/LanguageControl';
import AccountSetupScreen from '../AccountSetupScreen';
import { COUNTRIES, CURRENCIES, countryDisplayName, currencyDisplayName } from '../../utils/globalLocales';
import { getWorldwideCopy } from '../../i18n/worldwideCopy';

const mockDraftDisk=new Map<string,string>();
let mockDraftWriteGate:Promise<void>|null=null;
jest.mock('@react-native-async-storage/async-storage',()=>({__esModule:true,default:{getItem:jest.fn(async(key:string)=>mockDraftDisk.get(key)??null),setItem:jest.fn(async(key:string,value:string)=>{if(mockDraftWriteGate)await mockDraftWriteGate;mockDraftDisk.set(key,value);}),removeItem:jest.fn(async(key:string)=>{mockDraftDisk.delete(key);})}}));
const mockSave = jest.fn(), mockLogout = jest.fn(), mockRequest = jest.fn();
let mockTimezone = 'Pacific/Auckland';
let mockRevision = 0;
let mockOwner='owned-worldwide-fixture';
let mockPending=true;
jest.mock('expo-localization', () => ({ getCalendars: () => [{timeZone:mockTimezone}] }));
jest.mock('../../context/AuthContext', () => ({useAuth:()=>({user:{id:mockOwner,name:'Synthetic owner',countrySetupRequired:mockPending},completeOnboarding:mockSave,logout:mockLogout})}));
jest.mock('../../i18n/LanguageContext', () => ({useLanguage:()=>({language:'en',phrase:(text:string)=>text})}));
jest.mock('../../components/LanguageControl',()=>()=>null);
jest.mock('../../components/ui/Icon',()=>()=>null);
jest.mock('../../components/ScreenShell',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../api/client',()=>({apiRequest:(...args:unknown[])=>mockRequest(...args)}));
jest.mock('../../api/auth',()=>({getProviderProfile:jest.fn()}));
jest.mock('../../api/account',()=>({deleteAccount:jest.fn()}));
jest.mock('../../lib/supabase',()=>({supabase:{auth:{getUser:jest.fn()}}}));
jest.mock('../../lib/socialAuth',()=>({signInWithGoogle:jest.fn()}));
jest.mock('../../lib/appleAuth',()=>({signInWithApple:jest.fn()}));
jest.mock('../../lib/requestSession',()=>({requestSessionRevision:()=>mockRevision,requestAccountId:()=>mockOwner}));

// RN's public component getters lazily initialize native Jest modules. Resolve
// the real components as fixture setup so the first case's 5s budget measures
// account/catalog/storage behavior, rather than cold ScrollView/Modal transforms.
const nativeSetupComponents=jest.requireActual<typeof import('react-native')>('react-native');
for(const component of ['ScrollView','TextInput','TouchableOpacity','Modal','FlatList','KeyboardAvoidingView','ActivityIndicator'] as const){
  void nativeSetupComponents[component];
}

function catalog(globalRolloutEnabled=true) {
  return {moneyContract:'currency-v2',registryVersion:'ari-global-locales-v1',registrySha256:'9d68f16901f62671ed97be218223adeeecfd4a1f658584ea1dd7de8cc9a3838d',globalRolloutEnabled,
    locales:Object.values(COUNTRIES).filter(row=>globalRolloutEnabled||['IN','US','GB','AU'].includes(row.code))
      .map(row=>({...row,allowAnyCurrency:Boolean(row.allowAnyCurrency),currencyMinorUnit:row.currency?CURRENCIES[row.currency].minorUnit:null}))};
}
type Setup = ReturnType<typeof render>;
async function chooseCountry(screen:Setup, code:string) {
  await waitFor(()=>expect(screen.getByLabelText('Name').props.editable).toBe(true));
  fireEvent.press(screen.getByRole('button',{name:'Select your country'}));
  const search=await screen.findByLabelText(getWorldwideCopy('en').searchCountries);
  fireEvent.changeText(search,countryDisplayName(code,'en'));
  const row=await screen.findByRole('radio',{name:new RegExp(countryDisplayName(code,'en'))});
  fireEvent.press(row);
  await waitFor(()=>expect(screen.getByLabelText('Name').props.editable).toBe(true));
}
async function chooseCurrency(screen:Setup, code:string) {
  fireEvent.press(screen.getByRole('button',{name:getWorldwideCopy('en').chooseCurrency}));
  fireEvent.changeText(await screen.findByLabelText(getWorldwideCopy('en').searchCurrencies),code);
  fireEvent.press(await screen.findByText(`${code} — ${currencyDisplayName(code,'en')}`));
  await waitFor(()=>expect(screen.getByLabelText('Name').props.editable).toBe(true));
}
beforeEach(async()=>{mockDraftDisk.clear();mockDraftWriteGate=null;jest.clearAllMocks();mockOwner='owned-worldwide-fixture';mockPending=true;mockTimezone='Pacific/Auckland';mockRevision=0;mockSave.mockResolvedValue(undefined);mockRequest.mockResolvedValue(catalog());});

it.each([['BR','BRL'],['FR','EUR'],['ES','EUR'],['AE','AED'],['JP','JPY'],['KW','KWD']])('confirms actual %s/%s and the device IANA zone without guessing a country zone',async(country,currency)=>{
  const screen=render(<AccountSetupScreen/>);
  fireEvent.press(screen.getByRole('button',{name:'Continue'}));expect(mockSave).not.toHaveBeenCalled();
  await chooseCountry(screen,country);
  await waitFor(()=>expect(screen.getByRole('button',{name:'Continue'})).toBeEnabled());
  expect(screen.getByText(`${currency} — ${currencyDisplayName(currency,'en')}`)).toBeTruthy();
  expect(screen.getByText('Pacific/Auckland')).toBeTruthy();
  fireEvent.press(screen.getByRole('button',{name:'Continue'}));
  await waitFor(()=>expect(mockSave).toHaveBeenCalledWith('Synthetic owner',country,currency,'Pacific/Auckland'));
  expect(mockRequest.mock.calls.every(call=>call[0]==='/locales')).toBe(true);
});

it('requires explicit currency for multiple-tender and no-local-tender territories',async()=>{
  const multiple=Object.values(COUNTRIES).find(row=>row.currencies.length>1)!;
  const noTender=Object.values(COUNTRIES).find(row=>row.allowAnyCurrency)!;
  const screen=render(<AccountSetupScreen/>);await chooseCountry(screen,multiple.code);
  expect(screen.getByRole('button',{name:'Continue'})).toBeDisabled();expect(mockSave).not.toHaveBeenCalled();
  await chooseCurrency(screen,multiple.currencies[0]);expect(screen.getByRole('button',{name:'Continue'})).toBeEnabled();
  await chooseCountry(screen,noTender.code);expect(screen.getByRole('button',{name:'Continue'})).toBeDisabled();
  await chooseCurrency(screen,'KWD');fireEvent.press(screen.getByRole('button',{name:'Continue'}));
  await waitFor(()=>expect(mockSave).toHaveBeenCalledWith('Synthetic owner',noTender.code,'KWD','Pacific/Auckland'));
});

it('requires an explicit UTC choice when device timezone metadata is invalid',async()=>{
  mockTimezone='Invalid/Unknown';const screen=render(<AccountSetupScreen/>);await chooseCountry(screen,'KW');
  expect(screen.getByRole('button',{name:'Continue'})).toBeDisabled();expect(mockSave).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button',{name:getWorldwideCopy('en').utc}));
  await waitFor(()=>expect(screen.getByLabelText('Name').props.editable).toBe(true));
  expect(screen.getByRole('button',{name:getWorldwideCopy('en').utc}).props.accessibilityState).toMatchObject({selected:true});
  fireEvent.press(screen.getByRole('button',{name:'Continue'}));
  await waitFor(()=>expect(mockSave).toHaveBeenCalledWith('Synthetic owner','KW','KWD','UTC'));
});

it('retains drafts on failed save, rechecks discovery, and prevents stale-country retry after rollout is withdrawn',async()=>{
  mockSave.mockRejectedValueOnce(new Error('Synthetic outage'));
  const screen=render(<AccountSetupScreen/>);await chooseCountry(screen,'BR');
  fireEvent.changeText(screen.getByLabelText('Name'),'Edited synthetic owner');
  mockRequest.mockResolvedValue(catalog(false));
  fireEvent.press(screen.getByRole('button',{name:'Continue'}));
  await screen.findByText(/Could not finish account setup\. Please try again\./);
  await waitFor(()=>expect(mockRequest).toHaveBeenCalledTimes(2));
  expect(screen.getByDisplayValue('Edited synthetic owner')).toBeTruthy();
  expect(screen.getByText(`${'BRL'} — ${currencyDisplayName('BRL','en')}`)).toBeTruthy();
  expect(screen.getByRole('button',{name:'Continue'})).toBeDisabled();
  fireEvent.press(screen.getByRole('button',{name:'Continue'}));expect(mockSave).toHaveBeenCalledTimes(1);
  await chooseCountry(screen,'US');fireEvent.press(screen.getByRole('button',{name:'Continue'}));
  await waitFor(()=>expect(mockSave).toHaveBeenLastCalledWith('Edited synthetic owner','US','USD','Pacific/Auckland'));
});

it('failure followed by discovery error blocks repeated saves until a successful catalog retry',async()=>{
  mockSave.mockRejectedValueOnce(new Error('Synthetic outage'));
  const screen=render(<AccountSetupScreen/>);await chooseCountry(screen,'KW');
  mockRequest.mockRejectedValue(new Error('No catalog'));
  fireEvent.press(screen.getByRole('button',{name:'Continue'}));await screen.findByText(/Could not finish account setup\. Please try again\./);
  await waitFor(()=>expect(screen.getByRole('button',{name:'Continue'})).toBeDisabled());
  fireEvent.press(screen.getByRole('button',{name:'Select your country'}));
  await screen.findByText(getWorldwideCopy('en').countriesUnavailable);
  fireEvent.changeText(screen.getByLabelText(getWorldwideCopy('en').searchCountries),'Kuwait');
  mockRequest.mockResolvedValue(catalog());fireEvent.press(screen.getByRole('button',{name:getWorldwideCopy('en').retry}));
  await screen.findByRole('radio',{name:/Kuwait/});fireEvent.press(screen.getByRole('button',{name:'Close'}));
  await waitFor(()=>expect(screen.getByRole('button',{name:'Continue'})).toBeEnabled());fireEvent.press(screen.getByRole('button',{name:'Continue'}));
  await waitFor(()=>expect(mockSave).toHaveBeenCalledTimes(2));
});

it('late failure from the previous request-session revision cannot show a current-owner error',async()=>{
  let reject!:(error:Error)=>void;mockSave.mockImplementationOnce(()=>new Promise((_resolve,rejectPromise)=>{reject=rejectPromise;}));
  const screen=render(<AccountSetupScreen/>);await chooseCountry(screen,'JP');fireEvent.press(screen.getByRole('button',{name:'Continue'}));
  mockRevision++;
  await act(async()=>{reject(new Error('Previous owner failure'));});
  expect(screen.queryByText(/Could not finish account setup\. Please try again\./)).toBeNull();
});

it('restores pending country currency and explicit UTC after a real form remount without submitting',async()=>{
 const first=render(<AccountSetupScreen/>);await chooseCountry(first,'KW');
 await waitFor(()=>expect(first.getByRole('button',{name:'Continue'})).toBeEnabled());
 fireEvent.press(first.getByRole('button',{name:getWorldwideCopy('en').utc}));
 await waitFor(()=>expect(first.getByRole('button',{name:'Continue'})).toBeEnabled());
 first.unmount();const second=render(<AccountSetupScreen/>);
 await waitFor(()=>expect(second.getByRole('button',{name:'Continue'})).toBeEnabled());
 expect(second.getByText(`KWD — ${currencyDisplayName('KWD','en')}`)).toBeTruthy();
 expect(second.getByRole('button',{name:getWorldwideCopy('en').utc}).props.accessibilityState.selected).toBe(true);
 expect(mockSave).not.toHaveBeenCalled();
});
it('does not restore a draft into another owner or an already confirmed server profile',async()=>{
 const first=render(<AccountSetupScreen/>);await chooseCountry(first,'JP');
 await waitFor(()=>expect(first.getByRole('button',{name:'Continue'})).toBeEnabled());first.unmount();
 mockOwner='different-verified-owner';mockRevision++;
 const other=render(<AccountSetupScreen/>);await waitFor(()=>expect(other.getByLabelText('Name').props.editable).toBe(true));
 expect(other.queryByText(`JPY — ${currencyDisplayName('JPY','en')}`)).toBeNull();expect(other.getByRole('button',{name:'Continue'})).toBeDisabled();other.unmount();
 mockOwner='owned-worldwide-fixture';mockPending=false;mockRevision++;
 const confirmed=render(<AccountSetupScreen/>);await act(async()=>{});
 expect(confirmed.queryByText(`JPY — ${currencyDisplayName('JPY','en')}`)).toBeNull();expect(confirmed.getByRole('button',{name:'Continue'})).toBeDisabled();expect(mockSave).not.toHaveBeenCalled();
});
it('rechecks the current rollout before restoring a formerly allowed worldwide draft',async()=>{
 const first=render(<AccountSetupScreen/>);await chooseCountry(first,'BR');
 await waitFor(()=>expect(first.getByRole('button',{name:'Continue'})).toBeEnabled());first.unmount();mockRequest.mockResolvedValue(catalog(false));
 const second=render(<AccountSetupScreen/>);await waitFor(()=>expect(second.getByLabelText('Name').props.editable).toBe(true));
 expect(second.queryByText(`BRL — ${currencyDisplayName('BRL','en')}`)).toBeNull();expect(second.getByRole('button',{name:'Continue'})).toBeDisabled();expect(mockSave).not.toHaveBeenCalled();
});

it('prevents language reload and confirmation until a selected draft is durably written',async()=>{
 const first=render(<AccountSetupScreen/>);await waitFor(()=>expect(first.getByLabelText('Name').props.editable).toBe(true));
 expect(first.UNSAFE_queryByType(LanguageControl)).not.toBeNull();
 fireEvent.press(first.getByRole('button',{name:'Select your country'}));
 fireEvent.changeText(await first.findByLabelText(getWorldwideCopy('en').searchCountries),'Kuwait');
 const country=await first.findByRole('radio',{name:/Kuwait/});
 let release!:()=>void;mockDraftWriteGate=new Promise(resolve=>{release=resolve;});fireEvent.press(country);
 await waitFor(()=>expect(first.UNSAFE_queryByType(LanguageControl)).toBeNull());
 expect(first.getByLabelText('Name').props.editable).toBe(false);expect(mockSave).not.toHaveBeenCalled();
 await act(async()=>{release();mockDraftWriteGate=null;});await waitFor(()=>expect(first.getByRole('button',{name:'Continue'})).toBeEnabled());
 expect(first.UNSAFE_queryByType(LanguageControl)).not.toBeNull();first.unmount();
 const second=render(<AccountSetupScreen/>);await waitFor(()=>expect(second.getByRole('button',{name:'Continue'})).toBeEnabled());
 expect(second.getByText(`KWD — ${currencyDisplayName('KWD','en')}`)).toBeTruthy();expect(mockSave).not.toHaveBeenCalled();
});
