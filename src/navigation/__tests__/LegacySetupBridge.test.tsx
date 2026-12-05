/* eslint-disable @typescript-eslint/no-require-imports -- Isolated native mock factories. */
import React from 'react';
import {act,fireEvent,render,waitFor} from '@testing-library/react-native';
import RootNavigator from '../RootNavigator';
import {localStore} from '../../lib/localStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {User} from '../../types';
let mockUser:User &{countrySetupRequired?:boolean};const mockExport=jest.fn(),mockSaveFile=jest.fn();
jest.mock('../../context/AuthContext',()=>({useAuth:()=>({user:mockUser,loading:false})}));
jest.mock('../../hooks/useBiometric',()=>({useBiometric:()=>({isAuthenticated:true,isChecking:false,authenticate:jest.fn()})}));
jest.mock('@react-navigation/stack',()=>({createStackNavigator:()=>({Navigator:({children}:{children:React.ReactNode})=>require('react').createElement(require('react-native').View,null,children),Screen:({component}:{component:React.ComponentType})=>require('react').createElement(component)})}));
jest.mock('../MainNavigator',()=>()=>require('react').createElement(require('react-native').Text,null,'Existing Main'));
jest.mock('../AuthNavigator',()=>()=>null);
jest.mock('../../screens/OnboardingScreen',()=>()=>null);
jest.mock('../../components/ui/Icon',()=>()=>null);
jest.mock('../../components/ScreenShell',()=>({children}:{children:React.ReactNode})=>require('react').createElement(require('react-native').View,null,children));
jest.mock('../../api/auth',()=>({exportMyData:()=>mockExport()}));
jest.mock('../../utils/exportFiles',()=>({saveOrShareFile:(...args:unknown[])=>mockSaveFile(...args)}));
jest.mock('@react-native-async-storage/async-storage',()=>{const data:Record<string,string>={};return{__esModule:true,default:{getItem:jest.fn(async(key:string)=>data[key]??null),setItem:jest.fn(async(key:string,value:string)=>{data[key]=value;}),removeItem:jest.fn(async(key:string)=>{delete data[key];}),multiRemove:jest.fn(async(keys:string[])=>keys.forEach(key=>delete data[key]))}};});
jest.mock('expo-crypto',()=>({randomUUID:jest.fn()}));
beforeEach(()=>{jest.clearAllMocks();mockUser={id:'existing-owner',name:'Fixture',email:'fixture@example.test',country:'US',currency:'USD'} as User;mockExport.mockResolvedValue({profile:{id:'existing-owner'},transactions:[]});mockSaveFile.mockResolvedValue('saved');});
it.each([undefined,false])('cached setup flag %s keeps existing access and byte-identical queued/failed/deleted rows',async(flag)=>{
 const rows=['unsent','lost-reply-edited','failed','update','delete'].map((id,index)=>({id,userId:'existing-owner',amount:12.5+index,type:'expense',category:'food',description:id,note:'original draft',date:'2026-12-05',createdAt:'2026-12-01T00:00:00Z',updatedAt:'2026-12-02T00:00:00Z',syncStatus:index===2?'failed':'pending',op:index===3?'update':index===4?'delete':'create',deleted:index===4,retryCount:index}));
 const captured=JSON.stringify(rows);await AsyncStorage.setItem('ari_txn_store_v1',captured);mockUser.countrySetupRequired=flag;
 const screen=render(<RootNavigator/>);await waitFor(()=>expect(screen.getByText('Existing Main')).toBeTruthy());
 expect(await AsyncStorage.getItem('ari_txn_store_v1')).toBe(captured);expect((await localStore.getAll()).length).toBe(4);expect(mockExport).not.toHaveBeenCalled();
});
it('explicit setup-required profile gets guidance and user-triggered raw owner export without clearing stored rows',async()=>{
 mockUser.countrySetupRequired=true;const before=await AsyncStorage.getItem('ari_txn_store_v1');const screen=render(<RootNavigator/>);
 await waitFor(()=>expect(screen.getByText('Export server account data')).toBeTruthy());expect(screen.queryByText('Existing Main')).toBeNull();expect(mockExport).not.toHaveBeenCalled();
 fireEvent.press(screen.getByText('Export server account data'));await waitFor(()=>expect(mockSaveFile).toHaveBeenCalled());expect(mockSaveFile).toHaveBeenCalledWith(expect.stringMatching(/^ari-account-.*json$/),JSON.stringify({profile:{id:'existing-owner'},transactions:[]},null,2),'application/json');expect(await AsyncStorage.getItem('ari_txn_store_v1')).toBe(before);
});

it('rejects a mismatched owner export before opening a file provider',async()=>{
 mockUser.countrySetupRequired=true;mockExport.mockResolvedValue({profile:{id:'other-owner'},transactions:[]});const screen=render(<RootNavigator/>);
 await waitFor(()=>expect(screen.getByText('Export server account data')).toBeTruthy());fireEvent.press(screen.getByText('Export server account data'));
 await waitFor(()=>expect(screen.getByText(/Could not export/)).toBeTruthy());expect(mockSaveFile).not.toHaveBeenCalled();
});
it('ignores a late export after account change rather than delivering it in the new account',async()=>{
 let finish!:(value:unknown)=>void;mockExport.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));mockUser.countrySetupRequired=true;
 const screen=render(<RootNavigator/>);await waitFor(()=>expect(screen.getByText('Export server account data')).toBeTruthy());fireEvent.press(screen.getByText('Export server account data'));await waitFor(()=>expect(mockExport).toHaveBeenCalled());
 mockUser={...mockUser,id:'other-owner'};screen.rerender(<RootNavigator/>);
 await act(async()=>{finish({profile:{id:'existing-owner'},transactions:[]});});expect(mockSaveFile).not.toHaveBeenCalled();
});
