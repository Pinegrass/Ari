import { apiRequest } from './client';
import {assertReportCurrency,assertMoneyValues,type ReportMoneyMetadata} from '../utils/reportMoney';

export interface DailyHeatmap extends ReportMoneyMetadata {
  month: string;                    // "YYYY-MM"
  days: Record<string, number>;     // "YYYY-MM-DD" -> recorded currency major units
  max: number;
  total: number;
}

/** Daily spend for the requested month (default: current). Spec §6 "daily spend calendar data for heat map". */
export function validateDailyMoney(value:DailyHeatmap,currency:string):void {
  assertReportCurrency(value,currency);
  assertMoneyValues([value.total,value.max,...Object.values(value.days)],currency);
}
export const getDailyHeatmap = async (month?: string,currency?:string) => {
  const value=await apiRequest<DailyHeatmap>(`/analytics/daily${month ? `?month=${month}` : ''}`);
  if(currency)validateDailyMoney(value,currency);
  return value;
};

export interface StreakDays {
  days: { date: string; count: number }[]; // ascending "YYYY-MM-DD" logged days
}

/**
 * Full logged-day history (expense OR income days) for the streak engine in
 * src/lib/streaks.ts. Not month-scoped — /analytics/daily can't serve streaks
 * (expense-only, one month at a time).
 */
export const getStreakDays = () => apiRequest<StreakDays>('/analytics/streak-days');
