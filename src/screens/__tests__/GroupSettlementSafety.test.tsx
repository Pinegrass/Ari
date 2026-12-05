/* eslint-disable @typescript-eslint/no-require-imports -- Jest fixtures. */
import React from 'react';
import { Alert, Linking } from 'react-native';
import { fireEvent, render, waitFor, act, configure } from '@testing-library/react-native';
import GroupDetailScreen from '../GroupDetailScreen';
import AddSharedExpenseScreen from '../AddSharedExpenseScreen';
import {getGroupDetail, listSharedExpenses, getBalances, settleSplit, confirmUpiSettlement, logSharedExpense, confirmGroupCurrency} from '../../api/groups';
import {formatGroupAmount} from '../../utils/groupCurrency';
const mockBack=jest.fn(), mockSuccess=jest.fn();
let mockUid='me';
jest.setTimeout(30000);
configure({asyncUtilTimeout:10000});
jest.mock('../../api/groups',()=>({getGroupDetail:jest.fn(),listSharedExpenses:jest.fn(),getBalances:jest.fn(),settleSplit:jest.fn(),confirmUpiSettlement:jest.fn(),logSharedExpense:jest.fn(),createInvite:jest.fn(),confirmGroupCurrency:jest.fn()}));
jest.mock('../../context/AuthContext',()=>({useAuth:()=>({user:{id:mockUid,country:'US',currency:'USD'}})}));
jest.mock('../../context/PrivacyContext',()=>({usePrivacy:()=>({formatAmount:(n:number)=>String(n)})}));
jest.mock('../../hooks/useLocale',()=>({useLocale:()=>({formatDate:()=> '19 Sep',locale:{currency:'INR',symbol:'₹'}})}));
jest.mock('../../hooks/useHaptics',()=>({useHaptics:()=>({light:jest.fn(),error:jest.fn(),success:mockSuccess})}));
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({language:'en',phrase:(value:string)=>value})}));
jest.mock('../../components/ui/Icon',()=>()=>null);
jest.mock('../../components/ScreenShell',()=>{const {View}=require('react-native');return function MockShell({children}:{children:React.ReactNode}) { return <View>{children}</View>; };});
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({goBack:mockBack,navigate:jest.fn()}),useRoute:()=>({params:{groupId:'g'}}),useFocusEffect:(effect:()=>void)=>require('react').useEffect(effect,[effect])}));
jest.mock('expo-crypto',()=>({randomUUID:()=> 'fixed-draft-uuid'}));
beforeEach(()=>{
 jest.clearAllMocks();mockUid='me';
 (getGroupDetail as jest.Mock).mockResolvedValue({id:'g',name:'Trip',currency:'INR',createdBy:'me',members:[{id:'me',name:'Me'},{id:'friend',name:'Friend'}]});
 (listSharedExpenses as jest.Mock).mockResolvedValue({expenses:[{id:'e',currency:'INR',paidBy:'friend',date:'2026-09-19',amount:10,description:'Dinner',splits:[{id:'s',owedBy:'me',amount:10,settledAt:null}]}]});
 (getBalances as jest.Mock).mockResolvedValue({currency:'INR',nets:[],pairs:[]});
});
it('does not offer or record cash after an ambiguous UPI request failure',async()=>{
 const alert=jest.spyOn(Alert,'alert').mockImplementation(()=>{});
 (settleSplit as jest.Mock).mockRejectedValue(new Error('private database detail'));
 const view=render(<GroupDetailScreen/>);
 await waitFor(()=>expect(view.getByText('Settle via UPI')).toBeTruthy());
 fireEvent.press(view.getByText('Settle via UPI'));
 await waitFor(()=>expect(alert).toHaveBeenCalled());
 expect(alert.mock.calls[0][0]).toBe('Could not record settlement');
 expect(JSON.stringify(alert.mock.calls)).not.toContain('private database detail');
 expect((alert.mock.calls[0][2]??[]).map(b=>b.text)).toEqual(['Retry','Cancel']);
 expect(settleSplit).toHaveBeenCalledTimes(1);expect(mockSuccess).not.toHaveBeenCalled();
 alert.mockRestore();
});
it('opens a UPI intent without claiming payment until user and server confirm',async()=>{
 const alert=jest.spyOn(Alert,'alert').mockImplementation(()=>{});
 jest.spyOn(Linking,'canOpenURL').mockResolvedValue(true);jest.spyOn(Linking,'openURL').mockResolvedValue(undefined);
 (settleSplit as jest.Mock).mockResolvedValue({upiLink:'upi://pay?pa=friend@upi',settled:false});
 (confirmUpiSettlement as jest.Mock).mockResolvedValue({settled:false});
 const view=render(<GroupDetailScreen/>);
 await waitFor(()=>expect(view.getByText('Settle via UPI')).toBeTruthy());fireEvent.press(view.getByText('Settle via UPI'));
 await waitFor(()=>expect(alert).toHaveBeenCalledWith('Record your payment?',expect.any(String),expect.any(Array)));
 expect(confirmUpiSettlement).not.toHaveBeenCalled();expect(mockSuccess).not.toHaveBeenCalled();
 await act(async()=>{alert.mock.calls[0][2]?.[1].onPress?.();});
 await waitFor(()=>expect(confirmUpiSettlement).toHaveBeenCalledWith('g','s','INR'));
 expect(mockSuccess).not.toHaveBeenCalled();alert.mockRestore();
});
it('requires explicit cash confirmation and discards it after account switch',async()=>{
 const alert=jest.spyOn(Alert,'alert').mockImplementation(()=>{});
 const view=render(<GroupDetailScreen/>);await waitFor(()=>expect(view.getByText('Record cash')).toBeTruthy());
 fireEvent.press(view.getByText('Record cash'));expect(settleSplit).not.toHaveBeenCalled();
 const confirm=alert.mock.calls[0][2]?.[1].onPress;
 mockUid='other';view.rerender(<GroupDetailScreen/>);
 await act(async()=>{confirm?.();});
 expect(settleSplit).not.toHaveBeenCalled();alert.mockRestore();
});
it('keeps uncertain expense draft and retries exactly the same id and payload',async()=>{
 (logSharedExpense as jest.Mock).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({id:'fixed-draft-uuid',currency:'INR'});
 const view=render(<AddSharedExpenseScreen/>);
 await waitFor(()=>expect(view.getByLabelText('Amount')).toBeTruthy());
 fireEvent.changeText(view.getByLabelText('Amount'),'10.25');fireEvent.changeText(view.getByLabelText('Description'),'Dinner');
 fireEvent.press(view.getByText('Save'));
 await waitFor(()=>expect(view.getByText(/Save is unconfirmed/)).toBeTruthy());
 expect(view.getByDisplayValue('Dinner')).toBeTruthy();expect(mockBack).not.toHaveBeenCalled();
 fireEvent.press(view.getByText('Retry'));
 await waitFor(()=>expect(mockBack).toHaveBeenCalledTimes(1));
 expect((logSharedExpense as jest.Mock).mock.calls[0]).toEqual((logSharedExpense as jest.Mock).mock.calls[1]);
 expect((logSharedExpense as jest.Mock).mock.calls[0][1].currency).toBe('INR');
});
it('requires owner confirmation of unknown recorded units without converting amounts',async()=>{
 const alert=jest.spyOn(Alert,'alert').mockImplementation(()=>{});
 (getGroupDetail as jest.Mock).mockResolvedValue({id:'g',name:'Old group',currency:null,createdBy:'me',members:[{id:'me',name:'Me'}]});
 (listSharedExpenses as jest.Mock).mockResolvedValue({expenses:[]});(getBalances as jest.Mock).mockResolvedValue({currency:null,nets:[],pairs:[]});
 (confirmGroupCurrency as jest.Mock).mockResolvedValue({currency:'USD',amountsConverted:false});
 const view=render(<GroupDetailScreen/>);
 await waitFor(()=>expect(view.getByText('Confirm recorded currency')).toBeTruthy());
 fireEvent.press(view.getByRole('button',{name:'Choose recorded currency'}));
 fireEvent.changeText(view.getByLabelText('Search currencies'),'USD');
 fireEvent.press(view.getByRole('radio',{name:/USD/}));
 expect(confirmGroupCurrency).not.toHaveBeenCalled();
 expect(alert.mock.calls[0][1]).toContain('does not convert');
 await act(async()=>{await alert.mock.calls[0][2]?.[1].onPress?.();});
 expect(confirmGroupCurrency).toHaveBeenCalledWith('g','USD');alert.mockRestore();
});

it.each([['JPY','1',[1,0]],['KWD','1.001',[0.501,0.5]]])('conserves %s splits and replays captured payload after a lost reply',(currency,input,expected)=>{
 (getGroupDetail as jest.Mock).mockResolvedValue({id:'g',name:'Trip',currency,createdBy:'me',members:[{id:'me',name:'Me'},{id:'friend',name:'Friend'}]});
 (logSharedExpense as jest.Mock).mockRejectedValueOnce(new Error('lost reply')).mockResolvedValueOnce({id:'fixed-draft-uuid',currency});
 return (async()=>{
  const view=render(<AddSharedExpenseScreen/>);await waitFor(()=>expect(view.getByLabelText('Amount')).toBeTruthy());
  fireEvent.changeText(view.getByLabelText('Amount'),String(input));fireEvent.changeText(view.getByLabelText('Description'),'Captured fixture');
  fireEvent.press(view.getByText('Save'));await waitFor(()=>expect(view.getByText(/Save is unconfirmed/)).toBeTruthy());
  const first=(logSharedExpense as jest.Mock).mock.calls[0][1];
  expect(first.currency).toBe(currency);expect(first.splits.map((split:{amount:number})=>split.amount)).toEqual(expected);
  expect(first.amount).toBe(Number(input));expect(mockBack).not.toHaveBeenCalled();
  fireEvent.press(view.getByText('Retry'));await waitFor(()=>expect(mockBack).toHaveBeenCalledTimes(1));
  expect((logSharedExpense as jest.Mock).mock.calls[1][1]).toEqual(first);
 })();
});

it('renders KWD balances for a USD viewer and never offers UPI',async()=>{
 (getGroupDetail as jest.Mock).mockResolvedValue({id:'g',name:'Dinar trip',currency:'KWD',createdBy:'friend',members:[{id:'me',name:'Me'},{id:'friend',name:'Friend'}]});
 (getBalances as jest.Mock).mockResolvedValue({currency:'KWD',nets:[{user:{id:'me'},net:-1.001}],pairs:[]});
 (listSharedExpenses as jest.Mock).mockResolvedValue({expenses:[{id:'e',currency:'KWD',paidBy:'friend',date:'2026-09-19',amount:1.001,description:'Dinar dinner',splits:[{id:'s',owedBy:'me',amount:1.001,settledAt:null}]}]});
 const view=render(<GroupDetailScreen/>);await waitFor(()=>expect(view.getByText('Dinar dinner')).toBeTruthy());
 expect(view.queryByText('Settle via UPI')).toBeNull();expect(view.getByText(/^-KWD.*1\.001$/)).toBeTruthy();
 expect(view.queryByText(/USD/)).toBeNull();
});

it.each(['ZZZ','KWD'])('does not render unknown currency or mismatched balance units (%s)',async currency=>{
 (getGroupDetail as jest.Mock).mockResolvedValue({id:'g',name:'Hidden fixture',currency,createdBy:'me',members:[]});
 const view=render(<GroupDetailScreen/>);await waitFor(()=>expect(view.getByText('Update Ari to view this group’s currency safely.')).toBeTruthy());
 expect(view.queryByText('Your net balance')).toBeNull();expect(view.queryByText('Hidden fixture')).toBeNull();expect(settleSplit).not.toHaveBeenCalled();
});

it.each([['JPY','1.1'],['KWD','1.0001']])('rejects excess %s precision before saving',async(currency,input)=>{
 (getGroupDetail as jest.Mock).mockResolvedValue({id:'g',name:'Trip',currency,createdBy:'me',members:[{id:'me',name:'Me'}]});
 const view=render(<AddSharedExpenseScreen/>);await waitFor(()=>expect(view.getByLabelText('Amount')).toBeTruthy());
 fireEvent.changeText(view.getByLabelText('Amount'),input);fireEvent.changeText(view.getByLabelText('Description'),'Fixture');fireEvent.press(view.getByText('Save'));
  await waitFor(()=>expect(view.getByText(/Enter a valid amount/)).toBeTruthy());expect(logSharedExpense).not.toHaveBeenCalled();
});
it('does not show an account currency for historical amounts and preserves privacy',()=>{
 expect(formatGroupAmount(10,null,'en')).toContain('Recorded currency unknown');
 expect(formatGroupAmount(10,'USD','en')).toContain('USD');
 expect(formatGroupAmount(10,'INR','hi')).toContain('INR');
 expect(formatGroupAmount(10,'USD','hi',true)).toBe('••••');
});

it('does not label fractional historical amounts as a zero-decimal currency',async()=>{
 const alert=jest.spyOn(Alert,'alert').mockImplementation(()=>{});
 (getGroupDetail as jest.Mock).mockResolvedValue({id:'g',name:'Old group',currency:null,createdBy:'me',members:[{id:'me',name:'Me'}]});
 (listSharedExpenses as jest.Mock).mockResolvedValue({expenses:[{id:'e',currency:null,paidBy:'me',date:'2026-09-19',amount:1.23,description:'Historical fixture',splits:[{id:'s',owedBy:'me',amount:1.23,settledAt:null}]}]});
 (getBalances as jest.Mock).mockResolvedValue({currency:null,nets:[],pairs:[]});
 const view=render(<GroupDetailScreen/>);await waitFor(()=>expect(view.getByRole('button',{name:'Choose recorded currency'})).toBeTruthy());
 fireEvent.press(view.getByRole('button',{name:'Choose recorded currency'}));fireEvent.changeText(view.getByLabelText('Search currencies'),'JPY');
 fireEvent.press(view.getByRole('radio',{name:/JPY/}));
 expect(confirmGroupCurrency).not.toHaveBeenCalled();expect(alert).toHaveBeenCalledWith('Could not confirm currency',expect.stringContaining('no amounts were converted'));
 expect(view.getByText('Recorded currency unknown')).toBeTruthy();alert.mockRestore();
});
