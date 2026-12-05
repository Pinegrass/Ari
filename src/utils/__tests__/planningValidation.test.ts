import {validatePlanning,normalizePlanningAmount,canonicalPlanningInputs,localizePlanningInputs} from '../planningValidation';
const now=new Date('2026-09-12T12:00:00');
const form={cash:'1000.50',reserve:'0',payday:'2026-09-25',currency:'INR',complete:true,obligations:[{amount:'25.50',dueOn:'2026-09-12'}]};
it('accepts paise and inclusive obligation boundaries',()=>{expect(validatePlanning(form,now)).toEqual({});});
it('rejects missing, negative, excessive precision and impossible dates',()=>{
 expect(validatePlanning({...form,cash:'',reserve:'-1',payday:'2026-09-31',obligations:[{amount:'1.234',dueOn:'2026-02-30'}]},now)).toEqual(expect.objectContaining({cash:expect.any(String),reserve:expect.any(String),payday:expect.any(String),amount0:expect.any(String),dueOn0:expect.any(String)}));
});
it('rejects payday today or beyond 90 days and obligations after payday',()=>{
 expect(validatePlanning({...form,payday:'2026-09-12'},now).payday).toBeTruthy();
 expect(validatePlanning({...form,payday:'2027-01-01'},now).payday).toBeTruthy();
 expect(validatePlanning({...form,obligations:[{amount:'1',dueOn:'2026-09-26'}]},now).dueOn0).toBeTruthy();
});

it.each([['JPY','100',true],['JPY','100.1',false],['KWD','1.234',true],['KWD','1.2345',false],['USD','1.23',true],['FUTURE','1',false]])('uses %s exact minor units for %s',(currency,cash,valid)=>{
 expect(!validatePlanning({...form,currency,cash,reserve:'0',obligations:[]},now).cash).toBe(valid);
});
it('normalizes comma and Arabic drafts once, never guessing grouping',()=>{
 expect(normalizePlanningAmount('1,234','KWD','fr-FR')).toBe('1.234');
 expect(normalizePlanningAmount('1.234','KWD','fr-FR')).toBeNull();
 expect(normalizePlanningAmount('١٫٢٣٤','KWD','ar-KW')).toBe('1.234');
 expect(normalizePlanningAmount('٠٫٠٠٠','KWD','ar-KW')).toBe('0');
 expect(normalizePlanningAmount('1,2345','KWD','fr-FR')).toBeNull();
 const canonical={...form,currency:'KWD',cash:'1.234',reserve:'0',obligations:[]};
 const draft=localizePlanningInputs(canonical,'fr-FR');
 expect(draft.cash).toBe('1,234');expect(canonicalPlanningInputs(draft,'fr-FR')).toEqual(canonical);
 expect(draft.cash).toBe('1,234');
});
it('uses the account day and 90 calendar days, rather than the host day',()=>{
 const instant=new Date('2026-09-12T00:30:00Z');
 const candidate={...form,payday:'2026-09-12',obligations:[{amount:'1',dueOn:'2026-09-11'}]};
 expect(validatePlanning(candidate,instant,'America/Los_Angeles')).toEqual({});
 expect(validatePlanning(candidate,instant,'Asia/Tokyo').payday).toBeTruthy();
 expect(validatePlanning({...candidate,payday:'2026-12-10',obligations:[]},instant,'America/Los_Angeles').payday).toBeUndefined();
 expect(validatePlanning({...candidate,payday:'2026-12-11',obligations:[]},instant,'America/Los_Angeles').payday).toBeTruthy();
});
