import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { ApiError } from '../api/client';
import {isMoneyProfileReady} from '../utils/moneyProfile';
import { AiPermissionError } from '../lib/aiPermission';
import * as txnApi from '../api/transactions';
import * as budgetApi from '../api/budgets';
import * as tomoApi from '../api/tomo';
import * as goalsApi from '../api/savingsGoals';
import * as catApi from '../api/categories';
import * as reportsApi from '../api/reports';
import type { UserCategoryData } from '../api/categories';
import { getCurrentMonth } from '../utils/dateHelpers';
import { useOfflineCache } from '../hooks/useOfflineCache';
import { localStore } from '../lib/localStore';
import { requestAccountId, requestSessionRevision } from '../lib/requestSession';
import { flushPending as engineFlush, startAutoFlush } from '../lib/syncEngine';
import { checkAndGenerateDue } from '../lib/recurringEngine';
import { refreshAriWidget } from '../widgets/updateWidget';
import { usePrivacy } from './PrivacyContext';
import { useLanguage } from '../i18n/LanguageContext';
import type {Language} from '../i18n/languages';
import {getChatCopy,isChatIntroduction} from '../i18n/chatCopy';
import { track, bucketAmount } from '../lib/analytics';
import { addBreadcrumb } from '../config/sentry';
import { useAuth } from './AuthContext';
import {
  dismissNudgeForUser,
  isNudgeRecentlyDismissed,
} from '../lib/nudgeDismissals';
import type {
  Transaction,
  Summary,
  Budget,
  OverallBudget,
  Nudge,
  Insight,
  ChatMessage,
  SavingsGoal,
} from '../types';

interface DataContextValue {
  transactions: Transaction[];
  summary: Summary | null;
  budgets: Budget[];
  overallBudget: OverallBudget | null;
  nudge: Nudge | null;
  insights: Insight[];
  chatHistory: ChatMessage[];
  savingsGoals: SavingsGoal[];
  userCategories: UserCategoryData[];
  dailyData: reportsApi.DailyAnalytics | null;
  loadingData: boolean;
  refreshing: boolean;
  tomoLoading: boolean;
  fetchTransactions: () => Promise<void>;
  fetchSummary: () => Promise<void>;
  fetchDailyData: (month?: string) => Promise<void>;
  fetchAll: () => Promise<void>;
  fetchBudgets: () => Promise<void>;
  fetchNudge: () => Promise<void>;
  dismissNudge: (nudge: Nudge) => Promise<void>;
  fetchInsights: () => Promise<void>;
  fetchSavingsGoals: () => Promise<void>;
  fetchUserCategories: () => Promise<void>;
  addTransaction: (data: {
    type: string;
    amount: number;
    category: string;
    description: string;
    note: string;
    date: string;
    parseSource?: 'local' | 'fuzzy' | 'ai';
    confidence?: number;
    merchant?: string | null;
    rawInput?: string;
    entryType?: 'manual' | 'voice' | 'aa_sync';
    isRecurring?: boolean;
    recurrenceRule?: Transaction['recurrenceRule'];
  }) => Promise<SaveOutcome>;
  deleteTransaction: (id: string) => Promise<void>;
  updateTransaction: (
    id: string,
    patch: {
      type?: string;
      amount?: number;
      category?: string;
      description?: string;
      note?: string;
      date?: string;
      recurrenceRule?: Transaction['recurrenceRule'];
      isPaused?: boolean;
      isRecurring?: boolean;
    }
  ) => Promise<SaveOutcome>;
  saveBudget: (data: { category: string; limit: number; month: string }) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  saveOverallBudget: (data: { month: string; limit: number | null }) => Promise<OverallBudget>;
  createSavingsGoal: (data: {
    name: string;
    targetAmount: number;
    currentAmount?: number;
    targetDate?: string;
    icon?: string;
    color?: string;
  }) => Promise<SavingsGoal>;
  updateSavingsGoal: (id: string, data: Partial<SavingsGoal>) => Promise<SavingsGoal>;
  contributeToGoal: (id: string, amount: number) => Promise<SavingsGoal>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  askTomo: (message: string) => Promise<boolean>;
  clearChat: () => void;
  refresh: () => Promise<void>;
}

/**
 * Result of a local-first transaction save (Sprint 0, B1). The write is durable
 * the instant the local store accepts it, so `ok: true` covers both "synced to
 * the server" and "safely queued for retry" — the success toast is honest in
 * both. `ok: false` means the entry could NOT be durably kept (local write
 * failed) or the server permanently rejected it (4xx validation, won't retry) —
 * the caller MUST surface `message` instead of a success toast so no entry is
 * ever silently dropped.
 */
export type SaveOutcome =
  | { ok: true; queued: boolean }
  | { ok: false; message: string };

const DataContext = createContext<DataContextValue | null>(null);

const initialTomoMessage = (language:Language):ChatMessage => ({role:'assistant',content:getChatCopy(language).intro});

function normalizeNudge(data: Nudge): Nudge {
  if (data.id && data.trigger && data.actionPrompt) return data;
  return {
    ...data,
    id: `legacy:${data.type || 'unknown'}`,
    trigger: 'legacy',
    action: 'open_tomo',
    actionPrompt: data.message,
    experimentVariant: 'legacy',
  };
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!isMoneyProfileReady(user)) return <>{children}</>;
  // Remount before rendering another owner's screens; an effect-based reset
  // would allow one paint of the previous owner's financial state.
  return <AccountDataProvider key={user?.id ?? '__signed_out__'}>{children}</AccountDataProvider>;
}

function AccountDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const reportTimezone = user?.reportTimezone;
  const accountCurrency = user?.currency;
  const { isPrivate } = usePrivacy();
  const { language } = useLanguage();
  const { fetchWithCache } = useOfflineCache();
  const pullBusy = useRef(false);
  const continuationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchTransactionsRef = useRef<() => Promise<void>>(async () => {});

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [hasConfirmedTransactionSnapshot, setHasConfirmedTransactionSnapshot] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [overallBudget, setOverallBudget] = useState<OverallBudget | null>(null);
  const [nudgeState, setNudgeState] = useState<{language:Language;value:Nudge|null}|null>(null);
  const [insightState, setInsightState] = useState<{language:Language;value:Insight[]}|null>(null);
  const nudge = nudgeState?.language === language ? nudgeState.value : null;
  const insights = insightState?.language === language ? insightState.value : [];
  const nudgeRequest = useRef(0), insightRequest = useRef(0);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [userCategories, setUserCategories] = useState<UserCategoryData[]>([]);
  const [dailyData, setDailyData] = useState<reportsApi.DailyAnalytics | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    initialTomoMessage(language),
  ]);
  const [loadingData, setLoadingData] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tomoLoading, setTomoLoading] = useState(false);

  useEffect(()=>{
    setChatHistory(previous => previous.length===1 && previous[0].role==='assistant' && isChatIntroduction(previous[0].content)
      ? [initialTomoMessage(language)] : previous);
  },[language]);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        addBreadcrumb(
          'auth',
          'data fetch received 401 after refresh attempt; preserving local session',
          'warning',
        );
      }
    },
    []
  );

  const refreshFromLocal = useCallback(async () => {
    setTransactions(await localStore.getAll());
  }, []);

  // Backlog flush is owned by the sync engine (Commit 4): single-flight, with
  // AppState/interval/backoff triggers, OTA-safe (no NetInfo — D8). Backlog
  // rows go up with suppressAlerts so reconnecting doesn't fire stale budget
  // pushes (G7). Refresh the list only when something actually synced.
  const syncTransactions = useCallback(async () => {
    const { changed } = await engineFlush();
    if (changed) await refreshFromLocal();
  }, [refreshFromLocal]);

  const runRecurringCheck = useCallback(async () => {
    try {
      const current = await localStore.getAll();
      const newInstances = await checkAndGenerateDue(current, reportTimezone);
      if (newInstances.length > 0) {
        setTransactions(await localStore.getAll());
      }
    } catch (err) {
      // Recurring generation is best-effort — never block the load path.
      addBreadcrumb('recurring', `checkAndGenerateDue failed: ${err}`, 'warning');
    }
  }, [reportTimezone]);

  const fetchTransactions = useCallback(async () => {
    if (pullBusy.current) return;
    pullBusy.current = true;
    try {
      // Render cached data first, then pull changes made on other devices.
      await refreshFromLocal();
      const accountId = requestAccountId();
      const sessionRevision = requestSessionRevision();
      let hasMore = false;
      try {
        if (accountId) {
          // Each page is durable before its cursor advances. A bounded pass
          // avoids an unbounded foreground request on very large histories.
          for (let pageNumber = 0; pageNumber < 20; pageNumber++) {
            const startedAt = await localStore.beginRefresh();
            const cursor = await localStore.getChangeCursor();
            const page = await txnApi.getTransactionChanges(cursor);
            const applied = await localStore.applyChanges(
              page.changes, page.nextCursor, accountId, sessionRevision, startedAt);
            if (!applied) break;
            if (!page.hasMore) setHasConfirmedTransactionSnapshot(true);
            hasMore = page.hasMore;
            if (!hasMore) break;
          }
        }
      } catch (err) {
        handleError(err);
      }
      await refreshFromLocal();
      // Generate any due recurring instances (idempotent — safe to call often).
      void runRecurringCheck();
      void syncTransactions();
      if (hasMore && accountId === requestAccountId()
          && sessionRevision === requestSessionRevision()
          && continuationTimer.current === null) {
        continuationTimer.current = setTimeout(() => {
          continuationTimer.current = null;
          void fetchTransactionsRef.current();
        }, 1_000);
      }
    } catch (err) {
      handleError(err);
    } finally {
      pullBusy.current = false;
    }
  }, [handleError, refreshFromLocal, syncTransactions, runRecurringCheck]);

  useEffect(() => {
    fetchTransactionsRef.current = fetchTransactions;
  }, [fetchTransactions]);

  // Start the recurring background flush once for the provider's lifetime.
  useEffect(
    () => startAutoFlush(() => void refreshFromLocal()),
    [refreshFromLocal]
  );

  // On app foreground, also check for newly-due recurring instances.
  useEffect(() => {
    const onAppState = (state: AppStateStatus) => {
      if (state === 'active') void fetchTransactions();
    };
    const sub = AppState.addEventListener('change', onAppState);
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') void fetchTransactions();
    }, 60_000);
    return () => {
      sub.remove();
      clearInterval(interval);
      if (continuationTimer.current) clearTimeout(continuationTimer.current);
      continuationTimer.current = null;
    };
  }, [fetchTransactions]);

  // Keep the Android home-screen widget (D6) in sync with every change to
  // spend/budget. Guarded + no-op off Android, so this is safe everywhere.
  useEffect(() => {
    void refreshAriWidget(transactions, budgets, {
      ownerId: user?.id ?? null, country: user?.country ?? null,
      currency: user?.currency ?? null, language, isPrivate, overallBudget,
      reportTimezone: user?.reportTimezone,
      ready: transactions.length > 0 || hasConfirmedTransactionSnapshot,
    });
  }, [transactions, budgets, overallBudget, user?.id, user?.country, user?.currency, user?.reportTimezone, language, isPrivate, hasConfirmedTransactionSnapshot]);

  const fetchSummary = useCallback(async () => {
    try {
      const month = getCurrentMonth(reportTimezone);
      const data = await fetchWithCache(`summary_${month}`, () =>
        txnApi.getSummary(month)
      );
      setSummary(data);
    } catch (err) {
      handleError(err);
    }
  }, [handleError, fetchWithCache, reportTimezone]);

  const fetchDailyData = useCallback(
    async (month = getCurrentMonth(reportTimezone)) => {
      try {
        const data = await fetchWithCache(`daily_${month}`, () =>
          reportsApi.getDailyAnalytics(month, accountCurrency)
        );
        setDailyData(data);
      } catch (err) {
        handleError(err);
      }
    },
    [handleError, fetchWithCache, reportTimezone, accountCurrency]
  );

  const fetchBudgets = useCallback(async () => {
    try {
      const month = getCurrentMonth(reportTimezone);
      const data = await fetchWithCache(`budgets_${month}`, () =>
        budgetApi.getBudgets(month)
      );
      setBudgets(data);
      const overall = await fetchWithCache(`budgets_overall_${month}`, () =>
        budgetApi.getOverallBudget(month)
      );
      setOverallBudget(overall);
    } catch (err) {
      handleError(err);
    }
  }, [handleError, fetchWithCache, reportTimezone]);

  const fetchNudge = useCallback(async () => {
    const request = ++nudgeRequest.current;
    try {
      const cacheOwner = user?.id ?? 'anonymous';
      const raw = await fetchWithCache(`nudge_${cacheOwner}_${language}`, () => tomoApi.getNudge(language));
      if(request!==nudgeRequest.current)return;
      if (!raw) { setNudgeState({language,value:null}); return; }
      const data = normalizeNudge(raw);
      const dismissed = user
        ? await isNudgeRecentlyDismissed(user.id, data.id)
        : false;
      if(request===nudgeRequest.current)setNudgeState({language,value:dismissed ? null : data});
    } catch (err) {
      handleError(err);
    }
  }, [handleError, fetchWithCache, user, language]);

  const dismissNudge = useCallback(async (item: Nudge) => {
    if (!user) return;
    // Server acknowledgement is required so scheduled pushes share dismissal.
    await tomoApi.dismissNudge(item.id);
    await dismissNudgeForUser(user.id, item.id).catch(() => {});
    setNudgeState(current => current?.value?.id === item.id ? {...current,value:null} : current);
    await fetchNudge();
  }, [user, fetchNudge]);

  const fetchInsights = useCallback(async () => {
    const request=++insightRequest.current;
    try {
      const data = await fetchWithCache(`insights_${language}`, () => tomoApi.getInsights(language));
      if(request===insightRequest.current)setInsightState({language,value:data.insights ?? []});
    } catch (err) {
      handleError(err);
    }
  }, [handleError, fetchWithCache, language]);

  const refreshDerivedFinancialData = useCallback(async () => {
    await Promise.all([
      fetchSummary(),
      fetchDailyData(),
      fetchNudge(),
      fetchInsights(),
    ]);
  }, [fetchSummary, fetchDailyData, fetchNudge, fetchInsights]);

  const fetchUserCategories = useCallback(async () => {
    try {
      const data = await fetchWithCache('user_categories', () =>
        catApi.getCategories()
      );
      setUserCategories(data);
    } catch (err) {
      handleError(err);
    }
  }, [handleError, fetchWithCache]);

  const fetchAll = useCallback(async () => {
    setLoadingData(true);
    try {
      // allSettled (not all) so one rejecting fetch can't short-circuit the
      // others; the finally guarantees the spinner clears even on an
      // unexpected throw. Each fetch already swallows its own error via
      // handleError, so a rejection here is genuinely unexpected — log it.
      const results = await Promise.allSettled([
        fetchTransactions(),
        fetchSummary(),
        fetchDailyData(),
        fetchUserCategories(),
        fetchBudgets(),
      ]);
      results.forEach((r) => {
        if (r.status === 'rejected') {
          addBreadcrumb('data', `fetchAll sub-fetch rejected: ${r.reason}`, 'warning');
        }
      });
    } finally {
      setLoadingData(false);
    }
  }, [fetchTransactions, fetchSummary, fetchDailyData, fetchUserCategories, fetchBudgets]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const results = await Promise.allSettled([
        fetchTransactions(),
        fetchSummary(),
        fetchDailyData(),
        fetchNudge(),
        fetchInsights(),
        fetchBudgets(),
      ]);
      results.forEach((r) => {
        if (r.status === 'rejected') {
          addBreadcrumb('data', `refresh sub-fetch rejected: ${r.reason}`, 'warning');
        }
      });
    } finally {
      setRefreshing(false);
    }
  }, [fetchTransactions, fetchSummary, fetchDailyData, fetchNudge, fetchInsights, fetchBudgets]);

  const addTransaction = useCallback(
    async (data: {
      type: string;
      amount: number;
      category: string;
      description: string;
      note: string;
      date: string;
      parseSource?: 'local' | 'fuzzy' | 'ai';
      confidence?: number;
      merchant?: string | null;
      rawInput?: string;
      entryType?: 'manual' | 'voice' | 'aa_sync';
      isRecurring?: boolean;
      recurrenceRule?: Transaction['recurrenceRule'];
    }): Promise<SaveOutcome> => {
      // Offline-first: write to the local store first so the UI updates
      // instantly and the entry survives an app kill, with no network in the
      // path of the user's Save tap. If even this fails the entry is truly
      // lost, so surface it — never let the caller show a success toast (B1).
      let record;
      try {
        record = await localStore.create({
          type: data.type as Transaction['type'],
          amount: data.amount,
          category: data.category,
          description: data.description,
          note: data.note,
          date: data.date,
          merchant: data.merchant ?? null,
          entryType: data.entryType === 'voice' ? 'voice' : 'manual',
          rawInput: data.rawInput ?? null,
          parseSource: data.parseSource ?? 'local',
          confidence: data.confidence ?? null,
          ...(data.isRecurring !== undefined && { isRecurring: data.isRecurring }),
          ...(data.recurrenceRule !== undefined && { recurrenceRule: data.recurrenceRule }),
        });
      } catch (err) {
        addBreadcrumb('data', `localStore.create failed: ${err}`, 'error');
        track('transaction_save_failed', {
          reason: 'local_write',
          queued: false,
          type: data.type,
          category: data.category,
        });
        return { ok: false, message: "Couldn't save that entry. Please try again." };
      }
      setTransactions(await localStore.getAll());

      // Habit-loop event — fire BEFORE the network round-trip so a slow or
      // absent network never delays it. Properties chosen for D1/D7/D30 cohort
      // math: amount bucketed (DPDPA-minimal), source/entry tags split funnels
      // by parsing path, day_of_week reveals weekday-vs-weekend habits.
      track('transaction_logged', {
        type: data.type,
        category: data.category,
        amount_bucket: bucketAmount(data.amount),
        entry_type: data.entryType ?? 'manual',
        parse_source: data.parseSource ?? 'unknown',
        confidence: data.confidence ?? null,
        merchant_known: !!data.merchant,
        day_of_week: new Date(data.date + 'T00:00:00').getDay(),
        has_note: !!data.note?.trim(),
      });

      await engineFlush();
      setTransactions(await localStore.getAll());
      const pending = (await localStore.getPending()).find((r) => r.id === record.id);
      if (pending?.syncStatus === 'failed' && !pending.retryableFailure) {
        return { ok: false, message: pending.lastError || 'That entry needs review.' };
      }
      if (!pending) await refreshDerivedFinancialData();
      return { ok: true, queued: !!pending };
    },
    [refreshDerivedFinancialData]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      // Offline-first delete: drop it locally first (a pending create vanishes
      // outright; a synced row becomes a pending-delete tombstone the flush
      // will propagate). getAll() already hides it, so the UI updates at once.
      await localStore.softDelete(id);
      setTransactions(await localStore.getAll());

      await engineFlush();
      await refreshDerivedFinancialData();
    },
    [refreshDerivedFinancialData]
  );

  const updateTransaction = useCallback(
    async (
      id: string,
      patch: {
        type?: string;
        amount?: number;
        category?: string;
        description?: string;
        note?: string;
        date?: string;
        recurrenceRule?: Transaction['recurrenceRule'];
        isPaused?: boolean;
        isRecurring?: boolean;
        resumeFrom?: string | null;
      }
    ): Promise<SaveOutcome> => {
      // Optimistic local update — instant UI, survives app kill.
      const updated = await localStore.update(id, {
        type: patch.type as Transaction['type'] | undefined,
        amount: patch.amount,
        category: patch.category,
        description: patch.description,
        note: patch.note,
        date: patch.date,
        recurrenceRule: patch.recurrenceRule,
        isPaused: patch.isPaused,
        isRecurring: patch.isRecurring,
        resumeFrom: patch.resumeFrom,
      });
      // Row disappeared (e.g. deleted concurrently) — nothing to edit. Not a
      // failure the user needs to see; the screen just returns.
      if (!updated) return { ok: true, queued: false };
      setTransactions(await localStore.getAll());
      track('transaction_edited', {
        type: patch.type,
        amount_bucket: patch.amount != null ? bucketAmount(patch.amount) : undefined,
        category: patch.category,
      });

      await engineFlush();
      setTransactions(await localStore.getAll());
      const pending = (await localStore.getPending()).find((r) => r.id === id);
      if (pending?.syncStatus === 'failed' && !pending.retryableFailure) {
        return { ok: false, message: pending.lastError || 'That edit needs review.' };
      }
      if (!pending) await refreshDerivedFinancialData();
      return { ok: true, queued: !!pending };
    },
    [refreshDerivedFinancialData]
  );

  const saveBudget = useCallback(
    async (data: { category: string; limit: number; month: string }) => {
      const budget = await budgetApi.saveBudget(data);
      setBudgets((prev) => {
        const idx = prev.findIndex((b) => b.id === budget.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = budget;
          return next;
        }
        return [budget, ...prev];
      });
    },
    []
  );

  const deleteBudget = useCallback(async (id: string) => {
    await budgetApi.deleteBudget(id);
    setBudgets((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const saveOverallBudget = useCallback(
    async (data: { month: string; limit: number | null }) => {
      const overall = await budgetApi.saveOverallBudget(data);
      setOverallBudget(overall);
      return overall;
    },
    []
  );

  // ── Savings Goals ────────────────────────────────────────────────────

  const fetchSavingsGoals = useCallback(async () => {
    try {
      const data = await fetchWithCache('savings_goals', () =>
        goalsApi.getSavingsGoals()
      );
      setSavingsGoals(data);
    } catch (err) {
      handleError(err);
    }
  }, [handleError, fetchWithCache]);

  const createSavingsGoal = useCallback(
    async (data: {
      name: string;
      targetAmount: number;
      currentAmount?: number;
      targetDate?: string;
      icon?: string;
      color?: string;
    }) => {
      const goal = await goalsApi.createSavingsGoal(data);
      setSavingsGoals((prev) => [goal, ...prev]);
      return goal;
    },
    []
  );

  const updateSavingsGoal = useCallback(
    async (id: string, data: Partial<SavingsGoal>) => {
      const goal = await goalsApi.updateSavingsGoal(id, data);
      setSavingsGoals((prev) =>
        prev.map((g) => (g.id === id ? goal : g))
      );
      return goal;
    },
    []
  );

  const contributeToGoal = useCallback(
    async (id: string, amount: number) => {
      const goal = await goalsApi.contributeToGoal(id, amount);
      setSavingsGoals((prev) =>
        prev.map((g) => (g.id === id ? goal : g))
      );
      return goal;
    },
    []
  );

  const deleteSavingsGoal = useCallback(async (id: string) => {
    await goalsApi.deleteSavingsGoal(id);
    setSavingsGoals((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const askTomo = useCallback(
    async (message: string) => {
      const revision = requestSessionRevision();
      const current = () => revision === requestSessionRevision();
      const userMsg: ChatMessage = { role: 'user', content: message };
      const updatedHistory = [...chatHistory, userMsg];
      setChatHistory(updatedHistory);
      setTomoLoading(true);

      // Send-side event fires before the round-trip so we can attribute
      // network failures to the right user-action. history_depth is the
      // number of prior messages (Tomo only sends the last 8 to the provider).
      track('tomo_message_sent', {
        message_length: message.length,
        history_depth: chatHistory.length,
      });
      const startedAt = Date.now();

      try {
        const { response } = await tomoApi.chatWithTomo(message, updatedHistory);
        if (!current()) return false;
        track('tomo_response_received', {
          latency_ms: Date.now() - startedAt,
          response_length: response.length,
          success: true,
        });
        setChatHistory((prev) => [
          ...prev,
          { role: 'assistant', content: response },
        ]);
        return true;
      } catch (err) {
        if (!current()) return false;
        if (err instanceof AiPermissionError) {
          setChatHistory(chatHistory);
          throw err;
        }
        // Free-tier quota exhausted — let the screen route to the paywall
        // instead of showing a generic connectivity error.
        if (
          err instanceof ApiError &&
          err.status === 403 &&
          (err.body as { code?: string } | undefined)?.code === 'tomo_free_limit_reached'
        ) {
          // Drop the user message we optimistically appended — it never
          // reached Tomo, and leaving it implies a reply is coming.
          setChatHistory(chatHistory);
          throw err;
        }
        track('tomo_response_received', {
          latency_ms: Date.now() - startedAt,
          response_length: 0,
          success: false,
          error_status: err instanceof ApiError ? err.status : null,
        });
        handleError(err);
        setChatHistory((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: getChatCopy(language).connectionError,
          },
        ]);
        return false;
      } finally {
        if (current()) setTomoLoading(false);
      }
    },
    [chatHistory, handleError, language]
  );

  const clearChat = useCallback(() => {
    setChatHistory([initialTomoMessage(language)]);
  }, [language]);

  return (
    <DataContext.Provider
      value={{
        transactions,
        summary,
        budgets,
        overallBudget,
        nudge,
        insights,
        chatHistory,
        savingsGoals,
        userCategories,
        dailyData,
        loadingData,
        refreshing,
        tomoLoading,
        fetchTransactions,
        fetchSummary,
        fetchDailyData,
        fetchAll,
        fetchBudgets,
        fetchNudge,
        dismissNudge,
        fetchInsights,
        fetchSavingsGoals,
        fetchUserCategories,
        addTransaction,
        deleteTransaction,
        updateTransaction,
        saveBudget,
        deleteBudget,
        saveOverallBudget,
        createSavingsGoal,
        updateSavingsGoal,
        contributeToGoal,
        deleteSavingsGoal,
        askTomo,
        clearChat,
        refresh,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
