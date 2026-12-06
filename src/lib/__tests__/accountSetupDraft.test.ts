import AsyncStorage from '@react-native-async-storage/async-storage';
import {readAccountSetupDraft,writeAccountSetupDraft,eraseDeletedAccountSetupDraft} from '../accountSetupDraft';
import {markAccountDeleted} from '../accountStorage';
const mockDisk=new Map<string,string>();
jest.mock('@react-native-async-storage/async-storage',()=>({__esModule:true,default:{
 getItem:jest.fn(async(key:string)=>mockDisk.get(key)??null),
 setItem:jest.fn(async(key:string,value:string)=>{mockDisk.set(key,value);}),
 removeItem:jest.fn(async(key:string)=>{mockDisk.delete(key);}),
}}));
const draft={country:'KW',currency:'KWD',timezone:'UTC'},key=(owner:string)=>'ari_account_setup_draft_v1:'+owner;
beforeEach(()=>{jest.clearAllMocks();mockDisk.clear();});
it('persists only explicit non-personal setup preferences in their owner namespace',async()=>{
 const incoming={...draft,name:'must not persist'};await writeAccountSetupDraft('owner-a',incoming,['KW'],()=>true);
 expect(await readAccountSetupDraft('owner-a',['KW'],()=>true)).toEqual(draft);
 expect(await readAccountSetupDraft('owner-b',['KW'],()=>true)).toBeNull();
 expect(JSON.parse(mockDisk.get(key('owner-a'))!)).toEqual({owner:'owner-a',draft});
});
it('rejects corrupted identity, registry, precision-profile and timezone metadata and withdrawn rollout',async()=>{
 for(const value of [{owner:'other',draft},{owner:'owner-a',draft:{...draft,country:'ZZ'}},{owner:'owner-a',draft:{...draft,currency:'JPY'}},{owner:'owner-a',draft:{...draft,timezone:'Invalid/Zone'}}]){
  mockDisk.set(key('owner-a'),JSON.stringify(value));expect(await readAccountSetupDraft('owner-a',['KW'],()=>true)).toBeNull();
 }
 mockDisk.set(key('owner-a'),JSON.stringify({owner:'owner-a',draft}));
 expect(await readAccountSetupDraft('owner-a',['US','GB','IN','AU'],()=>true)).toBeNull();
 await expect(writeAccountSetupDraft('owner-a',draft,['US'],()=>true)).rejects.toThrow();
});
it('does not return an in-flight draft after verified owner changes',async()=>{
 await writeAccountSetupDraft('owner-a',draft,['KW'],()=>true);
 const original=jest.mocked(AsyncStorage.getItem).getMockImplementation()!;
 let release!:(value:string|null)=>void,active=true;
 jest.mocked(AsyncStorage.getItem).mockImplementation(async k=>k===key('owner-a')?new Promise(resolve=>{release=resolve;}):original(k));
 const read=readAccountSetupDraft('owner-a',['KW'],()=>active);
 for(let i=0;i<20&&!release;i++)await Promise.resolve();expect(release).toBeDefined();
 active=false;release(JSON.stringify({owner:'owner-a',draft}));await expect(read).rejects.toThrow('Account changed');
 jest.mocked(AsyncStorage.getItem).mockImplementation(original);
});
it('blocks delayed writes once the verified session changes',async()=>{
 let active=false;await expect(writeAccountSetupDraft('owner-a',draft,['KW'],()=>active)).rejects.toThrow('Account changed');
 expect(mockDisk.has(key('owner-a'))).toBe(false);active=true;
 await writeAccountSetupDraft('owner-a',draft,['KW'],()=>active);
});
it('honors deletion fences and clears only the deleted owner draft after the fence',async()=>{
 await writeAccountSetupDraft('owner-a',draft,['KW'],()=>true);await writeAccountSetupDraft('owner-b',draft,['KW'],()=>true);
 await markAccountDeleted('owner-a');
 await expect(writeAccountSetupDraft('owner-a',draft,['KW'],()=>true)).rejects.toThrow('deleted');
 await expect(readAccountSetupDraft('owner-a',['KW'],()=>true)).rejects.toThrow('deleted');
 await eraseDeletedAccountSetupDraft('owner-a');
 expect(mockDisk.has(key('owner-a'))).toBe(false);expect(mockDisk.has(key('owner-b'))).toBe(true);
});
