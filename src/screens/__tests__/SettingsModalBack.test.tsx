/* eslint-disable @typescript-eslint/no-require-imports -- Rendered screen with isolated native/service fixtures. */
import React from 'react';
import {Alert,BackHandler,Modal,Linking} from 'react-native';
import {act,fireEvent,render,waitFor} from '@testing-library/react-native';
import SettingsScreen from '../SettingsScreen';

const mockFeedback=jest.fn(),mockDelete=jest.fn(),mockLogout=jest.fn(),mockGetUser=jest.fn();
let mockLanguage='en';
let mockRevision=0;
jest.mock('../../context/AuthContext',()=>({useAuth:()=>({user:{id:'modal-fixture',name:'Fixture',email:'fixture@example.test',country:'US',currency:'USD'},logout:mockLogout,updateProfile:jest.fn()})}));
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({language:mockLanguage,phrase:(text:string)=>text.startsWith('If you used Sign in with Apple')||text==='Open Apple guide'?jest.requireActual('../../i18n/phrases').phrase(mockLanguage,text):mockLanguage==='fr'&&text==='Close'?'Fermer':text})}));
jest.mock('../../hooks/useHaptics',()=>({useHaptics:()=>({light:jest.fn(),medium:jest.fn(),success:jest.fn(),error:jest.fn()})}));
jest.mock('../../hooks/useBiometric',()=>({useBiometric:()=>({isAvailable:false,isEnabled:false,toggleBiometric:jest.fn()})}));
jest.mock('../../hooks/useNotifications',()=>({useNotifications:()=>({isEnabled:false,toggleNotifications:jest.fn(),reminderHour:20,reminderMinute:0,setReminderTime:jest.fn()})}));
jest.mock('../../context/PrivacyContext',()=>({usePrivacy:()=>({isPrivate:false,togglePrivate:jest.fn()})}));
jest.mock('../../context/ThemeContext',()=>({useColors:()=>require('../../theme/tokens').color,useThemePreference:()=>({preference:'light',setPreference:jest.fn(),darkEnabled:false})}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:jest.fn()}),useFocusEffect:(effect:()=>void|(()=>void))=>require('react').useEffect(effect,[effect])}));
jest.mock('../../components/ScreenShell',()=>function MockShell({children}:{children:React.ReactNode}){return <>{children}</>;});
jest.mock('../../components/ui/AnimatedEntry',()=>function MockEntry({children}:{children:React.ReactNode}){return <>{children}</>;});
jest.mock('../../components/ui/Icon',()=>()=>null);
jest.mock('../../components/CountryPicker',()=>()=>null);
jest.mock('../../components/LanguageControl',()=>()=>null);
jest.mock('../../components/NotificationPreferences',()=>()=>null);
jest.mock('../../components/MeasurementConsent',()=>()=>null);
jest.mock('../../components/AiReportConsent',()=>()=>null);
jest.mock('../../components/UpiVpaEditor',()=>function MockUpi(){const {Text}=require('react-native');return <Text>UPI fixture view</Text>;});
jest.mock('../ExportScreen',()=>function MockExport(){const {Text}=require('react-native');return <Text>Export fixture view</Text>;});
jest.mock('../AboutScreen',()=>function MockAbout(){const {Text}=require('react-native');return <Text>About fixture view</Text>;});
jest.mock('../ManageCategoriesScreen',()=>function MockCategories(){const {Text}=require('react-native');return <Text>Categories fixture view</Text>;});
jest.mock('../HelpSupportScreen',()=>function MockHelp(){const {Text}=require('react-native');return <Text>Help fixture view</Text>;});
jest.mock('../PrivacyPolicyScreen',()=>function MockPrivacy(){const {Text}=require('react-native');return <Text>Privacy fixture view</Text>;});
jest.mock('../TermsScreen',()=>function MockTerms(){const {Text}=require('react-native');return <Text>Terms fixture view</Text>;});
jest.mock('@react-native-community/datetimepicker',()=>()=>null);
jest.mock('../../api/feedback',()=>({submitFeedback:(...args:unknown[])=>mockFeedback(...args)}));
jest.mock('../../api/account',()=>({deleteAccount:(...args:unknown[])=>mockDelete(...args)}));
jest.mock('../../lib/supabase',()=>({supabase:{auth:{getUser:()=>mockGetUser()}}}));
jest.mock('../../lib/socialAuth',()=>({signInWithGoogle:jest.fn()}));
jest.mock('../../lib/appleAuth',()=>({signInWithApple:jest.fn()}));
jest.mock('../../lib/requestSession',()=>({requestSessionRevision:()=>mockRevision}));
jest.mock('../../lib/analytics',()=>({track:jest.fn()}));

function deferred<T>(){let resolve!:(value:T)=>void,reject!:(error:Error)=>void;const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});return{promise,resolve,reject};}
type Screen=ReturnType<typeof render>;
function visibleModal(screen:Screen){const modal=screen.UNSAFE_getAllByType(Modal).find(item=>item.props.visible);if(!modal)throw new Error('Expected visible Settings modal');return modal;}
let alert:jest.SpyInstance,backSpy:jest.SpyInstance;
let mockBackListeners:{handler:()=>boolean|null|undefined;remove:jest.Mock}[]=[];
beforeEach(()=>{
  jest.clearAllMocks();mockLanguage='en';mockRevision=0;mockLogout.mockResolvedValue(undefined);
  mockBackListeners=[];
  backSpy=jest.spyOn(BackHandler,'addEventListener').mockImplementation((_event,handler)=>{const remove=jest.fn();mockBackListeners.push({handler:()=>handler({type:'hardwareBackPress',timeStamp:0}),remove});return{remove};});
  mockGetUser.mockResolvedValue({data:{user:{id:'modal-fixture',identities:[{provider:'email'}]}}});
  alert=jest.spyOn(Alert,'alert').mockImplementation(()=>{});
});
afterEach(()=>{alert.mockRestore();backSpy.mockRestore();});
async function openDelete(screen:Screen){
  fireEvent.press(screen.getByRole('button',{name:'Delete Account'}));
  const choices=alert.mock.calls[alert.mock.calls.length-1][2] as {text:string;onPress?:()=>void}[];
  act(()=>choices.find(choice=>choice.text==='Continue')!.onPress!());
  await waitFor(()=>expect(mockGetUser).toHaveBeenCalledTimes(1));
  await act(async()=>{});
  return visibleModal(screen);
}

it('feedback Android Back dismisses without submitting and the Close control is localized',()=>{
  mockLanguage='fr';const screen=render(<SettingsScreen/>);
  fireEvent.press(screen.getByText('Send Feedback'));
  expect(screen.getByRole('button',{name:'Fermer'})).toBeTruthy();
  fireEvent.changeText(screen.getByPlaceholderText('Write your feedback...'),'Unsubmitted fictional draft');
  fireEvent(visibleModal(screen),'requestClose');
  expect(screen.queryByPlaceholderText('Write your feedback...')).toBeNull();
  expect(mockFeedback).not.toHaveBeenCalled();expect(mockDelete).not.toHaveBeenCalled();expect(mockLogout).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('Send Feedback'));
  expect(screen.getByPlaceholderText('Write your feedback...').props.value).toBe('');
  fireEvent.press(screen.getByRole('button',{name:'Fermer'}));
  expect(screen.queryByPlaceholderText('Write your feedback...')).toBeNull();expect(mockFeedback).not.toHaveBeenCalled();
});

it('feedback pending submission blocks Back and Close and cannot submit twice',async()=>{
  const pending=deferred<void>();mockFeedback.mockReturnValue(pending.promise);const screen=render(<SettingsScreen/>);
  fireEvent.press(screen.getByText('Send Feedback'));
  for(let rating=1;rating<=5;rating++)expect(screen.getByRole('button',{name:`How's your experience? ${rating} / 5`})).toBeTruthy();
  fireEvent.press(screen.getByRole('button',{name:"How's your experience? 4 / 5"}));
  fireEvent.changeText(screen.getByPlaceholderText('Write your feedback...'),'  Fictional feedback  ');
  const submit=screen.getByText('Submit Feedback');fireEvent.press(submit);fireEvent.press(submit);
  expect(mockFeedback).toHaveBeenCalledTimes(1);expect(mockFeedback).toHaveBeenCalledWith({message:'Fictional feedback',rating:4});
  fireEvent(visibleModal(screen),'requestClose');fireEvent.press(screen.getByRole('button',{name:'Close'}));
  expect(screen.getByPlaceholderText('Write your feedback...')).toBeTruthy();expect(mockFeedback).toHaveBeenCalledTimes(1);expect(mockDelete).not.toHaveBeenCalled();
  await act(async()=>pending.resolve());
  await waitFor(()=>expect(screen.queryByPlaceholderText('Write your feedback...')).toBeNull());expect(mockLogout).not.toHaveBeenCalled();
});

it('failed feedback retains the draft and permits Back again without retrying the API',async()=>{
  const pending=deferred<void>();mockFeedback.mockReturnValue(pending.promise);const screen=render(<SettingsScreen/>);
  fireEvent.press(screen.getByText('Send Feedback'));fireEvent.changeText(screen.getByPlaceholderText('Write your feedback...'),'Retryable fictional draft');
  fireEvent.press(screen.getByText('Submit Feedback'));await act(async()=>pending.reject(new Error('fixture offline')));
  await waitFor(()=>expect(screen.getByText('Submit Feedback')).toBeTruthy());
  expect(screen.getByPlaceholderText('Write your feedback...').props.value).toBe('Retryable fictional draft');
  fireEvent(visibleModal(screen),'requestClose');expect(screen.queryByPlaceholderText('Write your feedback...')).toBeNull();expect(mockFeedback).toHaveBeenCalledTimes(1);
});

it('deletion Android Back dismisses without deletion or logout',async()=>{
  const screen=render(<SettingsScreen/>);await openDelete(screen);
  fireEvent.changeText(screen.getByPlaceholderText('Password'),'fictional-password');fireEvent(visibleModal(screen),'requestClose');
  expect(screen.queryByPlaceholderText('Password')).toBeNull();expect(mockDelete).not.toHaveBeenCalled();expect(mockFeedback).not.toHaveBeenCalled();expect(mockLogout).not.toHaveBeenCalled();
});

it('pending deletion blocks Back and Close and submits only once until server acknowledgement',async()=>{
  const pending=deferred<{localDataCleanupComplete:boolean}>();mockDelete.mockReturnValue(pending.promise);const screen=render(<SettingsScreen/>);await openDelete(screen);
  fireEvent.changeText(screen.getByPlaceholderText('Password'),'fictional-password');
  const submit=screen.getByText('Permanently Delete My Account');fireEvent.press(submit);fireEvent.press(submit);
  expect(mockDelete).toHaveBeenCalledTimes(1);expect(mockDelete).toHaveBeenCalledWith('fictional-password');
  fireEvent(visibleModal(screen),'requestClose');fireEvent.press(screen.getByRole('button',{name:'Close'}));
  expect(screen.getByPlaceholderText('Password')).toBeTruthy();expect(mockDelete).toHaveBeenCalledTimes(1);expect(mockLogout).not.toHaveBeenCalled();
  await act(async()=>pending.resolve({localDataCleanupComplete:true}));
  await waitFor(()=>expect(screen.queryByPlaceholderText('Password')).toBeNull());expect(mockLogout).toHaveBeenCalledTimes(1);expect(mockFeedback).not.toHaveBeenCalled();
});

it('unconfirmed deletion releases the busy guard and Back adds no extra deletion request',async()=>{
  const pending=deferred<never>();mockDelete.mockReturnValue(pending.promise);const screen=render(<SettingsScreen/>);await openDelete(screen);
  fireEvent.changeText(screen.getByPlaceholderText('Password'),'fictional-password');fireEvent.press(screen.getByText('Permanently Delete My Account'));
  await act(async()=>pending.reject(new Error('fixture unknown outcome')));
  await waitFor(()=>expect(screen.getByText('Permanently Delete My Account')).toBeTruthy());
  expect(screen.getByPlaceholderText('Password')).toBeTruthy();fireEvent(visibleModal(screen),'requestClose');
  expect(screen.queryByPlaceholderText('Password')).toBeNull();expect(mockDelete).toHaveBeenCalledTimes(1);expect(mockLogout).not.toHaveBeenCalled();
  expect(alert.mock.calls.some(call=>String(call[1]).includes('Your Ari account is already deleted.'))).toBe(false);
});

const appleNotice='If you used Sign in with Apple for Ari, remove Ari from Sign in with Apple in your Apple Account settings. Your Ari account is already deleted.';
it.each(['en','hi','es','fr','pt-BR','ar'])('confirmed password deletion shows the Apple guide in %s after logout',async language=>{
  mockLanguage=language;mockDelete.mockResolvedValue({localDataCleanupComplete:true});
  const open=jest.spyOn(Linking,'openURL').mockResolvedValue(true);
  try{
    const screen=render(<SettingsScreen/>);await openDelete(screen);
    fireEvent.changeText(screen.getByPlaceholderText('Password'),'fictional-password');fireEvent.press(screen.getByText('Permanently Delete My Account'));
    await waitFor(()=>expect(mockLogout).toHaveBeenCalledTimes(1));
    const success=alert.mock.calls.find(call=>call[0]==='Account Deleted')!;
    const translate=jest.requireActual('../../i18n/phrases').phrase;
    expect(success[1]).toContain(translate(language,appleNotice));
    if(language!=='en')expect(translate(language,appleNotice)).not.toBe(appleNotice);
    const guide=success[2]!.find((button:{text?:string})=>button.text===translate(language,'Open Apple guide'))!;
    expect(open).not.toHaveBeenCalled();guide.onPress!();
    await waitFor(()=>expect(open).toHaveBeenCalledWith('https://support.apple.com/102571'));
    expect(mockDelete).toHaveBeenCalledTimes(1);
  }finally{open.mockRestore();}
});

it.each(['google','apple'])('confirmed %s deletion also shows generic Apple advice',async provider=>{
  mockGetUser.mockResolvedValue({data:{user:{id:'modal-fixture',identities:[{provider}]}}});
  const signIn=provider==='google'?jest.requireMock('../../lib/socialAuth').signInWithGoogle:jest.requireMock('../../lib/appleAuth').signInWithApple;
  signIn.mockResolvedValue({ok:true,reauthToken:'fictional-proof'});mockDelete.mockResolvedValue({localDataCleanupComplete:true});
  const screen=render(<SettingsScreen/>);await openDelete(screen);
  fireEvent.press(screen.getByText(provider==='google'?'Confirm deletion with Google':'Confirm deletion with Apple'));
  await waitFor(()=>expect(mockLogout).toHaveBeenCalledTimes(1));expect(mockDelete).toHaveBeenCalledWith({reauthToken:'fictional-proof'});
  expect(alert.mock.calls.find(call=>call[0]==='Account Deleted')?.[1]).toContain(appleNotice);
});

it('confirmed deletion preserves the local cleanup warning and link failure never retries DELETE',async()=>{
  mockDelete.mockResolvedValue({localDataCleanupComplete:false});mockLogout.mockRejectedValueOnce(new Error('fixture storage cleanup'));
  const open=jest.spyOn(Linking,'openURL').mockRejectedValueOnce(new Error('fixture link unavailable'));
  try{
    const screen=render(<SettingsScreen/>);await openDelete(screen);fireEvent.changeText(screen.getByPlaceholderText('Password'),'fictional-password');fireEvent.press(screen.getByText('Permanently Delete My Account'));
    await waitFor(()=>expect(alert.mock.calls.some(call=>call[0]==='Account Deleted')).toBe(true));
    const success=alert.mock.calls.find(call=>call[0]==='Account Deleted')!;
    expect(success[1]).toContain('some local financial data could not be cleared');expect(success[1]).toContain('Data belonging to other accounts was preserved.');expect(success[1]).toContain(appleNotice);
    success[2]!.find((button:{text?:string})=>button.text==='Open Apple guide')!.onPress!();
    await waitFor(()=>expect(alert).toHaveBeenLastCalledWith('Open Apple guide','https://support.apple.com/102571'));
    expect(mockDelete).toHaveBeenCalledTimes(1);expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls.some(call=>call[0]==='Deletion not confirmed')).toBe(false);
  }finally{open.mockRestore();}
});

it('a changed owner while deletion is pending does not show success or log out the next session',async()=>{
  const pending=deferred<{localDataCleanupComplete:boolean}>();mockDelete.mockReturnValue(pending.promise);
  const screen=render(<SettingsScreen/>);await openDelete(screen);fireEvent.changeText(screen.getByPlaceholderText('Password'),'fictional-password');fireEvent.press(screen.getByText('Permanently Delete My Account'));
  mockRevision=1;await act(async()=>pending.resolve({localDataCleanupComplete:true}));
  expect(mockLogout).not.toHaveBeenCalled();expect(alert.mock.calls.some(call=>call[0]==='Account Deleted')).toBe(false);
});

it.each([
  ['Set UPI VPA','UPI fixture view'],['Manage Categories','Categories fixture view'],
  ['Export Data','Export fixture view'],['About','About fixture view'],
  ['Help & Support','Help fixture view'],['Privacy Policy','Privacy fixture view'],
  ['Terms of Service','Terms fixture view'],
])('%s consumes Back to main Settings and removes its listener', (label,marker)=>{
  const screen=render(<SettingsScreen/>);expect(mockBackListeners).toHaveLength(0);
  fireEvent.press(screen.getByText(label));expect(screen.getByText(marker)).toBeTruthy();
  expect(screen.queryByText('Settings')).toBeNull();expect(mockBackListeners).toHaveLength(1);
  let consumed:boolean|null|undefined;act(()=>{consumed=mockBackListeners[0].handler();});
  expect(consumed).toBe(true);expect(screen.getByText('Settings')).toBeTruthy();expect(screen.queryByText(marker)).toBeNull();
  expect(mockBackListeners[0].remove).toHaveBeenCalledTimes(1);
  fireEvent.press(screen.getByText(label));expect(screen.getByText(marker)).toBeTruthy();expect(mockBackListeners).toHaveLength(2);
  screen.unmount();expect(mockBackListeners[1].remove).toHaveBeenCalledTimes(1);
  expect(mockDelete).not.toHaveBeenCalled();expect(mockFeedback).not.toHaveBeenCalled();expect(mockLogout).not.toHaveBeenCalled();
});
