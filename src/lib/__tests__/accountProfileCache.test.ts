import AsyncStorage from '@react-native-async-storage/async-storage';
import { cacheUser, readCachedUser, eraseDeletedAccountProfile, MONEY_PROFILE_KEY } from '../accountProfileCache';
import { observeRequestAccount, resetRequestSession } from '../requestSession';
import { markAccountDeleted } from '../accountStorage';
import type { User } from '../../types';
const mockDisk = new Map<string, string>();
let mockToken: string | null;
jest.mock('@react-native-async-storage/async-storage', () => ({ __esModule: true, default: {
 getItem: jest.fn(async (key:string)=>mockDisk.get(key) ?? null),
 setItem: jest.fn(async (key:string,value:string)=>{mockDisk.set(key,value);}),
 removeItem: jest.fn(async (key:string)=>{mockDisk.delete(key);}),
}}));
jest.mock('../secureStorage',()=>({secureStorage:{getItem:async()=>mockToken}}));
const token=(owner:string)=>'e30.'+btoa(JSON.stringify({sub:owner}))+'.signature';
const user=(id:string)=>({id,name:id,tier:'free'} as User);
beforeEach(()=>{jest.clearAllMocks();mockDisk.clear();resetRequestSession();mockToken=token('owner-a');});

it('requires a matching SecureStore owner for cached offline identity',async()=>{
 observeRequestAccount('owner-a'); await cacheUser(user('owner-a'));
 expect((await readCachedUser(token('owner-a')))?.id).toBe('owner-a');
 mockToken=token('owner-b');
 expect(await readCachedUser(token('owner-a'))).toBeNull();
});

it('preserves another owner profile when delayed confirmed cleanup completes',async()=>{
 observeRequestAccount('owner-a'); await cacheUser(user('owner-a'));
 await markAccountDeleted('owner-a');
 observeRequestAccount('owner-b');mockToken=token('owner-b');
 await cacheUser(user('owner-b'));
 await eraseDeletedAccountProfile('owner-a');
 expect((await readCachedUser(mockToken))?.id).toBe('owner-b');
 observeRequestAccount('owner-a');mockToken=token('owner-a');
 await cacheUser(user('owner-a'));
 expect(await readCachedUser(mockToken)).toBeNull();
 expect(JSON.parse(mockDisk.get('ari_user')!).id).toBe('owner-b');
});

it('does not restore a profile read that was in flight when signout invalidated it',async()=>{
 observeRequestAccount('owner-a');await cacheUser(user('owner-a'));
 let release!:(value:string)=>void;
 const original=jest.mocked(AsyncStorage.getItem).getMockImplementation()!;
 jest.mocked(AsyncStorage.getItem).mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;}));
 const pending=readCachedUser(token('owner-a'));
 while(!release) await Promise.resolve();
 resetRequestSession();const clear=cacheUser(null);
 release(JSON.stringify(user('owner-a')));
 await clear;
 expect(await pending).toBeNull();
 jest.mocked(AsyncStorage.getItem).mockImplementation(original);
});

const worldwide=(id:string)=>({...user(id),country:'KW',currency:'KWD',countrySetupRequired:false,
 moneyContract:'currency-v2',currencyMinorUnit:3,reportTimezone:'Asia/Kuwait'} as User);
it('isolates expanded money profiles from the legacy offline client cache',async()=>{
 observeRequestAccount('owner-a');await cacheUser(user('owner-a'));
 await cacheUser(worldwide('owner-a'));
 expect(mockDisk.has('ari_user')).toBe(false);
 expect(JSON.parse(mockDisk.get(MONEY_PROFILE_KEY)!).currency).toBe('KWD');
 expect((await readCachedUser(token('owner-a')))?.currency).toBe('KWD');
});
it('refuses expanded profiles planted in the old cache and invalid v2 metadata',async()=>{
 observeRequestAccount('owner-a');mockDisk.set('ari_user',JSON.stringify(worldwide('owner-a')));
 expect(await readCachedUser(token('owner-a'))).toBeNull();
 mockDisk.set(MONEY_PROFILE_KEY,JSON.stringify({...worldwide('owner-a'),currencyMinorUnit:2}));
 expect(await readCachedUser(token('owner-a'))).toBeNull();
});
it('does not hydrate another owner versioned profile and erases only deleted owner metadata',async()=>{
 observeRequestAccount('owner-a');await cacheUser(worldwide('owner-a'));
 observeRequestAccount('owner-b');mockToken=token('owner-b');await cacheUser(user('owner-b'));
 expect((await readCachedUser(mockToken))?.id).toBe('owner-b');
 await eraseDeletedAccountProfile('owner-a');
 expect(mockDisk.has(MONEY_PROFILE_KEY)).toBe(false);
 expect((await readCachedUser(mockToken))?.id).toBe('owner-b');
});
