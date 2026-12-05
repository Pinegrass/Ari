import React from 'react';
import {act,fireEvent,render,waitFor} from '@testing-library/react-native';
import {Share} from 'react-native';
import ExportScreen from '../ExportScreen';
import type {Transaction} from '../../types';
import {getExportCopy} from '../../i18n/exportCopy';

let mockOwner='u1',mockSession=1,mockCurrency='KWD',mockCountry='KW';
const mockDeliver=jest.fn(),mockReport=jest.fn(),mockSuccess=jest.fn();
let mockTransactions:Transaction[]=[];
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({language:'en',phrase:(text:string)=>text})}));
jest.mock('../../context/AuthContext',()=>({useAuth:()=>({user:{id:mockOwner,country:mockCountry,currency:mockCurrency,countrySetupRequired:false,moneyContract:'currency-v2',currencyMinorUnit:mockCurrency==='JPY'?0:3,reportTimezone:'UTC'}})}));
jest.mock('../../context/DataContext',()=>({useData:()=>({transactions:mockTransactions})}));
jest.mock('../../lib/requestSession',()=>({requestAccountId:()=>mockOwner,requestSessionRevision:()=>mockSession}));
jest.mock('../../lib/accountStorage',()=>({isAccountDeleted:async()=>false}));
jest.mock('../../api/auth',()=>({exportMyData:jest.fn(async()=>({synthetic:true}))}));
jest.mock('../../api/reports',()=>({getPnlReport:()=>mockReport()}));
jest.mock('../../utils/exportFiles',()=>({...jest.requireActual('../../utils/exportFiles'),saveOrShareFile:(...args:unknown[])=>mockDeliver(...args)}));
jest.mock('../../components/ScreenShell',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../components/ui/AnimatedEntry',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../components/ui/Icon',()=>()=>null);
jest.mock('../../hooks/useHaptics',()=>({useHaptics:()=>({light:jest.fn(),success:mockSuccess,error:jest.fn()})}));
const copy=getExportCopy('en');
const row={id:'t1',userId:'u1',amount:1.001,type:'expense',category:'food',date:'2026-12-04',month:'2026-12',description:'Synthetic',createdAt:'2026-12-04T00:00:00Z'} as Transaction;
beforeEach(()=>{jest.clearAllMocks();mockOwner='u1';mockSession=1;mockCurrency='KWD';mockCountry='KW';mockTransactions=[row];mockDeliver.mockResolvedValue('cancelled');});
it('real export screen supplies current-account ISO currency without rounding offline-born rows',async()=>{
  mockTransactions=[{...row,userId:''}];const screen=render(<ExportScreen onBack={()=>{}}/>);
  fireEvent.press(screen.getByRole('button',{name:copy.transactionButton}));
  await waitFor(()=>expect(mockDeliver).toHaveBeenCalled());
  expect(mockDeliver.mock.calls[0][1]).toContain('-1.001,KWD,');expect(mockSuccess).not.toHaveBeenCalled();
});
it('cannot export explicit foreign rows',async()=>{
  mockTransactions=[{...row,userId:'foreign'}];const screen=render(<ExportScreen onBack={()=>{}}/>);
  fireEvent.press(screen.getByRole('button',{name:copy.transactionButton}));
  await waitFor(()=>expect(screen.getByRole('button',{name:copy.transactionButton})).not.toBeDisabled());
  expect(mockDeliver).not.toHaveBeenCalled();
});
it('late report completion after switching account cannot share or deliver old contents',async()=>{
  let resolve!:(value:unknown)=>void;mockReport.mockImplementation(()=>new Promise(done=>{resolve=done;}));
  const screen=render(<ExportScreen onBack={()=>{}}/>);fireEvent.press(screen.getByRole('button',{name:copy.pnlButton}));
  await waitFor(()=>expect(mockReport).toHaveBeenCalled());mockOwner='u2';mockSession++;screen.rerender(<ExportScreen onBack={()=>{}}/>);
  await act(async()=>{resolve({currency:'KWD',months:[{}]});});expect(mockDeliver).not.toHaveBeenCalled();
});
it('fallback share cancellation produces no success signal',async()=>{
  mockDeliver.mockRejectedValue(new Error('synthetic unavailable filesystem'));
  jest.spyOn(Share,'share').mockResolvedValueOnce({action:Share.dismissedAction});
  const screen=render(<ExportScreen onBack={()=>{}}/>);fireEvent.press(screen.getByRole('button',{name:copy.transactionButton}));
  await waitFor(()=>expect(Share.share).toHaveBeenCalled());
  await waitFor(()=>expect(screen.getByRole('button',{name:copy.transactionButton})).not.toBeDisabled());
  expect(mockSuccess).not.toHaveBeenCalled();jest.restoreAllMocks();
});
it('unsupported currency disables formatted CSV but keeps raw owner export available',()=>{
  mockCurrency='BAD';const screen=render(<ExportScreen onBack={()=>{}}/>);
  expect(screen.getByRole('button',{name:copy.transactionButton})).toBeDisabled();
  expect(screen.getByRole('button',{name:copy.pnlButton})).toBeDisabled();
  expect(screen.getByRole('button',{name:copy.accountButton})).not.toBeDisabled();
});
