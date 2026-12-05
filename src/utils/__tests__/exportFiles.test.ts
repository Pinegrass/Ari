import type { PnlReport, Transaction } from '../../types';
import { buildLegacyRecoveryCsv, buildPnlCsv, buildTransactionsCsv } from '../exportFiles';

it('labels legacy denomination as unverified and neutralizes export formulas', () => {
  const csv = buildLegacyRecoveryCsv([{
    id: 'local-1', date: '2026-10-02', type: 'expense', category: '@custom',
    description: '=HYPERLINK("bad")', amount: 500, note: '+1+1',
  }]);
  expect(csv).toContain('Currency status');
  expect(csv).toContain('Unverified legacy denomination');
  expect(csv).toContain('"\'=HYPERLINK(""bad"")"');
  expect(csv).toContain('"\'@custom"');
  expect(csv).toContain('"\'+1+1"');
});

const transaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 't1',
  userId: 'u1',
  amount: 500,
  type: 'expense',
  category: 'food',
  description: 'Lunch',
  note: '',
  date: '2026-08-21',
  month: '2026-08',
  createdAt: '2026-08-21T10:00:00Z',
  ...overrides,
});

const scope = {ownerId:'u1',currency:'INR',accountVerified:true as const};
describe('buildTransactionsCsv', () => {
  it('uses accounting signs and escapes commas and quotes', () => {
    const csv = buildTransactionsCsv([
      transaction({ description: 'Cafe "Leela", Bengaluru', note: 'split, with "team"' }),
      transaction({ id: 't2', type: 'income', amount: 900, category: 'salary' }),
    ], scope);
    expect(csv).toContain(',-500.00,INR,');
    expect(csv).toContain(',900.00,INR,');
    expect(csv).toContain('"Cafe ""Leela"", Bengaluru"');
    expect(csv).toContain('"split, with ""team"""');
  });

  it('neutralizes spreadsheet formulas in user-controlled cells', () => {
    const csv = buildTransactionsCsv([
      transaction({
        category: '@custom' as Transaction['category'],
        description: '=HYPERLINK("bad")',
        note: '+1+1',
      }),
    ], scope);
    expect(csv).toContain('"\'@custom"');
    expect(csv).toContain('"\'=HYPERLINK(""bad"")"');
    expect(csv).toContain('"\'+1+1"');
  });
});

const report: PnlReport = {
  months: [
    { month: '2026-07', income: 80000, expenses: 45000, net: 35000, savingsRate: 43.75 },
    { month: '2026-08', income: 82000, expenses: 50000, net: 32000, savingsRate: 39.02 },
  ],
  categories: { food: 20000, transport: 5000, housing: 25000 },
  incomeBreakdown: { salary: 150000, freelance: 12000 },
  totals: { income: 162000, expenses: 95000, net: 67000, avgSavingsRate: 41.36 },
  trends: { expenseChange: 11.1, incomeChange: 2.5 },
};

describe('buildPnlCsv', () => {
  it('renders monthly totals and sorted breakdowns', () => {
    const csv = buildPnlCsv({...report,currency:'INR'},scope);
    expect(csv).toContain('"2026-07",80000.00,-45000.00,35000.00,43.75,INR');
    expect(csv).toContain('Total,162000.00,-95000.00,67000.00,41.36,INR');
    expect(csv.indexOf('"housing",-25000.00,INR')).toBeLessThan(csv.indexOf('"food",-20000.00,INR'));
    expect(csv).toContain('Income Source,Amount');
  });
});

describe('worldwide currency and owner CSV acceptance', () => {
  it.each([['JPY',123,'-123'],['KWD',1.001,'-1.001'],['GBP',19.99,'-19.99']])(
    'exports %s with exact canonical numeric cells', (currency,amount,cell) => {
      const csv=buildTransactionsCsv([transaction({amount})],{...scope,currency});
      expect(csv).toContain(`${cell},${currency},`);
      expect(csv.split('\n')[0]).toContain('Amount,Currency');
    });
  it('accepts account-verified offline rows and rejects explicit foreign ownership', () => {
    expect(buildTransactionsCsv([transaction({userId:''})],scope)).toContain('INR');
    expect(()=>buildTransactionsCsv([transaction({userId:'foreign'})],scope)).toThrow('account');
    expect(()=>buildTransactionsCsv([transaction()],{...scope,accountVerified:false as unknown as true})).toThrow('scope');
  });
  it.each([['JPY',1.01],['KWD',1.0001],['BAD',1],['GBP',NaN]])('rejects %s invalid monetary values', (currency,amount) => {
    expect(()=>buildTransactionsCsv([transaction({amount})],{...scope,currency})).toThrow();
  });
  it('does not infer report currency and labels every P&L monetary breakdown', () => {
    expect(()=>buildPnlCsv(report,scope)).toThrow('currency');
    expect(()=>buildPnlCsv({...report,currency:'USD'},scope)).toThrow('currency');
    const csv=buildPnlCsv({...report,currency:'KWD'}, {...scope,currency:'KWD'});
    for (const line of csv.split('\n').filter(Boolean)) {
      expect(line.endsWith('KWD') || line.endsWith('Currency')).toBe(true);
    }
    expect(csv).toContain('"salary",150000.000,KWD');
  });
  it('neutralizes dates and report month cells as well as category formulas', () => {
    expect(buildTransactionsCsv([transaction({date:'=1+1'})],scope)).toContain('"\'=1+1"');
    const csv=buildPnlCsv({...report,currency:'INR',months:[{...report.months[0],month:'@formula'}]},scope);
    expect(csv).toContain('"\'@formula"');
  });
});
