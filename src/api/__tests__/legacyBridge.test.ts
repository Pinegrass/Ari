import {apiRequest} from '../client';
import {contributeToGoal,getSavingsGoals,updateSavingsGoal} from '../savingsGoals';
import {parseExpenseAI} from '../parse';
import {chatWithTomo,getNudge,getInsights} from '../tomo';
import {login,exportMyData} from '../auth';
import {addTransaction,getTransactions} from '../transactions';
import {LegacyUpgradeRequiredError,requiresLegacySetup,legacyGoalCurrencyKnown} from '../../lib/legacyUpgrade';
jest.mock('../client',()=>({apiRequest:jest.fn().mockResolvedValue({})}));
beforeEach(()=>jest.clearAllMocks());
it('blocks every unsupported amount-only goal and provider request before network',async()=>{
 await expect(contributeToGoal('goal',50)).rejects.toBeInstanceOf(LegacyUpgradeRequiredError);
 await expect(updateSavingsGoal('goal',{currentAmount:50})).rejects.toBeInstanceOf(LegacyUpgradeRequiredError);
 await expect(parseExpenseAI('Private input')).rejects.toBeInstanceOf(LegacyUpgradeRequiredError);
 await expect(chatWithTomo('Unsent message',[])).rejects.toBeInstanceOf(LegacyUpgradeRequiredError);
 expect(apiRequest).not.toHaveBeenCalled();
});
it('keeps compatible goal reads/target edits, deterministic reads, existing login and owner export requests',async()=>{
 await getSavingsGoals();await updateSavingsGoal('goal',{name:'Saved name',targetAmount:100});await getNudge();await getInsights();await login('fixture@example.test','not-a-real-password');await exportMyData();
 expect((apiRequest as jest.Mock).mock.calls.map(call=>call[0])).toEqual(['/savings-goals','/savings-goals/goal','/tomo/nudge','/insights','/auth/login','/auth/export']);
});
it('keeps the original ledger request identity/body without inventing a new operation protocol',async()=>{
 const captured={id:'original-id',type:'expense',amount:12.5,category:'food',description:'Pending',note:'',date:'2026-12-05'};
 await addTransaction(captured);await getTransactions('2026-12');expect(apiRequest).toHaveBeenNthCalledWith(1,'/transactions',{method:'POST',body:JSON.stringify(captured)});
});
it.each([undefined,null,{}, {countrySetupRequired:false},{countrySetupRequired:'true'}])('does not reinterpret cached or missing setup flags: %j',profile=>{expect(requiresLegacySetup(profile)).toBe(false);});
it('blocks only an explicit setup-required profile and never infers historical goal currency',()=>{
 expect(requiresLegacySetup({countrySetupRequired:true})).toBe(true);
 expect(legacyGoalCurrencyKnown({currency:'USD'},'USD')).toBe(true);expect(legacyGoalCurrencyKnown({},'USD')).toBe(false);expect(legacyGoalCurrencyKnown({currency:null},'USD')).toBe(false);expect(legacyGoalCurrencyKnown({currency:'GBP'},'USD')).toBe(false);expect(legacyGoalCurrencyKnown({currency:'KWD'},'KWD')).toBe(false);
});
