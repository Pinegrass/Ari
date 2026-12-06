import React from 'react';
import {Text} from 'react-native';
import {render,waitFor} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {AuthProvider,useAuth} from '../AuthContext';
import * as authApi from '../../api/auth';

jest.mock('../../api/auth',()=>({getMe:jest.fn()}));
jest.mock('../../lib/bills',()=>({setBillAccount:jest.fn(),isBillAccount:jest.fn(),observeInitialBillSession:jest.fn()}));
jest.mock('../../hooks/useNotifications',()=>({cancelTomoCheckins:jest.fn(),refreshTomoCheckins:jest.fn()}));
jest.mock('../../lib/pushRegistration',()=>({restorePushRegistration:jest.fn()}));
jest.mock('../../lib/analytics',()=>({identifyUser:jest.fn(),identifyRestoredUser:jest.fn(),resetAnalytics:jest.fn(),track:jest.fn()}));
jest.mock('../../lib/socialAuth',()=>({signOutGoogle:jest.fn()}));
jest.mock('../../lib/localStore',()=>({localStore:{detach:jest.fn()}}));
jest.mock('../../lib/supabase',()=>({isSupabaseConfigured:()=>false}));
jest.mock('../../lib/revenuecat',()=>({syncRevenueCatUser:jest.fn().mockResolvedValue(false),refreshEntitlements:jest.fn()}));
jest.mock('../../config/sentry',()=>({addBreadcrumb:jest.fn(),captureError:jest.fn(),setUserContext:jest.fn(),clearUserContext:jest.fn()}));
jest.mock('../../lib/authTelemetry',()=>({trackAuthAttempt:jest.fn(),trackAuthResult:jest.fn(),authApiErrorCode:jest.fn()}));
function Probe(){const {user,loading}=useAuth();return <Text>{loading?'loading':user?'private financial screen':'signed out'}</Text>;}

it('a fresh mounted provider honors an actual legacy logout fence before stale credentials, without waiting for a hung profile-cache clear',async()=>{
 // This file has a fresh authLifecycle module, as on process startup.
 const stale=`header.${btoa(JSON.stringify({sub:'old-owner'}))}.signature`;
 (AsyncStorage.getItem as jest.Mock).mockImplementation(async(key:string)=>key==='ari_logout_fence_v1'?'1':key==='ari_user'?JSON.stringify({id:'old-owner'}):null);
 (AsyncStorage.removeItem as jest.Mock).mockImplementation(()=>new Promise(()=>{}));
 (SecureStore.getItemAsync as jest.Mock).mockImplementation(async(key:string)=>key==='ari_token'?stale:null);
 const screen=render(<AuthProvider><Probe/></AuthProvider>);
 await waitFor(()=>expect(screen.getByText('signed out')).toBeTruthy());
 expect(screen.queryByText('private financial screen')).toBeNull();
 expect(authApi.getMe).not.toHaveBeenCalled();expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
 expect(AsyncStorage.removeItem).toHaveBeenCalledWith('ari_user');
});
