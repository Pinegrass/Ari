/* eslint-disable @typescript-eslint/no-require-imports -- Isolate native dependencies. */
import React from 'react';
import {render,waitFor} from '@testing-library/react-native';
import BudgetPlannerScreen from '../accountant/BudgetPlannerScreen';
import PnlReportScreen from '../accountant/PnlReportScreen';
import DailyHeatmapScreen from '../DailyHeatmapScreen';
import * as budgets from '../../api/budgets';
import * as reports from '../../api/reports';
import * as analytics from '../../api/analytics';
let mockCurrency='KWD';
let mockTimezone='America/Los_Angeles';
jest.mock('../../api/budgets',()=>({getBudgets:jest.fn(),getOverallBudget:jest.fn()}));
jest.mock('../../api/reports',()=>({...jest.requireActual('../../api/reports'),getPnlReport:jest.fn()}));
jest.mock('../../api/analytics',()=>({...jest.requireActual('../../api/analytics'),getDailyHeatmap:jest.fn(),getStreakDays:jest.fn()}));
jest.mock('../../lib/offlineCache',()=>({cacheScope:()=>({ownerId:'owner',revision:1}),isCacheScopeCurrent:()=>true}));
jest.mock('../../lib/streaks',()=>({computeStreaks:jest.fn(),writeStreakCache:jest.fn()}));
jest.mock('../../context/DataContext',()=>({useData:()=>({saveBudget:jest.fn(),deleteBudget:jest.fn(),saveOverallBudget:jest.fn()})}));
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({language:'en',phrase:(value:string)=>value})}));
jest.mock('../../context/PrivacyContext',()=>({usePrivacy:()=>({isPrivate:false,formatAmount:(value:number)=>`${mockCurrency} ${value}`})}));
jest.mock('../../hooks/useLocale',()=>({useLocale:()=>({locale:{currency:mockCurrency,localeTag:'en-US',timezone:mockTimezone,symbol:'KD',minorUnit:3,usesDecimalAmounts:true}})}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})}));
jest.mock('../../components/ScreenShell',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../components/ui/AnimatedEntry',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../components/CategoryPicker',()=>()=>null);
jest.mock('../../components/DeleteConfirmSheet',()=>()=>null);
jest.mock('../../components/ui/Icon',()=>({__esModule:true,default:()=>null,CATEGORY_ICONS:{}}));
jest.mock('../../hooks/useHaptics',()=>({useHaptics:()=>({light:jest.fn(),medium:jest.fn(),success:jest.fn(),error:jest.fn()})}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({goBack:jest.fn()}),useFocusEffect:(effect:()=>void)=>require('react').useEffect(effect,[effect])}));
const daily={currency:'KWD',currencyMinorUnit:3,month:'2026-11',total:1.234,max:1.234,days:{'2026-11-01':1.234}};
const pnl={currency:'KWD',currencyMinorUnit:3,months:[{month:'2026-11',income:1.234,expenses:0,net:1.234,savingsRate:100}],totals:{income:1.234,expenses:0,net:1.234,avgSavingsRate:100},categories:{},incomeBreakdown:{salary:1.234},trends:{incomeChange:0,expenseChange:0}};
beforeEach(()=>{jest.clearAllMocks();mockCurrency='KWD';mockTimezone='America/Los_Angeles';(analytics.getStreakDays as jest.Mock).mockRejectedValue(new Error('offline'));});
it('requests account month and preserves three-decimal daily cells and date-only labels',async()=>{
 jest.useFakeTimers({now:new Date('2026-12-01T00:30:00Z')});
 try{
  (analytics.getDailyHeatmap as jest.Mock).mockResolvedValue(daily);
  const screen=render(<DailyHeatmapScreen/>);
  await waitFor(()=>expect(analytics.getDailyHeatmap).toHaveBeenCalledWith('2026-11','KWD'));
  await waitFor(()=>expect(screen.getByText('1.234')).toBeTruthy());
  expect(screen.getByLabelText('2026-11-01: KWD 1.234')).toBeTruthy();
 }finally{jest.useRealTimers();}
});
it('does not display a daily total from another currency',async()=>{
 (analytics.getDailyHeatmap as jest.Mock).mockResolvedValue({...daily,currency:'USD'});
 const screen=render(<DailyHeatmapScreen/>);
 await waitFor(()=>expect(screen.getByText("Couldn't load heatmap.")).toBeTruthy());
 expect(screen.queryByText('KWD 1.234')).toBeNull();
});
it('shows exact PnL amounts and rejects another denomination before summaries',async()=>{
 (reports.getPnlReport as jest.Mock).mockResolvedValue({...pnl,currency:'USD'});
 const screen=render(<PnlReportScreen/>);
 await waitFor(()=>expect(screen.getByText('Could not load report.')).toBeTruthy());
 expect(screen.queryByText('KWD 1.234')).toBeNull();
});
it('renders all three PnL decimals in the account denomination',async()=>{
 (reports.getPnlReport as jest.Mock).mockResolvedValue(pnl);
 const screen=render(<PnlReportScreen/>);
 await waitFor(()=>expect(screen.getAllByText('KWD 1.234').length).toBeGreaterThan(0));
 expect(reports.getPnlReport).toHaveBeenCalledWith(6,'KWD');
});
it('requests account budget month and hides a conflicting budget response',async()=>{
 jest.useFakeTimers({now:new Date('2026-12-01T00:30:00Z')});
 try{
  (budgets.getBudgets as jest.Mock).mockResolvedValue([]);
  (budgets.getOverallBudget as jest.Mock).mockResolvedValue({currency:'USD',currencyMinorUnit:2,spent:1.23,limit:5});
  const screen=render(<BudgetPlannerScreen/>);
  await waitFor(()=>expect(budgets.getBudgets).toHaveBeenCalledWith('2026-11'));
  await waitFor(()=>expect(screen.getByText('Could not load budgets.')).toBeTruthy());
  expect(screen.queryByText('KWD 1.23')).toBeNull();
 }finally{jest.useRealTimers();}
});
