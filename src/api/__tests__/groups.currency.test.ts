import {apiRequest} from '../client';
import {getGroupDetail,listGroups,getBalances,listSharedExpenses,logSharedExpense,confirmGroupCurrency,settleSplit,confirmUpiSettlement} from '../groups';
import {GroupCurrencyUnavailable} from '../../utils/groupCurrency';
jest.mock('../client',()=>({apiRequest:jest.fn()}));
const call=apiRequest as jest.Mock;
const payload={id:'captured-draft',currency:'KWD',amount:1.001,description:'Synthetic split',category:'other',date:'2026-12-04',splits:[{userId:'a',amount:0.501},{userId:'b',amount:0.5}]};
const expense={...payload,groupId:'g',paidBy:'a',createdAt:'2026-12-04',splits:payload.splits.map((split,index)=>({id:`s${index}`,owedBy:split.userId,amount:split.amount,settledAt:null,settlementMethod:null}))};
beforeEach(()=>call.mockReset());

it('rejects an unknown future recorded currency before returning group data',async()=>{
  call.mockResolvedValue({id:'g',currency:'ZZZ'});await expect(getGroupDetail('g')).rejects.toBeInstanceOf(GroupCurrencyUnavailable);
  call.mockResolvedValue({groups:[{id:'g',currency:'ZZZ'}]});await expect(listGroups()).rejects.toBeInstanceOf(GroupCurrencyUnavailable);
});
it('accepts three-place group balances independently of the account profile',async()=>{
  const response={currency:'KWD',nets:[{user:{id:'a'},net:-1.001}],pairs:[{amount:1.001}]};call.mockResolvedValue(response);
  await expect(getBalances('g')).resolves.toEqual(response);
});
it.each([['JPY',0.1],['KWD',0.0001],['ZZZ',1]])('rejects unsafe balance precision for %s',async(currency,net)=>{
  call.mockResolvedValue({currency,nets:[{net}],pairs:[]});await expect(getBalances('g')).rejects.toBeInstanceOf(GroupCurrencyUnavailable);
});
it('validates every returned expense before exposing its amount',async()=>{
  call.mockResolvedValue({expenses:[expense]});await expect(listSharedExpenses('g')).resolves.toEqual({expenses:[expense]});
  call.mockResolvedValue({expenses:[{...expense,amount:1.0001}]});await expect(listSharedExpenses('g')).rejects.toBeInstanceOf(GroupCurrencyUnavailable);
});
it('posts exact three-place splits and keeps the captured draft unchanged on retry',async()=>{
  const before=JSON.stringify(payload);call.mockRejectedValueOnce(new Error('lost reply')).mockResolvedValueOnce(expense);
  await expect(logSharedExpense('g',payload)).rejects.toThrow('lost reply');await expect(logSharedExpense('g',payload)).resolves.toEqual(expense);
  expect(call.mock.calls[0]).toEqual(call.mock.calls[1]);expect(JSON.stringify(payload)).toBe(before);
  expect(JSON.parse(call.mock.calls[0][1].body).splits).toEqual([{userId:'a',amount:0.501},{userId:'b',amount:0.5}]);
});
it.each([
  {...payload,currency:'ZZZ'},
  {...payload,amount:1.0001},
  {...payload,splits:[{userId:'a',amount:0.5},{userId:'b',amount:0.5}]},
  {...payload,splits:[{userId:'a',amount:0.501},{userId:'a',amount:0.5}]},
])('never sends an unsupported or non-conserving split',async invalid=>{
  await expect(logSharedExpense('g',invalid)).rejects.toBeInstanceOf(GroupCurrencyUnavailable);expect(call).not.toHaveBeenCalled();
});
it('sends a zero-decimal split with a zero share without adding phantom minor units',async()=>{
  const draft={...payload,currency:'JPY',amount:1,splits:[{userId:'a',amount:1},{userId:'b',amount:0}]};
  call.mockResolvedValue({...expense,currency:'JPY',amount:1,splits:[{...expense.splits[0],amount:1},{...expense.splits[1],amount:0}]});
  await logSharedExpense('g',draft);expect(JSON.parse(call.mock.calls[0][1].body).splits).toEqual(draft.splits);
});
it('requires acknowledgement of the same immutable group currency',async()=>{
  call.mockResolvedValue({currency:'KWD',amountsConverted:false});await confirmGroupCurrency('g','KWD');
  expect(JSON.parse(call.mock.calls[0][1].body)).toEqual({currency:'KWD',confirmExistingAmounts:true});
  call.mockResolvedValue({currency:'USD',amountsConverted:false});await expect(confirmGroupCurrency('g','KWD')).rejects.toBeInstanceOf(GroupCurrencyUnavailable);
});
it('never starts or confirms a non-INR UPI payment',async()=>{
  await expect(settleSplit('g','s','upi','KWD')).rejects.toBeInstanceOf(GroupCurrencyUnavailable);
  await expect(confirmUpiSettlement('g','s','JPY')).rejects.toBeInstanceOf(GroupCurrencyUnavailable);expect(call).not.toHaveBeenCalled();
});
