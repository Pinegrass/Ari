import {decimalSeparator,fromMinorUnits,parseLocalizedMoneyInput,splitMoneyEqually,toMinorUnits} from '../moneyUnits';

describe('currency minor-unit arithmetic',()=>{
  it.each([[0,'123',123],[2,'12.34',1234],[3,'12.345',12345],[4,'1.2345',12345]])('preserves exact scale %s',(scale,text,units)=>{
    expect(toMinorUnits(text as string,scale as number)).toBe(units);
    expect(fromMinorUnits(units as number,scale as number)).toBe(Number(text));
  });
  it.each([[0,'1.1'],[2,'1.001'],[3,'1.0001'],[4,'1.00001'],[2,'1e3'],[2,'Infinity'],[2,'1,000'],[5,'1'],[2,'900719925474099.99']])('rejects excess or unsafe input %s %s',(scale,text)=>expect(toMinorUnits(text as string,scale as number)).toBeNull());
  it('keeps signed calculation units distinct from positive entry validation',()=>{
    expect(toMinorUnits('-0.001',3)).toBe(-1);
    expect(parseLocalizedMoneyInput('-0.001',3,'en-US')).toBeNull();
    expect(parseLocalizedMoneyInput('0',0,'en-US')).toBeNull();
  });
  it('uses the selected locale decimal separator and native digits without guessing grouping',()=>{
    expect(parseLocalizedMoneyInput('12,34',2,'fr-FR')).toBe(12.34);
    expect(parseLocalizedMoneyInput('12,345',3,'pt-BR')).toBe(12.345);
    expect(parseLocalizedMoneyInput('١٢٫٣٤٥',3,'ar-KW')).toBe(12.345);
    expect(parseLocalizedMoneyInput('१२.३४',2,'hi-IN')).toBe(12.34);
    expect(parseLocalizedMoneyInput('1,000',2,'en-US')).toBeNull();
    expect(parseLocalizedMoneyInput('1.000,00',2,'fr-FR')).toBeNull();
    expect(parseLocalizedMoneyInput('1.000',3,'fr-FR')).toBeNull();
    expect(decimalSeparator('en-US')).toBe('.');
  });
  it.each([[0,10,3],[2,0.01,3],[2,10,3],[3,0.001,3],[3,10.005,4]])('conserves every unit for scale %s',(scale,amount,count)=>{
    const parts=splitMoneyEqually(amount,count,scale);
    const units=parts.map(part=>toMinorUnits(part,scale)!);
    expect(units.reduce((sum,value)=>sum+value,0)).toBe(toMinorUnits(amount,scale));
    expect(Math.max(...units)-Math.min(...units)).toBeLessThanOrEqual(1);
  });
});
