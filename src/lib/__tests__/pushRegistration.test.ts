import {getExpoPushToken} from '../push';
import {registerPushToken} from '../../api/push';
import {saveNotificationPreferences,type NotificationPreferences} from '../../api/notificationPreferences';
import {restorePushRegistration,persistNotificationPreferences} from '../pushRegistration';
import {observeRequestAccount,resetRequestSession} from '../requestSession';
jest.mock('../push',()=>({getExpoPushToken:jest.fn()}));
jest.mock('../../api/push',()=>({registerPushToken:jest.fn()}));
jest.mock('../../api/notificationPreferences',()=>({saveNotificationPreferences:jest.fn()}));
const prefs:NotificationPreferences={push:true,inApp:true,categories:{reports:true,spending:true,bills:true,habit:true},maxPerWeek:3,quietStart:22,quietEnd:8,timezone:'UTC',language:'en'};
beforeEach(()=>{
 jest.resetAllMocks();resetRequestSession();observeRequestAccount('owner-a');
 jest.mocked(getExpoPushToken).mockResolvedValue('ExponentPushToken[fixture]');
 jest.mocked(registerPushToken).mockResolvedValue({ok:true});
 jest.mocked(saveNotificationPreferences).mockImplementation(async value=>value);
});
test('login never prompts and respects a saved push opt-out',async()=>{
 await restorePushRegistration('owner-a',false);
 expect(getExpoPushToken).not.toHaveBeenCalled();
 await restorePushRegistration('owner-a',true);
 expect(getExpoPushToken).toHaveBeenCalledWith({requestPermission:false});
 expect(registerPushToken).toHaveBeenCalledTimes(1);
});
test('explicit push Save requests permission and registers the current owner token',async()=>{
 expect(await persistNotificationPreferences(prefs)).toEqual(prefs);
 expect(getExpoPushToken).toHaveBeenCalledWith({requestPermission:true});
 expect(saveNotificationPreferences).toHaveBeenCalledWith(prefs);
 expect(registerPushToken).toHaveBeenCalledWith('ExponentPushToken[fixture]');
});
test('denied permission does not save a misleading enabled state',async()=>{
 jest.mocked(getExpoPushToken).mockResolvedValue(null);
 await expect(persistNotificationPreferences(prefs)).rejects.toThrow('Enable device');
 expect(saveNotificationPreferences).not.toHaveBeenCalled();
 expect(registerPushToken).not.toHaveBeenCalled();
});
test('turning push off never asks for OS permission',async()=>{
 await persistNotificationPreferences({...prefs,push:false});
 expect(getExpoPushToken).not.toHaveBeenCalled();
 expect(registerPushToken).not.toHaveBeenCalled();
 expect(saveNotificationPreferences).toHaveBeenCalledWith({...prefs,push:false});
});
test('account switch during permission cannot save or register into the next account',async()=>{
 jest.mocked(getExpoPushToken).mockImplementation(async()=>{observeRequestAccount('owner-b');return 'old-owner-token';});
 await expect(persistNotificationPreferences(prefs)).rejects.toThrow('Account changed');
 expect(saveNotificationPreferences).not.toHaveBeenCalled();
 expect(registerPushToken).not.toHaveBeenCalled();
});
test('account switch during silent restoration cannot register the previous token',async()=>{
 jest.mocked(getExpoPushToken).mockImplementation(async()=>{observeRequestAccount('owner-b');return 'old-owner-token';});
 await restorePushRegistration('owner-a',true);
 expect(registerPushToken).not.toHaveBeenCalled();
});
