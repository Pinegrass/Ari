import {calculatePublicTool, emptyToolFields} from '../publicMoneyTools';
import {parseLocalizedMoneyInput, toMinorUnits} from '../moneyUnits';

it('permits explicit zero only for callers that request it',()=>{
  expect(parseLocalizedMoneyInput('0',2,'en')).toBeNull();
  expect(parseLocalizedMoneyInput('0.00',2,'en',{allowZero:true})).toBe(0);
  expect(parseLocalizedMoneyInput('-1',2,'en',{allowZero:true})).toBeNull();
  expect(parseLocalizedMoneyInput('0.001',2,'en',{allowZero:true})).toBeNull();
});
it('calculates a budget shortfall without discarding its sign',()=>{
  expect(calculatePublicTool('budget',{...emptyToolFields(),income:'1150.10',expenses:'1200.55'},'USD','en'))
    .toEqual({kind:'budget',amount:-50.45});
  expect(calculatePublicTool('budget',{...emptyToolFields(),income:'0',expenses:'2'},'USD','en'))
    .toEqual({kind:'budget',amount:-2});
});
it('honours French decimal input and zero/three-place currencies',()=>{
  expect(calculatePublicTool('budget',{...emptyToolFields(),income:'10,50',expenses:'4,25'},'EUR','fr'))
    .toEqual({kind:'budget',amount:6.25});
  expect(calculatePublicTool('budget',{...emptyToolFields(),income:'10.001',expenses:'9.999'},'KWD','en'))
    .toEqual({kind:'budget',amount:0.002});
  expect(calculatePublicTool('budget',{...emptyToolFields(),income:'10.1',expenses:'1'},'JPY','en')).toBeNull();
});
it('rounds the goal timeline upwards and handles an already-reached goal',()=>{
  expect(calculatePublicTool('savings',{...emptyToolFields(),target:'100',saved:'25',monthly:'30'},'USD','en'))
    .toEqual({kind:'savings',months:3});
  expect(calculatePublicTool('savings',{...emptyToolFields(),target:'100',saved:'100',monthly:'0'},'USD','en'))
    .toEqual({kind:'savings',months:0});
  expect(calculatePublicTool('savings',{...emptyToolFields(),target:'100',saved:'0',monthly:'0'},'USD','en')).toBeNull();
});
it.each([['JPY','100',3,0],['KWD','0.005',3,3],['USD','0.01',100,2]] as const)('conserves every minor unit when splitting %s', (currency,total,people,precision)=>{
  const result=calculatePublicTool('split',{...emptyToolFields(),total,people:String(people)},currency,'en');
  expect(result?.kind).toBe('split');
  if(result?.kind!=='split')throw new Error('Missing split');
  expect(result.shares.reduce((sum,row)=>sum+row.count,0)).toBe(people);
  expect(result.shares.reduce((sum,row)=>sum+toMinorUnits(row.amount,precision)!*row.count,0)).toBe(toMinorUnits(total,precision));
});
it('accepts Arabic numerals and rejects unsafe or ambiguous inputs',()=>{
  const format=(value:number)=>new Intl.NumberFormat('ar',{useGrouping:false,maximumFractionDigits:3}).format(value);
  expect(calculatePublicTool('split',{...emptyToolFields(),total:format(12.345),people:'٣'},'KWD','ar')?.kind).toBe('split');
  for(const people of ['0','2.5','101','Infinity'])expect(calculatePublicTool('split',{...emptyToolFields(),total:'12',people},'USD','en')).toBeNull();
  for(const income of ['','NaN','1,000','-1','999999999999999999999'])expect(calculatePublicTool('budget',{...emptyToolFields(),income,expenses:'0'},'USD','en')).toBeNull();
  expect(calculatePublicTool('budget',{...emptyToolFields(),income:'1',expenses:'0'},'ZZZ','en')).toBeNull();
});
