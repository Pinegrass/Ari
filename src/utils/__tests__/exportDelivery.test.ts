import {Platform, Share} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import {saveOrShareFile} from '../exportFiles';
let mockOwner='u1',mockSession=1;
jest.mock('../../lib/requestSession',()=>({requestAccountId:()=>mockOwner,requestSessionRevision:()=>mockSession}));
jest.mock('../../lib/accountStorage',()=>({isAccountDeleted:async()=>false}));

jest.mock('expo-file-system/legacy',()=>({
  cacheDirectory:'file:///private-cache/',EncodingType:{UTF8:'utf8'},
  StorageAccessFramework:{requestDirectoryPermissionsAsync:jest.fn(),createFileAsync:jest.fn()},
  writeAsStringAsync:jest.fn(),deleteAsync:jest.fn(),
}));
const permission=jest.mocked(FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync);
const create=jest.mocked(FileSystem.StorageAccessFramework.createFileAsync);
const write=jest.mocked(FileSystem.writeAsStringAsync),remove=jest.mocked(FileSystem.deleteAsync);
const originalOS=Platform.OS;
beforeEach(()=>{
  jest.clearAllMocks();Object.defineProperty(Platform,'OS',{configurable:true,value:'android'});
  mockOwner='u1';mockSession=1;
  permission.mockResolvedValue({granted:true,directoryUri:'content://chosen'});create.mockResolvedValue('content://chosen/export');
  write.mockResolvedValue(undefined);remove.mockResolvedValue(undefined);
  jest.spyOn(Share,'share').mockResolvedValue({action:Share.sharedAction});
});
afterEach(()=>{jest.restoreAllMocks();Object.defineProperty(Platform,'OS',{configurable:true,value:originalOS});});
it('directory cancellation neither creates a file nor opens sharing',async()=>{
  permission.mockResolvedValue({granted:false});
  expect(await saveOrShareFile('test.csv','synthetic','text/csv')).toBe('cancelled');
  expect(create).not.toHaveBeenCalled();expect(write).not.toHaveBeenCalled();expect(Share.share).not.toHaveBeenCalled();
});
it('an owner change while choosing a directory cannot write previous-account contents',async()=>{
  let current=true;permission.mockImplementation(async()=>{current=false;return {granted:true,directoryUri:'content://chosen'};});
  await expect(saveOrShareFile('test.csv','synthetic','text/csv',()=>{if(!current)throw new Error('changed');})).rejects.toThrow('changed');
  expect(create).not.toHaveBeenCalled();expect(write).not.toHaveBeenCalled();
});
it('legacy recovery callers receive the same owner fence without an optional callback',async()=>{
  permission.mockImplementation(async()=>{mockOwner='u2';mockSession++;return {granted:true,directoryUri:'content://chosen'};});
  await expect(saveOrShareFile('recovery.csv','unverified synthetic','text/csv')).rejects.toThrow('account');
  expect(write).not.toHaveBeenCalled();expect(create).not.toHaveBeenCalled();
});
it('an owner change during file creation removes the empty artifact without writing',async()=>{
  let current=true;create.mockImplementation(async()=>{current=false;return 'content://chosen/export';});
  await expect(saveOrShareFile('test.csv','synthetic','text/csv',()=>{if(!current)throw new Error('changed');})).rejects.toThrow('changed');
  expect(write).not.toHaveBeenCalled();expect(remove).toHaveBeenCalledWith('content://chosen/export',{idempotent:true});
});
it.each([Share.sharedAction,Share.dismissedAction])('iOS sharing action %s cleans its temporary private file',async action=>{
  Object.defineProperty(Platform,'OS',{configurable:true,value:'ios'});
  jest.mocked(Share.share).mockResolvedValue({action});
  expect(await saveOrShareFile('test.csv','synthetic','text/csv')).toBe(action===Share.dismissedAction?'cancelled':'shared');
  expect(remove).toHaveBeenCalledWith(expect.stringMatching(/^file:\/\/\/private-cache\/ari-u1-\d+-\d+-test.csv$/),{idempotent:true});
});
it('separate share attempts never reuse a temporary contents path',async()=>{
  Object.defineProperty(Platform,'OS',{configurable:true,value:'ios'});
  await Promise.all([saveOrShareFile('test.csv','first synthetic','text/csv'),saveOrShareFile('test.csv','second synthetic','text/csv')]);
  const paths=write.mock.calls.map(call=>call[0]);expect(paths).toHaveLength(2);expect(paths[0]).not.toBe(paths[1]);
});
it('iOS never opens sharing after the account changes during cache writing',async()=>{
  Object.defineProperty(Platform,'OS',{configurable:true,value:'ios'});
  let current=true;write.mockImplementation(async()=>{current=false;});
  await expect(saveOrShareFile('test.csv','synthetic','text/csv',()=>{if(!current)throw new Error('changed');})).rejects.toThrow('changed');
  expect(Share.share).not.toHaveBeenCalled();expect(remove).toHaveBeenCalled();
});
