/* eslint-disable @typescript-eslint/no-require-imports -- Isolated native bill screen fixtures. */
import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import BillsScreen from '../BillsScreen';
import type { Bill } from '../../lib/bills';
import { getCurrencyMetadata } from '../../utils/globalLocales';

let mockCountry='GB',mockCurrency='GBP',mockLanguage='en',mockOwner='account-a',mockUserOwner='account-a',mockSession=1;
let mockBills:Bill[]=[];
const mockSave=jest.fn(),mockPermission=jest.fn();
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({language:mockLanguage,phrase:(text:string)=>text})}));
jest.mock('../../hooks/useLocale',()=>({useLocale:()=>({locale:require('../../utils/locale').getLocale(mockCountry,mockCurrency,mockLanguage)})}));
jest.mock('../../context/AuthContext',()=>({useAuth:()=>({user:{id:mockUserOwner,country:mockCountry,currency:mockCurrency,countrySetupRequired:false,moneyContract:['IN','US','GB','AU'].includes(mockCountry)?'currency-v1':'currency-v2',currencyMinorUnit:require('../../utils/globalLocales').getCurrencyMetadata(mockCurrency)?.minorUnit,reportTimezone:'UTC'}})}));
jest.mock('../../lib/requestSession',()=>({requestSessionRevision:()=>mockSession}));
jest.mock('../../lib/bills',()=>({...jest.requireActual('../../lib/bills'),
  currentBillAccount:()=>mockOwner,billTimeZone:()=> 'UTC',getBills:async()=>mockBills,
  saveBill:(bill:Bill)=>mockSave(bill),deleteBill:jest.fn(),ensureNotificationPermission:()=>mockPermission()}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({goBack:jest.fn()}),useFocusEffect:(callback:()=>void)=>require('react').useEffect(callback,[callback])}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})}));
jest.mock('../../components/ScreenShell',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../components/ui/AnimatedEntry',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../components/ui/Icon',()=>()=>null);
jest.mock('../../hooks/useHaptics',()=>({useHaptics:()=>({light:jest.fn(),success:jest.fn(),error:jest.fn(),warning:jest.fn()})}));
jest.mock('../../lib/analytics',()=>({track:jest.fn()}));

beforeEach(()=>{jest.clearAllMocks();mockCountry='GB';mockCurrency='GBP';mockLanguage='en';mockOwner='account-a';mockUserOwner='account-a';mockSession=1;mockBills=[];
  mockPermission.mockResolvedValue(true);mockSave.mockImplementation(async(bill:Bill)=>{mockBills=[bill];return bill;});});
async function open(){const screen=render(<BillsScreen/>);await waitFor(()=>expect(screen.getByLabelText('Add bill')).toBeTruthy());fireEvent.press(screen.getByLabelText('Add bill'));fireEvent.changeText(screen.getByLabelText('Name'),'Synthetic monthly bill');return screen;}

it.each([
  ['GB','GBP','en','19.99',19.99],['KW','KWD','en','1.001',1.001],['JP','JPY','en','125',125],
  ['BR','BRL','pt-BR','19,99',19.99],['KW','KWD','ar','١٫٠٠١',1.001],
] as const)('real %s/%s bill input keeps localized %s text %s and saves exact major units',async(country,currency,language,text,expected)=>{
  mockCountry=country;mockCurrency=currency;mockLanguage=language;const screen=await open();const amount=screen.getByLabelText(`Amount (${currency})`);
  fireEvent.changeText(amount,text);expect(screen.getByDisplayValue(text)).toBeTruthy();
  fireEvent.changeText(screen.getByLabelText('Due day of month (1–31)'),'15');
  fireEvent.press(screen.getAllByRole('button',{name:'Add bill'}).slice(-1)[0]);
  await waitFor(()=>expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({amount:expected,currency,currencyMinorUnit:getCurrencyMetadata(currency)!.minorUnit,amountUnit:'major',dueDay:15,ownerId:'account-a'})));
  expect(mockSave.mock.calls[0][0].amount).not.toBe(expected*100);
});

it.each([['JP','JPY','19.99'],['KW','KWD','1.0001'],['GB','GBP','19..99'],['GB','GBP','1e3'],['GB','GBP','-1'],['GB','GBP','0'],['GB','GBP','1,000.00'],['GB','GBP','999999999999999999']])('invalid %s/%s amount %s never requests permission or saves',async(country,currency,text)=>{
  mockCountry=country;mockCurrency=currency;const screen=await open();fireEvent.changeText(screen.getByLabelText(`Amount (${currency})`),text);
  expect(screen.getByDisplayValue(text)).toBeTruthy();expect(screen.getAllByRole('button',{name:'Add bill'}).slice(-1)[0]).toBeDisabled();
  fireEvent.press(screen.getAllByRole('button',{name:'Add bill'}).slice(-1)[0]);expect(mockSave).not.toHaveBeenCalled();expect(mockPermission).not.toHaveBeenCalled();
});

it('legacy bill amounts stay unverified and readonly without inheriting the current GBP denomination',async()=>{
  const legacy:Bill={id:'old-bill',ownerId:'account-a',name:'Old synthetic bill',amount:125,category:'housing',dueDay:15,repeatMonthly:true,createdAt:'2026-01-01T00:00:00Z'};
  mockBills=[legacy];const screen=render(<BillsScreen/>);await screen.findByText(/125 · Currency unverified/);expect(screen.queryByText(/£125/)).toBeNull();
  fireEvent.press(screen.getByLabelText('Edit Old synthetic bill'));expect(screen.getByLabelText('Amount (Currency unverified)').props.editable).toBe(false);
  fireEvent.changeText(screen.getByLabelText('Name'),'Renamed legacy bill');fireEvent.press(screen.getByRole('button',{name:'Save changes'}));
  await waitFor(()=>expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({amount:125,name:'Renamed legacy bill'})));
  expect(mockSave.mock.calls[0][0].currency).toBeUndefined();expect(mockSave.mock.calls[0][0].amountUnit).toBeUndefined();
});

it('editing an explicit KWD bill keeps its stored denomination under a GBP profile',async()=>{
  mockBills=[{id:'source-unit',ownerId:'account-a',name:'Source unit',amount:1.001,currency:'KWD',currencyMinorUnit:3,amountUnit:'major',category:'other',dueDay:15,repeatMonthly:true,createdAt:'2026-01-01T00:00:00Z'}];
  const screen=render(<BillsScreen/>);await screen.findByText('Source unit');fireEvent.press(screen.getByLabelText('Edit Source unit'));
  fireEvent.changeText(screen.getByLabelText('Amount (KWD)'),'2.005');fireEvent.press(screen.getByRole('button',{name:'Save changes'}));
  await waitFor(()=>expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({currency:'KWD',currencyMinorUnit:3,amount:2.005})));
});

it('an account change during permission confirmation cannot save or expose the previous draft',async()=>{
  let finish!:(value:boolean)=>void;mockPermission.mockImplementation(()=>new Promise<boolean>(resolve=>{finish=resolve;}));
  const screen=await open();fireEvent.changeText(screen.getByLabelText('Amount (GBP)'),'19.99');fireEvent.press(screen.getAllByRole('button',{name:'Add bill'}).slice(-1)[0]);
  await waitFor(()=>expect(mockPermission).toHaveBeenCalled());mockOwner='account-b';mockUserOwner='account-b';mockSession++;
  screen.rerender(<BillsScreen/>);await act(async()=>{finish(true);});expect(mockSave).not.toHaveBeenCalled();expect(screen.queryByDisplayValue('19.99')).toBeNull();
});
