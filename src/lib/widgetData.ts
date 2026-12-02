/**
 * widgetData — the pure data layer behind the Android home-screen widgets
 * (Sprint 4, D6). Computes the "Spent today" + budget-ring snapshot and mirrors
 * it to a small shared store that the widget task handler reads.
 *
 * Deliberately free of any native (`react-native-android-widget`) import so it
 * is unit-testable and safe to call on iOS / Expo Go. The native rendering +
 * `requestWidgetUpdate` live in `src/widgets/` and consume `loadWidgetSnapshot`.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Transaction, OverallBudget } from '../types';
import { secureStorage } from './secureStorage';
import { requestAccountId, requestSessionRevision } from './requestSession';
import { getLocale } from '../utils/locale';
import { isLanguage, type Language } from '../i18n/languages';
import { isAccountDeleted } from './accountStorage';
import { localTokenOwner } from './sessionIdentity';

const WIDGET_KEY = 'ari_widget_snapshot';

export interface WidgetSnapshot {
  /** Total expense amount dated today (local). */
  spentToday: number;
  /** Total expense amount in the current month. */
  spentThisMonth: number;
  /** Overall monthly limit, or category limits when no overall limit is set. */
  monthBudget: number;
  /** spentThisMonth / monthBudget, clamped to [0, 1]. 0 when no budget. */
  budgetFraction: number;
  /** True once the month's spend exceeds the budget. */
  overBudget: boolean;
  /** ISO timestamp the snapshot was computed. */
  updatedAt: string;
}

export interface WidgetScope {
  ownerId: string | null;
  country: string | null;
  currency: string | null;
  language: Language;
  isPrivate: boolean;
  ready: boolean;
  overallBudget?: Pick<OverallBudget, 'userId' | 'month' | 'limit'> | null;
}

export interface OwnedWidgetSnapshot extends WidgetSnapshot {
  version: 2;
  ownerId: string;
  country: string;
  currency: string;
  language: Language;
}

let widgetRevision = 0;
let runtimePrivate: boolean | null = null; // Headless tasks use the persisted choice.
let writes: Promise<unknown> = Promise.resolve();
export function currentWidgetRevision() { return widgetRevision; }
export function setWidgetPrivacy(value: boolean): void {
  if (runtimePrivate !== value) { runtimePrivate = value; widgetRevision++; }
}

function mutateWidget(operation: (revision: number) => Promise<void>, bestEffort = true): Promise<void> {
  const revision = ++widgetRevision;
  const next = writes.then(() => operation(revision), () => operation(revision));
  writes = next.catch(() => {});
  // Mirroring is best-effort, but confirmed erasure must report failure.
  return bestEffort ? next.catch(() => {}) : next;
}

function validLocale(country: unknown, currency: unknown): country is string {
  if (typeof country !== 'string' || typeof currency !== 'string') return false;
  const locale = getLocale(country);
  return locale.code === country && locale.currency === currency;
}

function validSnapshot(value: OwnedWidgetSnapshot): boolean {
  return !!value && value.version === 2 && typeof value.ownerId === 'string' && !!value.ownerId
    && validLocale(value.country, value.currency) && isLanguage(value.language)
    && [value.spentToday, value.spentThisMonth, value.monthBudget].every(n => Number.isFinite(n) && n >= 0)
    && Number.isFinite(value.budgetFraction) && value.budgetFraction >= 0 && value.budgetFraction <= 1
    && typeof value.overBudget === 'boolean' && typeof value.updatedAt === 'string'
    && Number.isFinite(Date.parse(value.updatedAt));
}

function toLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Compute the widget snapshot from the local transactions + budgets. Pure.
 * Only expenses count; income is ignored. Dates are compared as YYYY-MM-DD
 * strings (local), matching how the rest of the app stores `date`.
 */
export function computeWidgetSnapshot(
  transactions: Transaction[],
  budgets: { limit: number }[],
  now: Date,
  overallBudgetLimit?: number | null,
): WidgetSnapshot {
  const todayStr = toLocalDate(now);
  const monthStr = todayStr.slice(0, 7);

  let spentToday = 0;
  let spentThisMonth = 0;
  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    const date = typeof t.date === 'string' ? t.date : toLocalDate(t.date as unknown as Date);
    if (date.slice(0, 7) === monthStr) spentThisMonth += t.amount;
    if (date === todayStr) spentToday += t.amount;
  }

  const monthBudget = Number.isFinite(overallBudgetLimit) && overallBudgetLimit! > 0
    ? overallBudgetLimit!
    : budgets.reduce((sum, b) => sum + (b.limit > 0 ? b.limit : 0), 0);
  const budgetFraction =
    monthBudget > 0 ? Math.min(spentThisMonth / monthBudget, 1) : 0;

  return {
    spentToday,
    spentThisMonth,
    monthBudget,
    budgetFraction,
    overBudget: monthBudget > 0 && spentThisMonth > monthBudget,
    updatedAt: now.toISOString(),
  };
}

/** Mirror the snapshot to the shared store the widget reads. Best-effort. */
export function saveWidgetSnapshot(snapshot: WidgetSnapshot, scope: WidgetScope): Promise<void> {
  const session = requestSessionRevision();
  return mutateWidget(async revision => {
    if (revision !== widgetRevision) return;
    if (!scope.ready || runtimePrivate === true || scope.isPrivate || !scope.ownerId || await isAccountDeleted(scope.ownerId) || !validLocale(scope.country, scope.currency)
        || !isLanguage(scope.language) || scope.ownerId !== requestAccountId()
        || session !== requestSessionRevision()) {
      await AsyncStorage.removeItem(WIDGET_KEY);
      return;
    }
    const owned: OwnedWidgetSnapshot = { ...snapshot, version: 2, ownerId: scope.ownerId,
      country: scope.country!, currency: scope.currency!, language: scope.language };
    if (!validSnapshot(owned)) { await AsyncStorage.removeItem(WIDGET_KEY); return; }
    await AsyncStorage.setItem(WIDGET_KEY, JSON.stringify(owned));
    if (revision !== widgetRevision || session !== requestSessionRevision() || await isAccountDeleted(scope.ownerId)
        || scope.ownerId !== requestAccountId()) await AsyncStorage.removeItem(WIDGET_KEY);
  });
}

export function clearWidgetSnapshot(): Promise<void> {
  return mutateWidget(async () => { await AsyncStorage.removeItem(WIDGET_KEY); });
}

export function eraseDeletedAccountWidget(owner: string): Promise<void> {
  return mutateWidget(async () => {
    const raw = await AsyncStorage.getItem(WIDGET_KEY);
    if (!raw) return;
    let value: Partial<OwnedWidgetSnapshot> = {};
    try { value = JSON.parse(raw); } catch { /* Unowned derived legacy cache can be discarded. */ }
    if (!value || value.version !== 2 || value.ownerId === owner) {
      await AsyncStorage.removeItem(WIDGET_KEY);
      if (await AsyncStorage.getItem(WIDGET_KEY)) throw new Error('Widget cleanup was not confirmed');
    }
  }, false);
}

export async function loadWidgetLanguage(): Promise<Language> {
  try {
    const value = await AsyncStorage.getItem('ari_language');
    return isLanguage(value) ? value : 'en';
  } catch { return 'en'; }
}

/** Read the last snapshot, or null if none / unreadable. */
export async function loadWidgetSnapshot(): Promise<OwnedWidgetSnapshot | null> {
  try {
    const revision = widgetRevision;
    const session = requestSessionRevision();
    const [raw, privacy, cachedUser, token] = await Promise.all([
      AsyncStorage.getItem(WIDGET_KEY), AsyncStorage.getItem('ari_private_mode'),
      AsyncStorage.getItem('ari_user'), secureStorage.getItem('ari_token'),
    ]);
    if (runtimePrivate === true || !raw || !cachedUser || (privacy !== null && privacy !== '0')) return null;
    const parsed = JSON.parse(raw) as OwnedWidgetSnapshot;
    const user = JSON.parse(cachedUser);
    if (!validSnapshot(parsed) || await isAccountDeleted(parsed.ownerId)) return null;
    if (!validSnapshot(parsed) || user.id !== parsed.ownerId || localTokenOwner(token, true) !== parsed.ownerId
        || user.country !== parsed.country || user.currency !== parsed.currency
        || user.countrySetupRequired === true
        || revision !== widgetRevision || session !== requestSessionRevision()
        || (session > 0 && requestAccountId() !== parsed.ownerId)
        || toLocalDate(new Date(parsed.updatedAt)) !== toLocalDate(new Date())) return null;
    return parsed;
  } catch {
    return null;
  }
}
