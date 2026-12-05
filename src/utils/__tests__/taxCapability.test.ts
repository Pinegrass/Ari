import {getTaxEngine,hasDedicatedTaxEngine,getSupportedTaxCountries} from '../taxCalculator';
import {isTaxEstimatorAvailable} from '../taxCapability';
import {taxAvailabilityCopy} from '../../i18n/taxAvailabilityCopy';
import {languages} from '../../i18n/languages';

const input={annualSalary:100_000,freelanceIncome:20_000,otherIncome:0,retirementContributions:0,otherDeductions:0,rentPaid:0};

describe('release tax availability',()=>{
  it.each(['IN','US','GB','AU','us','BR','GLOBAL','',null,undefined])('does not expose unreviewed estimates for %s',country=>{
    expect(isTaxEstimatorAvailable(country)).toBe(false);
    expect(hasDedicatedTaxEngine(country)).toBe(false);
    const before={...input};const engine=getTaxEngine(country);
    expect(()=>engine.calculate(input)).toThrow(/unavailable/);
    if(engine.compare)expect(()=>engine.compare!(input)).toThrow(/unavailable/);
    expect(input).toEqual(before);
  });
});

it('advertises no available tax countries',()=>expect(getSupportedTaxCountries()).toEqual([]));
it('provides a clear preservation notice in each app language',()=>{
  for(const language of Object.keys(languages) as (keyof typeof languages)[]){
    const notice=taxAvailabilityCopy(language);expect(notice.title.length).toBeGreaterThan(8);expect(notice.body.length).toBeGreaterThan(80);
  }
});
