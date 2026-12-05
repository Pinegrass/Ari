import type { HistoryBaseline, PlanningOutlook, ReviewProvenance } from './reviewIntelligence';
import { apiRequest } from './client';
import { notificationLanguage } from '../i18n/languages';
import type { PnlReport } from '../types';
import {assertReportCurrency, assertMoneyValues, type ReportMoneyMetadata} from '../utils/reportMoney';

export type CurrencyPnlReport=PnlReport & ReportMoneyMetadata;
export function validatePnlMoney(value:CurrencyPnlReport,currency:string):void {
  assertReportCurrency(value,currency);
  assertMoneyValues([value.totals.income,value.totals.expenses,value.totals.net,...value.months.flatMap(row=>[row.income,row.expenses,row.net]),...Object.values(value.categories),...Object.values(value.incomeBreakdown)],currency);
}
export const getPnlReport = async (months = 6, currency?:string) => {
  const value=await apiRequest<CurrencyPnlReport>(`/reports/pnl?months=${months}`);
  if(currency)validatePnlMoney(value,currency);
  return value;
};

export interface CategoryTrend extends ReportMoneyMetadata {category:string;data:{month:string;amount:number}[];total:number;average:number}
export const getCategoryTrend = async (category:string,months=6,currency?:string) => {
  const value=await apiRequest<CategoryTrend>(`/reports/category-trends?category=${encodeURIComponent(category)}&months=${months}`);
  if(currency){assertReportCurrency(value,currency);assertMoneyValues([value.total,value.average,...value.data.map(row=>row.amount)],currency);}
  return value;
};

export interface DailyAnalytics extends ReportMoneyMetadata {
  month: string;
  days: Record<string, number>;
  max: number;
  total: number;
}

export const getDailyAnalytics = async (month:string,currency?:string) => {
  const value=await apiRequest<DailyAnalytics>(`/analytics/daily?month=${month}`);
  if(currency){assertReportCurrency(value,currency);assertMoneyValues([value.total,value.max,...Object.values(value.days)],currency);}
  return value;
};

export type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export interface PeriodicReport {
  schemaVersion?: number;
  provenance?: ReviewProvenance;
  planningOutlook?: PlanningOutlook;
  historyBaseline?: HistoryBaseline;
  currency?: string;
  currencyMinorUnit?:number;
  reportTimezone?:string|null;
  evidence?: { code: string; kind: 'observed' | 'calculated' | 'predicted' | 'interpretation'; text: string }[];
  categoryChanges?: { name: string; current: number; previous: number; delta: number }[];
  behaviour?: { spendingDays: number; incomeDays: number; expenseCount: number; largeExpenseCount: number | null };
  period: ReportPeriod;
  label: string;
  start: string;
  end: string;
  totals: {
    income: number;
    expenses: number;
    net: number;
    savingsRate: number;
    transactionCount: number;
  };
  comparison: {
    transactionCount?: number;
    start?: string;
    end?: string;
    expensesChange: number | null;
    incomeChange: number | null;
    previousExpenses: number;
    previousIncome: number;
  };
  categories: { name: string; amount: number; share: number }[];
  timeline: { date: string; label: string; income: number; expenses: number }[];
  highlight: string;
  goals: { id: string; name: string; current: number; target: number; progress: number }[];
}

export function validatePeriodicMoney(value:PeriodicReport,currency:string):void {
  assertReportCurrency(value,currency);
  assertMoneyValues([value.totals.income,value.totals.expenses,value.totals.net,value.comparison.previousExpenses,value.comparison.previousIncome,
    ...value.categories.map(row=>row.amount),...value.timeline.flatMap(row=>[row.income,row.expenses]),...value.goals.flatMap(row=>[row.current,row.target]),
    ...(value.categoryChanges??[]).flatMap(row=>[row.current,row.previous,row.delta]),
    ...Object.values(value.provenance?.groups??{}).flatMap(group=>group.entries.map(row=>row.amount)),
    ...(value.planningOutlook?.obligations??[]).map(row=>row.amount)],currency);
}
export const getPeriodicReport = async (period: ReportPeriod, language = 'en', anchor?: string, currency?:string) => {
  const value=await apiRequest<PeriodicReport>(`/reports/periodic?period=${period}&language=${notificationLanguage(language)}${anchor ? `&anchor=${encodeURIComponent(anchor)}` : ''}`);
  if(currency)validatePeriodicMoney(value,currency);
  return value;
};
