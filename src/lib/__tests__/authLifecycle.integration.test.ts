import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {secureStorage} from '../secureStorage';
import * as lifecycle from '../authLifecycle';
import {supabase,retireSupabaseClient,subscribeAuthState} from '../supabase';
import {localStore} from '../localStore';
import {ledgerStorage} from '../ledgerStorage';
import {observeRequestAccount,requestAccountId} from '../requestSession';

const mockData = new Map<string,string>(), mockSecrets = new Map<string,string>();
type Storage = {getItem:(key:string)=>Promise<string|null>;setItem:(key:string,value:string)=>Promise<void>;removeItem:(key:string)=>Promise<void>};
const mockClients: {storage:Storage;emit:(event:string,session:unknown)=>void;stop:jest.Mock;unsubscribe:jest.Mock}[] = [];
jest.mock('@react-native-async-storage/async-storage',()=>({__esModule:true,default:{
 getItem:jest.fn(async(key:string)=>mockData.get(key)??null),
 setItem:jest.fn(async(key:string,value:string)=>{mockData.set(key,value);}),
 removeItem:jest.fn(async(key:string)=>{mockData.delete(key);}),
 getAllKeys:jest.fn(async()=>[...mockData.keys()]),
 multiRemove:jest.fn(async(keys:string[])=>{keys.forEach(key=>mockData.delete(key));}),
}}));
jest.mock('expo-secure-store',()=>({
 getItemAsync:jest.fn(async(key:string)=>mockSecrets.get(key)??null),
 setItemAsync:jest.fn(async(key:string,value:string)=>{mockSecrets.set(key,value);}),
 deleteItemAsync:jest.fn(async(key:string)=>{mockSecrets.delete(key);}),
}));
// Actual AES-GCM storage implementation, with native cryptography replaced by Node.
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('expo-crypto',()=>require('../testSupport/expoCryptoNodeMock'));
jest.mock('@supabase/supabase-js',()=>({createClient:jest.fn((_url:string,_key:string,options:{auth:{storage:Storage}})=>{
 let listener:(event:string,session:unknown)=>void=()=>{};
 const stop=jest.fn(async()=>{}),unsubscribe=jest.fn(()=>{listener=()=>{};});
 mockClients.push({storage:options.auth.storage,emit:(event,session)=>listener(event,session),stop,unsubscribe});
 return {auth:{stopAutoRefresh:stop,initialize:jest.fn(async()=>{}),onAuthStateChange:(callback:typeof listener)=>{
  listener=callback;return {data:{subscription:{unsubscribe}}};
 }}};
})}));
const token=(owner:string,session='new')=>`header.${btoa(JSON.stringify({sub:owner,session_id:session}))}.signature`;
const sdkKey='sb-cazigdaoqeoqnqwajibf-auth-token';
async function login(owner:string,session='new') {
 const attempt=await lifecycle.beginAuthAttempt();retireSupabaseClient();
 await lifecycle.persistAuthToken(attempt,token(owner,session),owner);
 await lifecycle.commitAuthAttempt(attempt,owner);return attempt;
}
beforeEach(async()=>{
 jest.useRealTimers();jest.clearAllMocks();
 mockData.clear();mockSecrets.clear();
 (SecureStore.getItemAsync as jest.Mock).mockImplementation(async(key:string)=>mockSecrets.get(key)??null);
 (SecureStore.setItemAsync as jest.Mock).mockImplementation(async(key:string,value:string)=>{mockSecrets.set(key,value);});
 (SecureStore.deleteItemAsync as jest.Mock).mockImplementation(async(key:string)=>{mockSecrets.delete(key);});
 (AsyncStorage.setItem as jest.Mock).mockImplementation(async(key:string,value:string)=>{mockData.set(key,value);});
 process.env.EXPO_PUBLIC_SUPABASE_URL='https://cazigdaoqeoqnqwajibf.supabase.co';
 process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY='public-test-key';
 retireSupabaseClient();mockClients.splice(0);
 await login('alice');await localStore.detach();
});
afterEach(()=>{retireSupabaseClient();jest.useRealTimers();});

it('retired SDK reads, writes, removals and events cannot touch the next owner',async()=>{
 const listener=jest.fn(),unsubscribe=subscribeAuthState(listener);
 void supabase.auth;const old=mockClients[mockClients.length-1];
 await old.storage.setItem(sdkKey,'old-session');
 const out=lifecycle.beginLocalLogout();retireSupabaseClient();await lifecycle.persistLocalLogout(out);
 await login('bob');void supabase.auth;const current=mockClients[mockClients.length-1];
 await current.storage.setItem(sdkKey,'bob-session');
 await old.storage.setItem(sdkKey,'late-alice');await old.storage.removeItem(sdkKey);
 old.emit('SIGNED_OUT',null);old.emit('TOKEN_REFRESHED',{access_token:token('alice')});
 expect(await old.storage.getItem(sdkKey)).toBeNull();
 expect(await secureStorage.getItemStrict(sdkKey)).toBe('bob-session');
 expect(await secureStorage.getItemStrict('ari_token')).toBe(token('bob'));
 expect(listener).not.toHaveBeenCalled();expect(old.unsubscribe).toHaveBeenCalledTimes(1);
 expect(old.stop).toHaveBeenCalled();unsubscribe();
});
it('rejects stale A completions even after A to B to A',async()=>{
 const first=await login('alice','first');await login('bob');await login('alice','second');
 await expect(lifecycle.persistAuthToken(first,token('alice','first'),'alice')).rejects.toThrow('changed');
 expect(await secureStorage.getItemStrict('ari_token')).toBe(token('alice','second'));
});
it('refuses a divergent SDK restoration before accepting initial or refreshed identity',async()=>{
 void supabase.auth;const current=mockClients[mockClients.length-1];
 await current.storage.setItem(sdkKey,JSON.stringify({access_token:token('bob'),user:{id:'bob'}}));
 expect(await current.storage.getItem(sdkKey)).toBeNull();
 await current.storage.setItem(sdkKey,JSON.stringify({access_token:token('alice'),user:{id:'alice'}}));
 expect(JSON.parse((await current.storage.getItem(sdkKey))!).user.id).toBe('alice');
});
it('writes durable intent while an older SDK native write is hung, and keeps new login behind it',async()=>{
 void supabase.auth;const old=mockClients[mockClients.length-1];
 let release!:()=>void;
 (SecureStore.setItemAsync as jest.Mock).mockImplementationOnce(async(key:string,value:string)=>{
  await new Promise<void>(resolve=>{release=resolve;});mockSecrets.set(key,value);
 });
 const writing=old.storage.setItem(sdkKey,'old-session');
 await Promise.resolve();await Promise.resolve();
 const out=lifecycle.beginLocalLogout();retireSupabaseClient();const cleanup=lifecycle.persistLocalLogout(out);
 await Promise.resolve();await Promise.resolve();
 expect(mockData.get(lifecycle.LOGOUT_FENCE_KEY)).toEqual(expect.any(String));
 let started=false;const newer=lifecycle.beginAuthAttempt().then(value=>{started=true;return value;});
 await Promise.resolve();expect(started).toBe(false);
 release();await writing;await cleanup;const attempt=await newer;
 expect(await secureStorage.getItemStrict(sdkKey)).toBeNull();
 await lifecycle.persistAuthToken(attempt,token('bob'),'bob');await lifecycle.commitAuthAttempt(attempt,'bob');
 expect(await secureStorage.getItemStrict('ari_token')).toBe(token('bob'));
});
it('a fresh process honors a fence before stale token or SDK restoration',async()=>{
 const out=lifecycle.beginLocalLogout();await lifecycle.persistLocalLogout(out);
 mockSecrets.set('ari_token',token('alice','stale'));mockSecrets.set(sdkKey,'stale-session');
 let cold!:typeof lifecycle;
 jest.isolateModules(()=>{cold=jest.requireActual('../authLifecycle');});
 expect(await cold.loadLogoutFence()).toBe(true);expect(cold.authPhase()).toBe('signedout');
 // The retained encrypted owner data is not a deletion marker.
 expect(mockData.get('ari_deleted_accounts')).toBeUndefined();
});
it('fails closed on a cold fence read error',async()=>{
 let cold!:typeof lifecycle;jest.isolateModules(()=>{cold=jest.requireActual('../authLifecycle');});
 (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('storage locked'));
 await expect(cold.loadLogoutFence()).rejects.toThrow('locked');
 expect(cold.authPhase()).toBe('signedout');
});
it('ends a stalled cold fence read signed out and ignores late storage completion', async () => {
  jest.useFakeTimers();
  let cold!: typeof lifecycle;
  jest.isolateModules(() => { cold = jest.requireActual('../authLifecycle'); });
  let finish!: (result: null) => void;
  jest.mocked(AsyncStorage.getItem).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const outcome = expect(cold.loadLogoutFence()).rejects.toThrow('Sign-out status unavailable');
  await jest.advanceTimersByTimeAsync(5000);
  await outcome;
  expect(cold.authPhase()).toBe('signedout');
  finish(null);
  await Promise.resolve();
  expect(await cold.loadLogoutFence()).toBe(true);
  expect(cold.authPhase()).toBe('signedout');
});
it('reports failed durable writes and permits a verified retry',async()=>{
 const out=lifecycle.beginLocalLogout();
 (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('disk full'));
 await expect(lifecycle.persistLocalLogout(out)).rejects.toThrow('could not be saved');
 expect(lifecycle.authPhase()).toBe('signedout');
 await login('bob');expect(lifecycle.authPhase()).toBe('active');
});
it('detects credential deletion failure instead of claiming logout persistence',async()=>{
 const out=lifecycle.beginLocalLogout();
 (SecureStore.deleteItemAsync as jest.Mock).mockRejectedValueOnce(new Error('locked'));
 await expect(lifecycle.persistLocalLogout(out)).rejects.toThrow('not confirmed');
 expect(mockData.get(lifecycle.LOGOUT_FENCE_KEY)).toEqual(expect.any(String));
 expect(lifecycle.authPhase()).toBe('signedout');
});
it('cannot remove a logout fence when the new token cannot be read strictly',async()=>{
 const out=lifecycle.beginLocalLogout();await lifecycle.persistLocalLogout(out);
 const attempt=await lifecycle.beginAuthAttempt();await lifecycle.persistAuthToken(attempt,token('bob'),'bob');
 (SecureStore.getItemAsync as jest.Mock).mockRejectedValueOnce(new Error('locked'));
 await expect(lifecycle.commitAuthAttempt(attempt,'bob')).rejects.toThrow('locked');
 expect(mockData.get(lifecycle.LOGOUT_FENCE_KEY)).not.toBe(mockData.get(lifecycle.LOGOUT_ACK_KEY));
 await lifecycle.commitAuthAttempt(attempt,'bob');
});
it('rejects malformed or wrong-owner tokens without clearing a fence',async()=>{
 const out=lifecycle.beginLocalLogout();await lifecycle.persistLocalLogout(out);
 const attempt=await lifecycle.beginAuthAttempt();
 await expect(lifecycle.persistAuthToken(attempt,'opaque-token','alice')).rejects.toThrow('identity');
 await expect(lifecycle.persistAuthToken(attempt,token('bob'),'alice')).rejects.toThrow('identity');
 expect(mockData.get(lifecycle.LOGOUT_FENCE_KEY)).not.toBe(mockData.get(lifecycle.LOGOUT_ACK_KEY));
 await lifecycle.persistAuthToken(attempt,token('alice'),'alice');await lifecycle.commitAuthAttempt(attempt,'alice');
});
it('a timed-out Google cleanup remains a barrier to later Google operations, while other login works',async()=>{
 jest.useFakeTimers();let release!:()=>void;let picker=false;
 const cleanup=lifecycle.queueGoogleCleanup(()=>new Promise<void>(resolve=>{release=resolve;}));
 const rejection=expect(cleanup).rejects.toThrow('still finishing');
 await jest.advanceTimersByTimeAsync(10_000);await rejection;
 const next=lifecycle.runGoogleOperation(async()=>{picker=true;});
 const blocked=expect(next).rejects.toThrow('earlier');
 await login('bob');await jest.advanceTimersByTimeAsync(10_000);await blocked;expect(picker).toBe(false);
 release();await Promise.resolve();await lifecycle.runGoogleOperation(async()=>{picker=true;});expect(picker).toBe(true);
});
it('a delayed older login acknowledgement cannot clear a newer logout across restart',async()=>{
 const first=lifecycle.beginLocalLogout();await lifecycle.persistLocalLogout(first);
 const attempt=await lifecycle.beginAuthAttempt();await lifecycle.persistAuthToken(attempt,token('alice'),'alice');
 const previous=mockData.get(lifecycle.LOGOUT_FENCE_KEY);
 let release!:()=>void;
 (AsyncStorage.setItem as jest.Mock).mockImplementation(async(key:string,value:string)=>{
  if(key===lifecycle.LOGOUT_ACK_KEY)await new Promise<void>(resolve=>{release=resolve;});
  mockData.set(key,value);
 });
 const commit=lifecycle.commitAuthAttempt(attempt,'alice');const rejected=expect(commit).rejects.toThrow('changed');
 while(!release)await Promise.resolve();
 const second=lifecycle.beginLocalLogout();const cleanup=lifecycle.persistLocalLogout(second);
 await Promise.resolve();await Promise.resolve();
 expect(mockData.get(lifecycle.LOGOUT_FENCE_KEY)).not.toBe(previous);
 release();await rejected;await cleanup;
 expect(mockData.get(lifecycle.LOGOUT_FENCE_KEY)).not.toBe(mockData.get(lifecycle.LOGOUT_ACK_KEY));
 let cold!:typeof lifecycle;jest.isolateModules(()=>{cold=jest.requireActual('../authLifecycle');});
 expect(await cold.loadLogoutFence()).toBe(true);
});
it('keeps the durable fence when explicit login acknowledgement fails',async()=>{
 const out=lifecycle.beginLocalLogout();await lifecycle.persistLocalLogout(out);
 const attempt=await lifecycle.beginAuthAttempt();await lifecycle.persistAuthToken(attempt,token('alice'),'alice');
 (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('ack storage full'));
 await expect(lifecycle.commitAuthAttempt(attempt,'alice')).rejects.toThrow('ack storage full');
 let cold!:typeof lifecycle;jest.isolateModules(()=>{cold=jest.requireActual('../authLifecycle');});
 expect(await cold.loadLogoutFence()).toBe(true);
 await lifecycle.commitAuthAttempt(attempt,'alice');
});
it('a fresh process permits restoration only after a matching explicit login acknowledgement',async()=>{
 const out=lifecycle.beginLocalLogout();await lifecycle.persistLocalLogout(out);await login('alice');
 expect(mockData.get(lifecycle.LOGOUT_FENCE_KEY)).toBe(mockData.get(lifecycle.LOGOUT_ACK_KEY));
 let cold!:typeof lifecycle;jest.isolateModules(()=>{cold=jest.requireActual('../authLifecycle');});
 expect(await cold.loadLogoutFence()).toBe(false);
});
it('logout and re-login preserve actual encrypted pending rows and immutable operation IDs',async()=>{
 observeRequestAccount('alice');
 const row=await localStore.create({type:'expense',amount:12.34,category:'food',description:'Owned pending fixture',note:'',date:'2026-12-06'});
 const operation=await localStore.prepareOperation(row.id);expect(operation?.operationId).toBeTruthy();
 const encrypted=[...mockData.values()].join('');expect(encrypted).not.toContain('Owned pending fixture');
 const stored=await ledgerStorage.read('alice');expect(stored.rows).toHaveLength(1);
 const out=lifecycle.beginLocalLogout();await lifecycle.persistLocalLogout(out);await localStore.detach();
 await login('bob');expect(await localStore.getPending()).toEqual([]);
 await login('alice');await localStore.detach();
 const [restored]=await localStore.getPending();
 expect(restored.id).toBe(row.id);expect(restored.inFlight?.operationId).toBe(operation?.operationId);
 expect(restored.amount).toBe(12.34);expect(requestAccountId()).toBe('alice');
});
