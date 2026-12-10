import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Splash: undefined;
  Login: undefined;
  PublicTools: undefined;
  Register: { referralCode?: string } | undefined;
};

export type TabParamList = {
  Dashboard: undefined;
  Transactions: undefined;
  Accountant: undefined;
  Add: undefined;      // FAB placeholder — button navigates to AddTransaction
  Tomo: {
    prompt?: string;
    nudgeId?: string;
    nudgeTrigger?: string;
    experimentVariant?: string;
  } | undefined;
  Settings: undefined;
};

export type MainStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  AddTransaction:
    | { type?: 'expense' | 'income'; prefill?: { amount?: number; description?: string; category?: string } }
    | {
        editTransaction: {
          id: string;
          type: 'expense' | 'income';
          amount: number;
          category: string;
          description: string;
          note: string;
          date: string;
          // Set when editing a recurring TEMPLATE (from Recurring Payments) —
          // unlocks the recurrence-rule pills in edit mode.
          isRecurring?: boolean;
          recurrenceRule?: 'monthly' | 'weekly' | 'biweekly' | 'quarterly' | 'yearly';
        };
      }
    | undefined;
  ShareCapture: { text: string };
  // Accountant feature
  Accountant: undefined;
  SmartLedger: { start: string; end: string } | undefined;
  SyncReview: undefined;
  BudgetPlanner: undefined;
  SavingsGoals: undefined;
  TaxEstimator: undefined;
  PnlReport: undefined;
  TodoNotes: undefined;
  Bills: undefined;
  RecurringPayments: undefined;
  DailyHeatmap: undefined;
  PeriodicReports: {period: 'weekly'|'monthly'; anchor?: string} | undefined;
  NudgeInbox: undefined;
  Planning: undefined;
  InviteFriends: { code?: string } | undefined;
  // `source` is the upstream surface that triggered the paywall — drives
  // funnel attribution in PostHog (paywall_viewed, pro_purchase_*).
  // Add new sources here as you wire more paywall entry points.
  Paywall: { source: 'settings' | 'tomo_limit' | 'nudge' | 'aa_gate' | 'unknown' } | undefined;
  Groups: undefined;
  GroupDetail: { groupId: string };
  AddSharedExpense: { groupId: string };
  // Account Aggregator — Setu bank linking (gated by SETU_ENABLED server-side)
  LinkBank: undefined;
  LinkBankConsent: undefined;
  LinkBankConsentDetail: { consentHandle: string };
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainStackParamList>;
};
