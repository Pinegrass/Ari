import {currencyMinorUnit, getCurrencyMetadata} from './globalLocales';
import {fromMinorUnits, parseLocalizedMoneyInput, splitMoneyEqually, toMinorUnits} from './moneyUnits';

export type PublicTool = 'budget' | 'savings' | 'split';
export type PublicToolFields = Record<'income' | 'expenses' | 'target' | 'saved' | 'monthly' | 'total' | 'people', string>;
export const emptyToolFields = (): PublicToolFields => ({income:'', expenses:'', target:'', saved:'', monthly:'', total:'', people:''});
export type PublicToolResult =
  | {kind: 'budget'; amount: number}
  | {kind: 'savings'; months: number}
  | {kind: 'split'; shares: {amount: number; count: number}[]};

/** Account-free, in-memory arithmetic. Never reads or writes a user's ledger. */
export function calculatePublicTool(tool: PublicTool, fields: PublicToolFields, currency: string, language: string): PublicToolResult | null {
  if (!getCurrencyMetadata(currency)) return null;
  const precision = currencyMinorUnit(currency);
  const units = (value: string) => {
    const amount = parseLocalizedMoneyInput(value, precision, language, {allowZero:true});
    const minor = amount === null ? null : toMinorUnits(amount, precision);
    return minor !== null && minor <= 1_000_000_000_000 ? minor : null;
  };
  if (tool === 'budget') {
    const income = units(fields.income), expenses = units(fields.expenses);
    return income === null || expenses === null ? null : {kind:'budget', amount:fromMinorUnits(income - expenses, precision)};
  }
  if (tool === 'savings') {
    const target = units(fields.target), saved = units(fields.saved), monthly = units(fields.monthly);
    if (target === null || target <= 0 || saved === null || monthly === null) return null;
    const remaining = Math.max(0, target - saved);
    if (remaining > 0 && monthly === 0) return null;
    return {kind:'savings', months:remaining === 0 ? 0 : Math.floor((remaining - 1) / monthly) + 1};
  }
  const total = units(fields.total);
  const people = parseLocalizedMoneyInput(fields.people, 0, language);
  if (total === null || total <= 0 || people === null || people > 100) return null;
  const shares: {amount: number; count: number}[] = [];
  for (const amount of splitMoneyEqually(fromMinorUnits(total, precision), people, precision)) {
    const existing = shares.find(share => share.amount === amount);
    if (existing) existing.count += 1;
    else shares.push({amount, count:1});
  }
  return {kind:'split', shares};
}
