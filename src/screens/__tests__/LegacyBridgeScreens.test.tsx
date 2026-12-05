/* eslint-disable @typescript-eslint/no-require-imports -- Isolated native mock factories. */
import React from 'react';
import {act,fireEvent,render,waitFor} from '@testing-library/react-native';
import AddTransactionScreen from '../AddTransactionScreen';
import ShareCaptureScreen from '../ShareCaptureScreen';
import RegisterScreen from '../RegisterScreen';
import TomoScreen from '../TomoScreen';
import SavingsGoalsScreen from '../accountant/SavingsGoalsScreen';
const mockNavigation={replace:jest.fn(),goBack:jest.fn()};const mockAdd=jest.fn(),mockFetchCategories=jest.fn();const mockAsk=jest.fn(),mockRegister=jest.fn(),mockParse=jest.fn(),mockGoals=jest.fn();
jest.mock('../../api/client',()=>({ApiError:class ApiError extends Error{}}));
jest.mock('../../hooks/useVoiceInput',()=>({useVoiceInput:()=>({transcript:'',isAvailable:false,isListening:false})}));
jest.mock('../../components/CategoryPicker',()=>()=>null);
jest.mock('../../components/ConfidenceConfirmSheet',()=>()=>null);
jest.mock('@react-native-community/datetimepicker',()=>()=>null);
jest.mock('../../api/parse',()=>({parseExpenseAI:(...args:unknown[])=>mockParse(...args)}));
jest.mock('../../context/AuthContext',()=>({useAuth:()=>({register:mockRegister})}));
jest.mock('../../context/DataContext',()=>({useData:()=>({addTransaction:mockAdd,updateTransaction:jest.fn(),userCategories:[],fetchUserCategories:mockFetchCategories,chatHistory:[{role:'assistant',content:'Existing chat'}],tomoLoading:false,askTomo:mockAsk,clearChat:jest.fn()})}));
jest.mock('../../context/ThemeContext',()=>({useColors:()=>require('../../theme/tokens').color}));
jest.mock('../../context/PrivacyContext',()=>({usePrivacy:()=>({isPrivate:false})}));
jest.mock('../../hooks/useLocale',()=>({useLocale:()=>({locale:require('../../utils/locale').getLocale('US')})}));
jest.mock('../../hooks/useHaptics',()=>({useHaptics:()=>({light:jest.fn(),success:jest.fn(),error:jest.fn()})}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>mockNavigation,useRoute:()=>({params:{}}),useFocusEffect:(callback:()=>void)=>require('react').useEffect(callback,[callback])}));
jest.mock('react-native-safe-area-context',()=>({SafeAreaView:require('react-native').View,useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})}));
jest.mock('../../components/ScreenShell',()=>({children}:{children:React.ReactNode})=>require('react').createElement(require('react-native').View,null,children));
jest.mock('../../components/ui/AnimatedEntry',()=>({children}:{children:React.ReactNode})=>require('react').createElement(require('react-native').View,null,children));
jest.mock('../../components/ui/LoadingSpinner',()=>()=>null);
jest.mock('../../components/ChatBubble',()=>()=>null);
jest.mock('../../components/ui/Icon',()=>()=>null);
jest.mock('../../components/DeleteConfirmSheet',()=>()=>null);
jest.mock('../../api/savingsGoals',()=>({getSavingsGoals:()=>mockGoals(),contributeToGoal:jest.fn()}));
beforeEach(()=>{jest.clearAllMocks();jest.useFakeTimers();mockAdd.mockResolvedValue({ok:true});mockGoals.mockResolvedValue([{id:'goal',name:'Existing goal',currentAmount:20,targetAmount:100,percentage:20,remainingAmount:80,monthlyRequired:0,isCompleted:false,color:'#000000'}]);});
afterEach(()=>{jest.runOnlyPendingTimers();jest.useRealTimers();});
it('retains all shared text and sends no parser request before manual entry',()=>{
 const text='Original shared text '.repeat(12);const screen=render(<ShareCaptureScreen {...({navigation:mockNavigation,route:{params:{text}}} as unknown as React.ComponentProps<typeof ShareCaptureScreen>)}/>);
 expect(mockParse).not.toHaveBeenCalled();expect(screen.getByText(text)).toBeTruthy();fireEvent.press(screen.getByText('Add manually'));
 expect(mockNavigation.replace).toHaveBeenCalledWith('AddTransaction',{type:'expense',prefill:{description:text}});
});
it('keeps an unsent Tomo draft and never starts optimistic chat/provider work',()=>{
 const screen=render(<TomoScreen/>);const input=screen.getByPlaceholderText('Ask Tomo anything...');fireEvent.changeText(input,'Keep my draft');fireEvent.press(screen.getByLabelText('Send message'));
 expect(screen.getByDisplayValue('Keep my draft')).toBeTruthy();expect(mockAsk).not.toHaveBeenCalled();
});
it('obsolete registration collects no password and cannot call email signup',()=>{
 const screen=render(<RegisterScreen {...({navigation:mockNavigation,route:{params:{}}} as unknown as React.ComponentProps<typeof RegisterScreen>)}/>);
 expect(screen.queryByPlaceholderText(/password/i)).toBeNull();expect(mockRegister).not.toHaveBeenCalled();fireEvent.press(screen.getByText('Back to existing account sign-in'));expect(mockNavigation.goBack).toHaveBeenCalled();
});
it('unknown historical goal currency stays masked and cannot expose an amount-only contribution',async()=>{
 const screen=render(<SavingsGoalsScreen/>);await waitFor(()=>expect(screen.getByText('Existing goal')).toBeTruthy());
 expect(screen.getByText('Currency not confirmed · update needed')).toBeTruthy();expect(screen.queryByText(/^\$20(?:\.00)?$/)).toBeNull();expect(screen.getByLabelText('Add savings requires newer Ari')).toBeDisabled();expect(screen.getByLabelText('Edit goal')).toBeDisabled();
});
it('confirmed matching goal currency keeps its recorded amount and target editing',async()=>{
 mockGoals.mockResolvedValue([{id:'known',name:'Confirmed goal',currency:'USD',currentAmount:20.5,targetAmount:100,percentage:20,remainingAmount:80,monthlyRequired:0,isCompleted:false,color:'#000000'}]);
 const screen=render(<SavingsGoalsScreen/>);await waitFor(()=>expect(screen.getByText('Confirmed goal')).toBeTruthy());expect(screen.getAllByText('$20.50').length).toBeGreaterThan(0);
 fireEvent.press(screen.getByLabelText('Edit goal'));expect(screen.getByDisplayValue('Confirmed goal')).toBeTruthy();
});

it('manual entry keeps typed text and saves locally after the old AI debounce interval with zero parser calls',async()=>{
 const screen=render(<AddTransactionScreen {...({navigation:mockNavigation,route:{params:{prefill:{amount:12.5}}}} as unknown as React.ComponentProps<typeof AddTransactionScreen>)}/>);
 fireEvent.press(screen.getByLabelText('Add a note'));fireEvent.changeText(screen.getByPlaceholderText('e.g. groceries, auto, electricity'),'Unmatched private draft alpha');
 await act(async()=>{jest.advanceTimersByTime(1000);});expect(mockParse).not.toHaveBeenCalled();expect(screen.getByDisplayValue('Unmatched private draft alpha')).toBeTruthy();
 fireEvent.press(screen.getByText('Done'));fireEvent.press(screen.getByLabelText('Save entry'));await waitFor(()=>expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({amount:12.5,description:'Unmatched private draft alpha'})));
});
