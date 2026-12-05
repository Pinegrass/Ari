import {getDailyAnalytics,getPnlReport,getCategoryTrend,getPeriodicReport} from '../reports';
import {getDailyHeatmap} from '../analytics';
import {apiRequest} from '../client';
jest.mock('../client',()=>({apiRequest:jest.fn()}));
const pnl=(currency:string,amount:number)=>({currency,currencyMinorUnit:currency==='JPY'?0:3,months:[{month:'2026-12',income:amount,expenses:0,net:amount,savingsRate:100}],totals:{income:amount,expenses:0,net:amount,avgSavingsRate:100},categories:{},incomeBreakdown:{salary:amount},trends:{incomeChange:0,expenseChange:0}});
beforeEach(()=>jest.clearAllMocks());
it.each([['JPY',123],['KWD',1.234]])('preserves exact %s amounts without rounding',async(currency,amount)=>{
 const value=pnl(currency as string,amount as number);jest.mocked(apiRequest).mockResolvedValue(value);
 expect(await getPnlReport(6,currency as string)).toEqual(value);
});
it.each([['JPY',1.23],['KWD',1.2345],['UNKNOWN',1]])('rejects invalid %s units before interpretation',async(currency,amount)=>{
 jest.mocked(apiRequest).mockResolvedValue(pnl(currency as string,amount as number));
 await expect(getPnlReport(6,currency as string)).rejects.toThrow();
});
it.each([getDailyAnalytics,getDailyHeatmap])('rejects missing, mismatched and incorrect exponent daily metadata',async load=>{
 for(const metadata of [{},{currency:'USD'},{currency:'KWD',currencyMinorUnit:2}]){
  jest.mocked(apiRequest).mockResolvedValue({...metadata,month:'2026-12',total:1,max:1,days:{'2026-12-01':1}});
  await expect(load('2026-12','KWD')).rejects.toThrow();
 }
 jest.mocked(apiRequest).mockResolvedValue({currency:'KWD',currencyMinorUnit:3,month:'2026-12',total:1.234,max:1.234,days:{'2026-12-01':1.234}});
 expect((await load('2026-12','KWD')).total).toBe(1.234);
});
it('rejects a conflicting category currency and unsafe periodic data',async()=>{
 jest.mocked(apiRequest).mockResolvedValue({currency:'USD',total:1,average:1,data:[]});
 await expect(getCategoryTrend('food',6,'KWD')).rejects.toThrow();
 jest.mocked(apiRequest).mockResolvedValue({currency:'FUTURE'});
 await expect(getPeriodicReport('weekly','en',undefined,'KWD')).rejects.toThrow();
});
