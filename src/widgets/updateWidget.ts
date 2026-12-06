/**
 * updateWidget — the bridge from app state to the Android home-screen widget.
 * Recomputes the snapshot, mirrors it to the shared store, and asks the OS to
 * re-render. Every native touch is guarded so this is a safe no-op on iOS,
 * Expo Go, or any build without the widget module — callers (DataContext) never
 * need to branch on platform.
 */
import { Platform } from 'react-native';
import {
  computeWidgetSnapshot,
  saveWidgetSnapshot,
  loadWidgetSnapshot,
  loadWidgetLanguage,
  clearWidgetSnapshot,
  currentWidgetRevision,
  widgetSnapshotIsFresh,
  type WidgetScope,
} from '../lib/widgetData';
import type { Transaction } from '../types';
import { getCurrentMonth } from '../utils/dateHelpers';
import { requestSessionRevision } from '../lib/requestSession';

/** Push the current snapshot to the OS widget host. Best-effort. */
export async function pushWidgetUpdate(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    // Lazy imports so non-Android / test bundles never load the native module.
    const [{ requestWidgetUpdate }, { renderAriWidget, ARI_WIDGET_NAME }] = await Promise.all([
      import('react-native-android-widget'),
      import('./AriWidget'),
    ]);
    const revision = currentWidgetRevision();
    const session = requestSessionRevision();
    const [snapshot, language] = await Promise.all([loadWidgetSnapshot(), loadWidgetLanguage()]);
    await requestWidgetUpdate({
      widgetName: ARI_WIDGET_NAME,
      renderWidget: () => renderAriWidget(revision === currentWidgetRevision() && session === requestSessionRevision() && widgetSnapshotIsFresh(snapshot) ? snapshot : null, language),
      widgetNotFound: () => {
        /* widget not on the home screen — nothing to update */
      },
    });
  } catch {
    /* native module absent or render failed — widget just shows stale data */
  }
}

/**
 * Recompute from the latest transactions + budgets, persist, and refresh the
 * widget. Call after every transaction write. Never throws.
 */
export async function refreshAriWidget(
  transactions: Transaction[],
  budgets: { limit: number; userId?: string; month?: string }[],
  scope: WidgetScope,
  now: Date = new Date(),
): Promise<void> {
  const session = requestSessionRevision();
  try {
    const month = getCurrentMonth(scope.reportTimezone,now);
    const overall = scope.overallBudget;
    const overallLimit = overall?.userId === scope.ownerId && overall.month === month ? overall.limit : null;
    await saveWidgetSnapshot(computeWidgetSnapshot(
      transactions.filter(row => row.userId === scope.ownerId || row.userId === ''),
      budgets.filter(row => row.userId === scope.ownerId && row.month === month), now, overallLimit,
      {currency:scope.currency ?? undefined,reportTimezone:scope.reportTimezone}), scope);
    await pushWidgetUpdate();
  } catch {
    if (session === requestSessionRevision()) await clearAriWidget();
    /* a widget refresh must never affect the write that triggered it */
  }
}

export async function clearAriWidget(): Promise<void> {
  await clearWidgetSnapshot();
  await pushWidgetUpdate();
}
