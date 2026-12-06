const mockData=new Map<string,string>(),mockSecrets=new Map<string,string>();
const mockFetch=jest.fn(),mockRefresh=jest.fn();
jest.mock('@react-native-async-storage/async-storage',()=>({__esModule:true,default:{
 getItem:jest.fn(async(key:string)=>mockData.get(key)??null),
 setItem:jest.fn(async(key:string,value:string)=>{mockData.set(key,value);}),
 removeItem:jest.fn(async(key:string)=>{mockData.delete(key);}),
}}));
jest.mock('expo-secure-store',()=>({
 getItemAsync:jest.fn(async(key:string)=>mockSecrets.get(key)??null),
 setItemAsync:jest.fn(async(key:string,value:string)=>{mockSecrets.set(key,value);}),
 deleteItemAsync:jest.fn(async(key:string)=>{mockSecrets.delete(key);}),
}));
jest.mock('../../lib/supabase',()=>({isSupabaseConfigured:()=>true,supabase:{auth:{refreshSession:mockRefresh}}}));
jest.mock('../../config/sentry',()=>({addBreadcrumb:jest.fn()}));
const token=(owner:string,session='first')=>`header.${btoa(JSON.stringify({sub:owner,session_id:session}))}.signature`;
let api:typeof import('../client'),life:typeof import('../../lib/authLifecycle'),session:typeof import('../../lib/requestSession');
let storage:{getItem:jest.Mock};
beforeEach(()=>{
 mockData.clear();mockSecrets.clear();jest.clearAllMocks();
 jest.isolateModules(()=>{api=jest.requireActual('../client');life=jest.requireActual('../../lib/authLifecycle');session=jest.requireActual('../../lib/requestSession');storage=jest.requireMock('@react-native-async-storage/async-storage').default;});
 globalThis.fetch=mockFetch;
 mockSecrets.set('ari_token',token('alice'));
 mockFetch.mockResolvedValue({ok:false,status:401,json:async()=>({error:'expired'})});
});
it('never sends a stale token before AuthProvider mounts when the cold logout fence exists',async()=>{
 mockData.set(life.LOGOUT_FENCE_KEY,'1');
 await expect(api.apiRequest('/transactions')).rejects.toMatchObject({status:409});
 expect(mockFetch).not.toHaveBeenCalled();expect(mockRefresh).not.toHaveBeenCalled();
});
it('a cold fence read error prevents all API transmission',async()=>{
 storage.getItem.mockRejectedValueOnce(new Error('storage locked'));
 await expect(api.apiRequest('/transactions')).rejects.toThrow('storage locked');
 expect(mockFetch).not.toHaveBeenCalled();expect(mockRefresh).not.toHaveBeenCalled();
});
it('rejects another SDK owner on manual refresh without changing current credentials or retrying',async()=>{
 session.observeRequestAccount('alice');
 mockRefresh.mockResolvedValue({data:{session:{access_token:token('bob'),user:{id:'bob'}}},error:null});
 await expect(api.apiRequest('/auth/me')).rejects.toMatchObject({status:401});
 expect(mockFetch).toHaveBeenCalledTimes(1);expect(session.requestAccountId()).toBe('alice');
 expect(mockSecrets.get('ari_token')).toBe(token('alice'));
});
it('permits matching-owner refresh with no cached request owner, preserving its revision',async()=>{
 mockRefresh.mockResolvedValue({data:{session:{access_token:token('alice','fresh'),user:{id:'alice'}}},error:null});
 mockFetch.mockResolvedValueOnce({ok:false,status:401,json:async()=>({error:'expired'})}).mockResolvedValueOnce({ok:true,json:async()=>({id:'alice'})});
 await expect(api.apiRequest('/auth/me')).resolves.toEqual({id:'alice'});
 expect(mockSecrets.get('ari_token')).toBe(token('alice','fresh'));expect(session.requestAccountId()).toBeNull();
});
it('does not mirror a delayed refresh after A to B to A',async()=>{
 session.observeRequestAccount('alice');let finish!:(value:unknown)=>void;
 mockRefresh.mockReturnValue(new Promise(resolve=>{finish=resolve;}));
 const pending=api.apiRequest('/auth/me');while(!mockRefresh.mock.calls.length)await new Promise(resolve=>setTimeout(resolve,0));
 for(const [owner,id]of[['bob','second'],['alice','third']]){
  const attempt=await life.beginAuthAttempt();await life.persistAuthToken(attempt,token(owner,id),owner);await life.commitAuthAttempt(attempt,owner);
 }
 finish({data:{session:{access_token:token('alice','stale'),user:{id:'alice'}}},error:null});
 await expect(pending).rejects.toMatchObject({status:409});expect(mockFetch).toHaveBeenCalledTimes(1);
 expect(mockSecrets.get('ari_token')).toBe(token('alice','third'));
});
