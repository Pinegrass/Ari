import { getPeriodicReport, type PeriodicReport } from '../reports';
import { apiRequest } from '../client';
import { toMinorUnits } from '../../utils/moneyUnits';
import { assertMoneyValues } from '../../utils/reportMoney';

jest.mock('../client',()=>({apiRequest:jest.fn()}));

function report(currency:string,exponent:number,amount:string):PeriodicReport {
  return {
    currency,currencyMinorUnit:exponent,reportTimezone:'America/New_York',
    period:'monthly',label:'December',start:'2026-12-01',end:'2026-12-31',highlight:'',
    totals:{income:Number(amount),expenses:0,net:Number(amount),savingsRate:100,transactionCount:1},
    comparison:{expensesChange:null,incomeChange:null,previousExpenses:0,previousIncome:0},
    categories:[],timeline:[{date:'2026-12-05',label:'Sat',income:Number(amount),expenses:0}],goals:[],
    provenance:{revision:'owned-original-evidence-revision',groups:{current:{start:'2026-12-01',end:'2026-12-31',entries:[{
      id:'fixture-entry',date:'2026-12-05',amount,type:'income',category:'salary',description:'synthetic',note:'',updatedAt:null,
    }]}}},
    planningOutlook:{status:'ready',payday:'2026-12-10',obligations:[{amount,dueOn:'2026-12-09'}]},
  };
}

it.each([['USD',2,'200.5000'],['INR',2,'19.9900'],['JPY',0,'123.0000'],['KWD',3,'1.0010']])(
  'accepts exact %s DB-scale evidence without changing its string or revision',async(currency,exponent,amount)=>{
    const value=report(currency as string,exponent as number,amount as string);
    const original=JSON.stringify(value);
    jest.mocked(apiRequest).mockResolvedValue(value);
    expect(await getPeriodicReport('monthly','en',undefined,currency as string)).toBe(value);
    expect(JSON.stringify(value)).toBe(original);
  });

it.each([['USD',2,'200.5001'],['JPY',0,'123.0001'],['KWD',3,'1.0011']])(
  'rejects nonzero excess precision in %s evidence instead of rounding',async(currency,exponent,amount)=>{
    const value=report(currency as string,exponent as number,amount as string);
    // Isolate provenance/confirmed obligations from already strict numeric totals.
    value.totals.income=value.totals.net=1;value.timeline=[];
    jest.mocked(apiRequest).mockResolvedValue(value);
    await expect(getPeriodicReport('monthly','en',undefined,currency as string)).rejects.toThrow('precision');
  });

it('preserves strict input rejection and unknown-currency fences',async()=>{
  expect(toMinorUnits('200.5000',2)).toBeNull();
  jest.mocked(apiRequest).mockResolvedValue(report('FUTURE',2,'200.5000'));
  await expect(getPeriodicReport('monthly','en',undefined,'FUTURE')).rejects.toThrow();
});

it.each(['1.2.0000','1,000.0000','NaN','Infinity','1e2','', '9007199254740992.0000'])(
  'rejects malformed or unsafe evidence %s',value=>{
    expect(()=>assertMoneyValues([value],'USD')).toThrow('precision');
  });

it.each(['0.0000','-0.0000','-19.9900',' 200.5000 '])('accepts exact signed/zero evidence %s',value=>{
  expect(()=>assertMoneyValues([value],'USD')).not.toThrow();
});
