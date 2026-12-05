export type TransactionType = 'expense' | 'income';

export type ExpenseCategory =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'health'
  | 'housing'
  | 'education'
  | 'savings'
  | 'other';

export type IncomeCategory =
  | 'salary'
  | 'freelance'
  | 'investment'
  | 'gift'
  | 'other';

export type Category = ExpenseCategory | IncomeCategory;

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: TransactionType;
  category: Category;
  description: string;
  note: string;
  date: string;
  month: string;
  createdAt: string;
  updatedAt?: string;  // server-authoritative; used as LWW baseline for edit path
  serverRevision?: number | null;
  // Accountant: Smart Ledger fields
  isRecurring?: boolean;
  recurrenceRule?: 'monthly' | 'weekly' | 'biweekly' | 'quarterly' | 'yearly';
  // Paused recurring template: excluded from generation and projections.
  isPaused?: boolean;
  // Stamped when a paused template resumes: due dates before this day are
  // skipped, so the pause window is never backfilled. 'YYYY-MM-DD'.
  resumeFrom?: string | null;
  tags?: string[];
  incomeSource?: string;
  parentRecurringId?: string;
  // Offline-first (Sprint 2): sync state for locally-sourced rows. Undefined
  // for rows that came straight from the server. Drives the not-synced tag.
  syncStatus?: 'synced' | 'pending' | 'failed';
}

export interface Summary {
  month: string;
  income: number;
  expenses: number;
  balance: number;
  categories: Record<string, number>;
  transactionCount: number;
}

export interface Budget {
  id: string;
  userId: string;
  category: Category;
  limit: number;
  month: string;
  icon: string;
  color: string;
  spent: number;
  remaining: number;
  percentage: number;
  /** Amount carried from last month: positive = underspend, negative = overspend. */
  rollover: number;
  /** Effective budget for the month: limit + rollover. */
  available: number;
  createdAt: string;
}

export interface OverallBudget {
  id: string | null;
  userId: string;
  month: string;
  /** null when no overall budget is set for the month. */
  limit: number | null;
  /** Sum of ALL expenses for the month, regardless of category budgets. */
  spent: number;
  remaining: number | null;
  percentage: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Nudge {
  id: string;
  type: string;
  emoji: string;
  title: string;
  message: string;
  trigger: string;
  action: 'open_tomo' | 'open_planning' | 'open_report' | 'open_budget' | 'add_entry';
  period?: 'weekly' | 'monthly';
  anchor?: string;
  actionPrompt: string;
  experimentVariant: string;
}

export interface Insight {
  type: 'warning' | 'tip' | 'positive';
  text: string;
}

export interface User {
  countrySetupRequired?: boolean;
  id: string;
  name: string;
  email: string;
  phone?: string;
  ageGroup: string;
  incomeBracket: string;
  mainGoal: string;
  role: string;
  currency?: string;
  country?: string;  // ISO 3166-1 alpha-2, e.g. "IN", "US"
  moneyContract?: 'currency-v1' | 'currency-v2';
  currencyMinorUnit?: number;
  reportTimezone?: string | null;
  // RevenueCat entitlement-derived subscription tier
  tier?: 'free' | 'pilot' | 'pro' | 'family';
  subscriptionStatus?: string;
  tierValidUntil?: string | null;
  trialEndsAt?: string | null;
  monthlyIncome?: number | null;
  pushNotificationsEnabled?: boolean;
  hasPushToken?: boolean;
  // Sprint 3 — UPI VPA for shared-expense settlements
  upiVpa?: string | null;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  ageGroup: string;
  incomeBracket: string;
  mainGoal: string;
  role?: string;
  country?: string;  // ISO 3166-1 alpha-2
  referralCode?: string;
}

// ---------------------------------------------------------------------------
// Accountant Feature Types
// ---------------------------------------------------------------------------

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  currency?: string | null;
  targetDate: string | null;
  icon: string;
  color: string;
  isCompleted: boolean;
  percentage: number;
  remainingAmount: number;
  monthlyRequired: number;
  createdAt: string;
}

export interface TaxProfile {
  id?: string;
  financialYear: string;
  regime: 'old' | 'new';
  annualSalary: number;
  freelanceIncome: number;
  otherIncome: number;
  hraReceived: number;
  rentPaid: number;
  metroCity: boolean;
  section80c: number;
  section80d: number;
  homeLoanInterest: number;
  otherDeductions: number;
  gstRegistered: boolean;
}

export interface TaxEstimate {
  grossIncome: number;
  totalDeductions: number;
  taxableIncome: number;
  taxAmount: number;
  cess: number;
  totalTax: number;
  monthlyTax: number;
  effectiveTaxRate: number;
  hraExemption: number;
}

export interface TaxComparison {
  old: TaxEstimate;
  new: TaxEstimate;
  recommendedRegime: 'old' | 'new';
  savings: number;
}

export interface PnlMonth {
  month: string;
  income: number;
  expenses: number;
  net: number;
  savingsRate: number;
}

export interface PnlReport {
  currency?: string;
  months: PnlMonth[];
  categories: Record<string, number>;
  incomeBreakdown: Record<string, number>;
  totals: {
    income: number;
    expenses: number;
    net: number;
    avgSavingsRate: number;
  };
  trends: {
    expenseChange: number;
    incomeChange: number;
  };
}
