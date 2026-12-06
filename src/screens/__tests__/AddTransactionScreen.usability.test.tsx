/* eslint-disable @typescript-eslint/no-require-imports -- Jest mock factories. */
import React from 'react';
import {render,fireEvent,waitFor,act} from '@testing-library/react-native';
import AddTransactionScreen from '../AddTransactionScreen';
import { parseExpenseAI } from '../../api/parse';
import AsyncStorage from '@react-native-async-storage/async-storage';
const mockAdd=jest.fn(),mockUpdate=jest.fn(),mockDelete=jest.fn(),mockBack=jest.fn();
const mockFetch=jest.fn();
jest.mock('react-native-safe-area-context',()=>({SafeAreaView:require('react-native').View,useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})}));
jest.mock('../../context/DataContext',()=>({useData:()=>({addTransaction:mockAdd,updateTransaction:mockUpdate,deleteTransaction:mockDelete,userCategories:[],fetchUserCategories:mockFetch})}));
jest.mock('../../hooks/useLocale',()=>({useLocale:()=>({locale:require('../../utils/locale').getLocale('IN')})}));
jest.mock('../../hooks/useVoiceInput',()=>({useVoiceInput:()=>({transcript:'',isAvailable:false})}));
jest.mock('../../hooks/useHaptics',()=>({useHaptics:()=>({light:jest.fn(),success:jest.fn(),error:jest.fn()})}));
jest.mock('../../components/CategoryPicker',()=>()=>null);
jest.mock('../../components/ConfidenceConfirmSheet',()=>()=>null);
jest.mock('../../components/ui/Icon',()=>()=>null);
jest.mock('../../api/parse',()=>({parseExpenseAI:jest.fn()}));
jest.mock('@react-native-community/datetimepicker',()=>()=>null);
const edit={id:'qa',type:'expense',amount:125.5,category:'food',description:'QA',note:'',date:'2026-09-12'};

it('discards legacy unowned demo amounts instead of relabeling them in the account currency',async()=>{
 jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce('9876543');
 const view=screen();
 fireEvent.press(view.getByRole('button',{name:'9'}));
 fireEvent.press(view.getByLabelText('Save entry'));
 await waitFor(()=>expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({amount:9})));
 expect(AsyncStorage.removeItem).toHaveBeenCalledWith('ari_onboarding_demo_amount');
});
function screen(editing=false){return render(<AddTransactionScreen {...({navigation:{goBack:mockBack},route:{params:editing?{editTransaction:edit}:undefined}} as unknown as React.ComponentProps<typeof AddTransactionScreen>)}/>);}
beforeEach(()=>{jest.clearAllMocks();mockAdd.mockResolvedValue({ok:true});mockUpdate.mockResolvedValue({ok:true});mockDelete.mockResolvedValue(undefined);});
it('enters and saves paise from the INR keypad, preserving trailing zero display',async()=>{
 const view=screen();
 for(const key of ['1','2','5','.','5','0'])fireEvent.press(view.getByRole('button',{name:key}));
 expect(view.getByText(/125.50/)).toBeTruthy();
 fireEvent.press(view.getByLabelText('Save entry'));
 await waitFor(()=>expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({amount:125.5})));
});
it('requires delete confirmation from Edit and returns after successful deletion',async()=>{
 const view=screen(true);
 fireEvent.press(view.getByLabelText('Delete entry'));
 expect(mockDelete).not.toHaveBeenCalled();
 fireEvent.press(view.getByLabelText('Confirm deletion'));
 await waitFor(()=>expect(mockDelete).toHaveBeenCalledWith('qa'));
 expect(mockBack).toHaveBeenCalled();
});
it('keeps the edit screen and shows an error when deletion fails',async()=>{
 mockDelete.mockRejectedValue(new Error('offline'));
 const view=screen(true);
 fireEvent.press(view.getByLabelText('Delete entry'));
 fireEvent.press(view.getByLabelText('Confirm deletion'));
 await waitFor(()=>expect(view.getByText('Could not delete transaction.')).toBeTruthy());
 expect(mockBack).not.toHaveBeenCalled();
});

it('does not navigate when an in-flight save resolves after unmount',async()=>{
 let resolveSave!: (value: {ok: boolean}) => void;
 mockAdd.mockImplementation(()=>new Promise(resolve=>{resolveSave=resolve;}));
 const view=screen();
 fireEvent.press(view.getByRole('button',{name:'1'}));
 fireEvent.press(view.getByLabelText('Save entry'));
 await waitFor(()=>expect(mockAdd).toHaveBeenCalled());
 view.unmount();
 jest.useFakeTimers();
 await act(async()=>{resolveSave({ok:true});await Promise.resolve();});
 act(()=>{jest.advanceTimersByTime(1000);});
 expect(mockBack).not.toHaveBeenCalled();
 jest.useRealTimers();
});

it('keeps description edits local and calls AI only from the explicit action', async () => {
 const view=screen();
 fireEvent.press(view.getByRole('button',{name:'Add a note'}));
 const description=view.getByPlaceholderText('e.g. groceries, auto, electricity');
 fireEvent.changeText(description,'Unrecognized example 12.34');
 await act(async()=>{await Promise.resolve();});
 expect(parseExpenseAI).not.toHaveBeenCalled();
 (parseExpenseAI as jest.Mock).mockResolvedValue({amount:12.34,type:'expense',category:'other',confidence:0.9});
 fireEvent.press(view.getByRole('button',{name:'Suggest with AI'}));
 await waitFor(()=>expect(parseExpenseAI).toHaveBeenCalledWith('Unrecognized example 12.34','en',expect.any(Function),expect.objectContaining({signal:expect.any(Object),presentPermission:expect.any(Function)})));
});

it('keeps a manually entered amount when an earlier AI suggestion arrives', async () => {
 let finish!: (value:unknown)=>void;
 (parseExpenseAI as jest.Mock).mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 const view=screen();
 fireEvent.press(view.getByRole('button',{name:'Add a note'}));
 fireEvent.changeText(view.getByPlaceholderText('e.g. groceries, auto, electricity'),'Unrecognized example 12.34');
 fireEvent.press(view.getByRole('button',{name:'Suggest with AI'}));
 fireEvent.press(view.getByText('Done'));
 fireEvent.press(view.getByRole('button',{name:'9'}));
 await act(async()=>{finish({amount:12.34,type:'income',category:'salary',merchant:'Old suggestion',confidence:0.9});await Promise.resolve();});
 fireEvent.press(view.getByLabelText('Save entry'));
 await waitFor(()=>expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({amount:9,type:'expense',category:'food',merchant:null,parseSource:undefined})));
});

it('does not let an old finally clear a newer request busy state even when a transport ignores abort', async () => {
 let first!: (value:unknown)=>void, second!: (value:unknown)=>void;
 (parseExpenseAI as jest.Mock).mockImplementationOnce(()=>new Promise(resolve=>{first=resolve;})).mockImplementationOnce(()=>new Promise(resolve=>{second=resolve;}));
 const view=screen();
 fireEvent.press(view.getByRole('button',{name:'Add a note'}));
 fireEvent.changeText(view.getByPlaceholderText('e.g. groceries, auto, electricity'),'Unrecognized example 42');
 fireEvent.press(view.getByRole('button',{name:'Suggest with AI'}));
 fireEvent.press(view.getByText('Done'));
 fireEvent.press(view.getByRole('button',{name:'Add a note'}));
 fireEvent.press(view.getByRole('button',{name:'Suggest with AI'}));
 await act(async()=>{first({amount:42,type:'income',category:'salary',confidence:0.4});});
 expect(view.getByText('Asking AI…')).toBeTruthy();
 expect(view.getByRole('button',{name:'Suggest with AI'}).props.accessibilityState.disabled).toBe(true);
 await act(async()=>{second({amount:42,type:'expense',category:'other',confidence:0.9});});
 expect(view.queryByText('Asking AI…')).toBeNull();
 expect(view.getByText(/AI suggested these details/)).toBeTruthy();
});
