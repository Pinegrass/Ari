import { observeRequestAccount, resetRequestSession } from '../../lib/requestSession';
import React from 'react';
import {Text} from 'react-native';
import {act,render,waitFor} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthProvider,useAuth} from '../AuthContext';
import {secureStorage} from '../../lib/secureStorage';
import * as authApi from '../../api/auth';
import {identifyRestoredUser} from '../../lib/analytics';
import {ApiError} from '../../api/client';
import {setBillAccount,observeInitialBillSession} from '../../lib/bills';
import {cancelTomoCheckins,refreshTomoCheckins} from '../../hooks/useNotifications';
import {isSupabaseConfigured,supabase,retireSupabaseClient} from '../../lib/supabase';
import {beginAuthAttempt,persistAuthToken,commitAuthAttempt,LOGOUT_FENCE_KEY,LOGOUT_ACK_KEY} from '../../lib/authLifecycle';
import {signOutGoogle} from '../../lib/socialAuth';
import {clearAriWidget} from '../../widgets/updateWidget';
import * as lifecycle from '../../lib/authLifecycle';
jest.mock('../../lib/bills',()=>({setBillAccount:jest.fn().mockResolvedValue(undefined),observeInitialBillSession:jest.fn().mockResolvedValue(undefined),isBillAccount:jest.fn().mockReturnValue(false)}));
jest.mock('../../hooks/useNotifications',()=>({cancelTomoCheckins:jest.fn().mockResolvedValue(undefined),refreshTomoCheckins:jest.fn().mockResolvedValue(undefined)}));
jest.mock('../../api/auth',()=>({getMe:jest.fn(),login:jest.fn()}));
jest.mock('../../api/push',()=>({registerPushToken:jest.fn(),clearPushToken:jest.fn()}));
jest.mock('../../lib/push',()=>({getExpoPushToken:jest.fn()}));
jest.mock('../../lib/analytics',()=>({identifyUser:jest.fn(),identifyRestoredUser:jest.fn(),resetAnalytics:jest.fn(),track:jest.fn()}));
jest.mock('../../lib/socialAuth',()=>({signOutGoogle:jest.fn()}));
jest.mock('../../lib/localStore',()=>({localStore:{detach:jest.fn().mockResolvedValue(undefined)}}));
jest.mock('../../widgets/updateWidget',()=>({clearAriWidget:jest.fn().mockResolvedValue(undefined)}));
jest.mock('../../lib/supabase',()=>{const auth={onAuthStateChange:jest.fn(),setSession:jest.fn().mockResolvedValue({error:null})};return {retireSupabaseClient:jest.fn(),subscribeAuthState:(cb:never)=>{const {data:{subscription}}=auth.onAuthStateChange(cb);return ()=>subscription.unsubscribe();},supabase:{auth},isSupabaseConfigured:jest.fn(()=>false)};});
jest.mock('../../config/sentry',()=>({addBreadcrumb:jest.fn(),captureError:jest.fn(),setUserContext:jest.fn(),clearUserContext:jest.fn()}));
jest.mock('../../lib/revenuecat',()=>({refreshEntitlements:jest.fn().mockResolvedValue(false),syncRevenueCatUser:jest.fn().mockResolvedValue(false)}));
jest.mock('../../lib/authTelemetry',()=>({authApiErrorCode:jest.fn(),trackAuthAttempt:jest.fn(),trackAuthResult:jest.fn()}));
let controls:ReturnType<typeof useAuth>;
function Probe(){const value=useAuth();React.useLayoutEffect(()=>{controls=value;},[value]);const {user,loading}=value;return <><Text>{loading?'loading':user?'cached account':'signed out'}</Text>{user&&<Text>owner financial screen</Text>}</>;}
let rejectValidation:(reason:unknown)=>void;
let savedFence:string|null=null,savedAck:string|null=null;
beforeEach(async ()=>{
 jest.clearAllMocks(); resetRequestSession();
 jest.mocked(isSupabaseConfigured).mockReturnValue(false);
 jest.spyOn(secureStorage,'getItem').mockResolvedValue('e30.' + btoa(JSON.stringify({sub:'cached-owner'})) + '.signature');
 jest.spyOn(secureStorage,'removeItem').mockResolvedValue();
 jest.spyOn(secureStorage,'getItemStrict').mockResolvedValue('e30.' + btoa(JSON.stringify({sub:'cached-owner'})) + '.signature');
 savedFence=null;savedAck=null;
 (AsyncStorage.getItem as jest.Mock).mockImplementation(async (key:string)=>key===LOGOUT_FENCE_KEY?savedFence:key===LOGOUT_ACK_KEY?savedAck:key === 'ari_user' ? JSON.stringify({id:'cached-owner',name:'Cached',tier:'free'}) : null);
 (AsyncStorage.setItem as jest.Mock).mockImplementation(async(key:string,value:string)=>{if(key===LOGOUT_FENCE_KEY)savedFence=value;if(key===LOGOUT_ACK_KEY)savedAck=value;});
 (AsyncStorage.removeItem as jest.Mock).mockImplementation(async(key:string)=>{if(key===LOGOUT_FENCE_KEY)savedFence=null;});
 (authApi.getMe as jest.Mock).mockImplementation(()=>new Promise((_,reject)=>{rejectValidation=reject;}));
 const attempt=await beginAuthAttempt(); await persistAuthToken(attempt,'e30.' + btoa(JSON.stringify({sub:'cached-owner'})) + '.signature'); await commitAuthAttempt(attempt,'cached-owner');
 jest.mocked(signOutGoogle).mockResolvedValue();jest.mocked(clearAriWidget).mockResolvedValue();
 jest.mocked(retireSupabaseClient).mockReturnValue(null);
 jest.clearAllMocks();
});

it.each(['widget','push','SDK','Google'] as const)('hides account and completes local logout before unresolved %s cleanup',async dependency=>{
 const screen=render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(screen.getByText('owner financial screen')).toBeTruthy());
 jest.useFakeTimers();
 const remote=jest.fn().mockResolvedValue({error:null});
 const never=new Promise<never>(()=>{});
 if(dependency==='widget')jest.mocked(clearAriWidget).mockReturnValue(never);
 if(dependency==='Google')jest.mocked(signOutGoogle).mockReturnValue(never);
 if(dependency==='SDK')remote.mockReturnValue(never);
 jest.mocked(retireSupabaseClient).mockReturnValue({auth:{admin:{signOut:remote}}} as never);
 globalThis.fetch=jest.fn().mockReturnValue(dependency==='push'?never:Promise.resolve({ok:true}));
 let first!:Promise<void>,duplicate!:Promise<void>;
 await act(async()=>{first=controls.logout();duplicate=controls.logout();});
 expect(first).toBe(duplicate);expect(controls.user).toBeNull();expect(controls.loading).toBe(false);
 expect(screen.queryByText('owner financial screen')).toBeNull();expect(screen.getByText('signed out')).toBeTruthy();
 await act(async()=>{await first;});
 expect(secureStorage.removeItem).toHaveBeenCalledWith('ari_token');
 expect(jest.mocked(clearAriWidget)).toHaveBeenCalledTimes(1);expect(signOutGoogle).toHaveBeenCalledTimes(1);
 await act(async()=>{await jest.advanceTimersByTimeAsync(10_000);});jest.useRealTimers();
},15_000);

it('bounds the local cleanup wait, retains one actual persistence operation, and reports recovery',async()=>{
 const screen=render(<AuthProvider><Probe/></AuthProvider>);await waitFor(()=>expect(screen.getByText('cached account')).toBeTruthy());
 jest.useFakeTimers();let release!:()=>void;
 (AsyncStorage.setItem as jest.Mock).mockImplementation(async(key:string,value:string)=>{
  if(key===LOGOUT_FENCE_KEY){await new Promise<void>(resolve=>{release=resolve;});savedFence=value;}
 });
 globalThis.fetch=jest.fn().mockResolvedValue({ok:true});
 let pending!:Promise<void>;
 await act(async()=>{pending=controls.logout();expect(controls.logout()).toBe(pending);});
 expect(screen.queryByText('owner financial screen')).toBeNull();
 await act(async()=>{await jest.advanceTimersByTimeAsync(10_000);await pending;});
 expect(controls.authIssue).toContain('Sign-out could not be saved');
 expect((AsyncStorage.setItem as jest.Mock).mock.calls.filter(([key])=>key===LOGOUT_FENCE_KEY)).toHaveLength(1);
 await act(async()=>{release();await Promise.resolve();await Promise.resolve();});jest.useRealTimers();
});

it('does not adopt an old password session after persistence completes and logout plus another login overtakes its continuation',async()=>{
 render(<AuthProvider><Probe/></AuthProvider>);await waitFor(()=>expect(controls.user).not.toBeNull());
 const owned='e30.'+btoa(JSON.stringify({sub:'cached-owner'}))+'.signature';
 const newer='e30.'+btoa(JSON.stringify({sub:'new-owner'}))+'.signature';
 jest.mocked(authApi.login).mockResolvedValue({token:owned,refresh_token:'refresh',user:{id:'cached-owner',countrySetupRequired:false}} as never);
 jest.mocked(isSupabaseConfigured).mockReturnValue(true);
 let current=owned;
 const write=jest.spyOn(secureStorage,'setItem').mockImplementation(async(_key,value)=>{current=value;});
 jest.mocked(secureStorage.getItem).mockImplementation(async()=>current);
 jest.mocked(secureStorage.getItemStrict).mockImplementation(async()=>current);
 globalThis.fetch=jest.fn().mockResolvedValue({ok:true});
 const original=lifecycle.persistAuthToken;let switched=false;
 const persist=jest.spyOn(lifecycle,'persistAuthToken').mockImplementation(async(...args)=>{
  await original(...args);
  if(!switched){switched=true;await controls.logout();const next=await beginAuthAttempt();await original(next,newer,'new-owner');await commitAuthAttempt(next,'new-owner');}
 });
 try{
  await act(async()=>{await expect(controls.login('fixture@example.invalid','not-a-real-password')).rejects.toThrow('changed');});
  expect(supabase.auth.setSession).not.toHaveBeenCalled();expect(current).toBe(newer);expect(controls.user).toBeNull();
 }finally{persist.mockRestore();write.mockRestore();}
});
it('renders cached data while cold-start validation is still pending',async()=>{
 const screen=render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(screen.getByText('cached account')).toBeTruthy());
 expect(authApi.getMe).toHaveBeenCalledTimes(1);
 expect(identifyRestoredUser).not.toHaveBeenCalled();
 expect(setBillAccount).not.toHaveBeenCalled();
});
it('keeps cached data available when validation fails offline',async()=>{
 const screen=render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(screen.getByText('cached account')).toBeTruthy());
 await act(async()=>{rejectValidation(new ApiError(0,'offline'));});
 expect(screen.getByText('cached account')).toBeTruthy();
 expect(secureStorage.removeItem).not.toHaveBeenCalled();
 expect(setBillAccount).not.toHaveBeenCalled();
});
it('still clears the cached session after a real unauthorized response',async()=>{
 const screen=render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(screen.getByText('cached account')).toBeTruthy());
 await act(async()=>{rejectValidation(new ApiError(401,'unauthorized'));});
 await waitFor(()=>expect(screen.getByText('signed out')).toBeTruthy());
 expect(secureStorage.removeItem).toHaveBeenCalledWith('ari_token');
 expect(AsyncStorage.removeItem).toHaveBeenCalledWith('ari_user');
 expect(setBillAccount).toHaveBeenCalledWith(null);
 expect(cancelTomoCheckins).toHaveBeenCalled();
});

it('binds startup measurement only after server identity validation',async()=>{
 (authApi.getMe as jest.Mock).mockResolvedValueOnce({id:'cached-owner',name:'Owner',tier:'free'});
 render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(identifyRestoredUser).toHaveBeenCalledWith('cached-owner'));
 expect(setBillAccount).toHaveBeenCalledWith('cached-owner');
 await waitFor(()=>expect(refreshTomoCheckins).toHaveBeenCalled());
});

it('clears visible and cached identity on authoritative provider signout',async()=>{
 jest.mocked(isSupabaseConfigured).mockReturnValue(true);
 let signOut!:()=>void;
 jest.mocked(supabase.auth.onAuthStateChange).mockImplementation(callback=>{
  signOut=()=>{void callback('SIGNED_OUT',null);};
  return {data:{subscription:{unsubscribe:jest.fn()}}} as never;
 });
 (authApi.getMe as jest.Mock).mockResolvedValueOnce({id:'cached-owner',name:'Owner',tier:'free'});
 const screen=render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(setBillAccount).toHaveBeenCalledWith('cached-owner'));
 await act(async()=>{signOut();});
 expect(screen.getByText('signed out')).toBeTruthy();
 expect(setBillAccount).toHaveBeenLastCalledWith(null);
 expect(AsyncStorage.removeItem).toHaveBeenCalledWith('ari_user');
});


it('provider initial restoration preserves matching pending taps without binding bills',async()=>{
 jest.mocked(isSupabaseConfigured).mockReturnValue(true);
 let initial!:()=>void;
 jest.mocked(supabase.auth.onAuthStateChange).mockImplementation(callback=>{
  initial=()=>{void callback('INITIAL_SESSION',{user:{id:'cached-owner'}} as never);};
  return {data:{subscription:{unsubscribe:jest.fn()}}} as never;
 });
 render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(authApi.getMe).toHaveBeenCalled());
 await act(async()=>{initial();});
 expect(observeInitialBillSession).toHaveBeenCalledWith('cached-owner');
 expect(setBillAccount).not.toHaveBeenCalled();
});

it('never hydrates a cached profile belonging to a different SecureStore identity',async()=>{
 (AsyncStorage.getItem as jest.Mock).mockImplementation(async (key:string)=>key === 'ari_user' ? JSON.stringify({id:'other-owner',tier:'free'}) : null);
 const screen=render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(authApi.getMe).toHaveBeenCalled());
 expect(screen.queryByText('cached account')).toBeNull();
 await act(async()=>{rejectValidation(new ApiError(0,'offline'));});
 expect(screen.getByText('signed out')).toBeTruthy();
});

it('does not restore a late startup response after authoritative provider signout',async()=>{
 jest.mocked(isSupabaseConfigured).mockReturnValue(true);
 let signOut!:()=>void;
 let resolveMe!:(user:unknown)=>void;
 jest.mocked(supabase.auth.onAuthStateChange).mockImplementation(callback=>{
  signOut=()=>{void callback('SIGNED_OUT',null);};
  return {data:{subscription:{unsubscribe:jest.fn()}}} as never;
 });
 (authApi.getMe as jest.Mock).mockImplementation(()=>new Promise(resolve=>{resolveMe=resolve;}));
 const screen=render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(authApi.getMe).toHaveBeenCalled());
 await act(async()=>{signOut(); resolveMe({id:'cached-owner',tier:'free'});});
 expect(screen.getByText('signed out')).toBeTruthy();
 expect(identifyRestoredUser).not.toHaveBeenCalled();
 expect(secureStorage.removeItem).toHaveBeenCalledWith('ari_token');
});

it('does not accept an old unauthorized response after another owner has signed in',async()=>{
 render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(authApi.getMe).toHaveBeenCalled());
 observeRequestAccount('new-owner');
 jest.mocked(secureStorage.getItem).mockResolvedValue('e30.'+btoa(JSON.stringify({sub:'new-owner'}))+'.signature');
 await act(async()=>{rejectValidation(new ApiError(401,'old request'));});
 expect(secureStorage.removeItem).not.toHaveBeenCalled();
});
it('an authoritative startup 401 fences late SDK refresh rather than adopting another owner',async()=>{
 jest.mocked(isSupabaseConfigured).mockReturnValue(true);
 let callback!:Parameters<typeof supabase.auth.onAuthStateChange>[0];
 jest.mocked(supabase.auth.onAuthStateChange).mockImplementation(value=>{callback=value;return {data:{subscription:{unsubscribe:jest.fn()}}} as never;});
 const screen=render(<AuthProvider><Probe/></AuthProvider>);await waitFor(()=>expect(screen.getByText('cached account')).toBeTruthy());
 await act(async()=>{rejectValidation(new ApiError(401,'unauthorized'));});
 const mirror=jest.spyOn(lifecycle,'persistAuthToken');
 try{
  await act(async()=>{void callback('TOKEN_REFRESHED',{user:{id:'other-owner'},access_token:'untrusted'} as never);});
  expect(screen.getByText('signed out')).toBeTruthy();expect(mirror).not.toHaveBeenCalled();
  expect(savedFence).not.toBeNull();expect(savedFence).not.toBe(savedAck);
 }finally{mirror.mockRestore();}
});
it('preserves same-owner profile refresh without treating it as a new login',async()=>{
 render(<AuthProvider><Probe/></AuthProvider>);await waitFor(()=>expect(controls.user).not.toBeNull());
 await act(async()=>{await controls.refreshFromSession({id:'cached-owner',name:'Updated',countrySetupRequired:false} as never);});
 expect(controls.user?.name).toBe('Updated');
 expect((AsyncStorage.setItem as jest.Mock).mock.calls.some(([key])=>key===LOGOUT_ACK_KEY)).toBe(false);
});
