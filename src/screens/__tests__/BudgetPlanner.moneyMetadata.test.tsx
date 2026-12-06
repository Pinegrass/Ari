import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import BudgetPlannerScreen from '../accountant/BudgetPlannerScreen';

let mockCurrency='AUD';
let mockOverall:Record<string,unknown>={};
const mockSaveOverall=jest.fn();
const mockGetBudgets=jest.fn(async()=>[]);
const mockGetOverall=jest.fn(async()=>mockOverall);
jest.mock('../../api/budgets',()=>({getBudgets:()=>mockGetBudgets(),getOverallBudget:()=>mockGetOverall()}));
jest.mock('../../context/DataContext',()=>({useData:()=>({saveBudget:jest.fn(),deleteBudget:jest.fn(),saveOverallBudget:mockSaveOverall})}));
jest.mock('../../hooks/useLocale',()=>({useLocale:()=>({locale:{currency:mockCurrency,localeTag:'en-AU',timezone:'UTC'}})}));
jest.mock('../../context/PrivacyContext',()=>({usePrivacy:()=>({formatAmount:(value:number)=>`${mockCurrency} ${value}`})}));
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({phrase:(text:string)=>text})}));
jest.mock('../../hooks/useHaptics',()=>({useHaptics:()=>({light:jest.fn(),medium:jest.fn(),success:jest.fn(),error:jest.fn()})}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({goBack:jest.fn()}),useFocusEffect:(callback:()=>void)=>{const ReactActual=jest.requireActual<typeof React>('react');ReactActual.useEffect(callback,[callback]);}}));
jest.mock('../../components/ScreenShell',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../components/ui/AnimatedEntry',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../components/ui/Icon',()=>({__esModule:true,default:()=>null,CATEGORY_ICONS:{}}));
jest.mock('../../components/CategoryPicker',()=>()=>null);
jest.mock('../../components/DeleteConfirmSheet',()=>()=>null);
jest.mock('../../utils/dateHelpers',()=>({...jest.requireActual('../../utils/dateHelpers'),getCurrentMonth:()=> '2026-12'}));

const cases:[string,number,number][]=[['AUD',2,12.34],['JPY',0,123],['KWD',3,1.001]];
function unset(currency:string,minorUnit:number,spent:number){
  return {id:null,userId:'synthetic-owned-account',month:'2026-12',limit:null,spent,remaining:null,percentage:null,createdAt:null,updatedAt:null,currency,currencyMinorUnit:minorUnit};
}
beforeEach(()=>{jest.clearAllMocks();});

it.each(cases)('loads unset %s budgets with exact spending and supports setting a limit',async(currency,exponent,spent)=>{
  mockCurrency=currency;mockOverall=unset(currency,exponent,spent);
  const screen=render(<BudgetPlannerScreen/>);
  await screen.findByRole('button',{name:'Set an overall monthly budget'});
  expect(screen.queryByText('Could not load budgets.')).toBeNull();
  expect(mockGetBudgets).toHaveBeenCalledTimes(1);
  expect(mockGetOverall).toHaveBeenCalledTimes(1);
  fireEvent.press(screen.getByRole('button',{name:'Set an overall monthly budget'}));
  await screen.findByLabelText('Overall monthly budget amount');
  expect(mockSaveOverall).not.toHaveBeenCalled();
});

it.each(cases)('clears an existing %s budget without a false load/save failure',async(currency,exponent,spent)=>{
  mockCurrency=currency;
  mockOverall={...unset(currency,exponent,spent),id:'synthetic-budget',limit:1000,remaining:1000-spent,percentage:0};
  mockSaveOverall.mockResolvedValue(unset(currency,exponent,spent));
  const screen=render(<BudgetPlannerScreen/>);
  fireEvent.press(await screen.findByRole('button',{name:'Edit overall monthly budget'}));
  fireEvent.press(await screen.findByText('Clear overall budget'));
  await screen.findByRole('button',{name:'Set an overall monthly budget'});
  expect(mockSaveOverall).toHaveBeenCalledWith({month:'2026-12',limit:null});
  expect(screen.queryByText('Failed to clear overall budget')).toBeNull();
});

it.each(['missing','wrong-currency','wrong-exponent','excess-precision'])('retains strict rejection for %s metadata/values',async(fault)=>{
  mockCurrency='AUD';mockOverall=unset('AUD',2,12.34);
  if(fault==='missing'){delete mockOverall.currency;delete mockOverall.currencyMinorUnit;}
  if(fault==='wrong-currency')mockOverall.currency='USD';
  if(fault==='wrong-exponent')mockOverall.currencyMinorUnit=3;
  if(fault==='excess-precision')mockOverall.spent=12.341;
  const screen=render(<BudgetPlannerScreen/>);
  await screen.findByText('Could not load budgets.');
  expect(screen.queryByRole('button',{name:'Set an overall monthly budget'})).toBeNull();
});

it('recovers the actual missing-metadata response on Retry once the API supplies its AUD contract',async()=>{
  mockCurrency='AUD';mockOverall=unset('AUD',2,12.34);delete mockOverall.currency;delete mockOverall.currencyMinorUnit;
  const screen=render(<BudgetPlannerScreen/>);
  await screen.findByText('Could not load budgets.');
  mockOverall=unset('AUD',2,12.34);
  fireEvent.press(screen.getByRole('button',{name:'Retry'}));
  await waitFor(()=>expect(screen.getByRole('button',{name:'Set an overall monthly budget'})).toBeTruthy());
  expect(mockGetOverall).toHaveBeenCalledTimes(2);
});
