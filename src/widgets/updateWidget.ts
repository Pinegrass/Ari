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
  type WidgetScope,
} from '../lib/widgetData';
import type { Transaction } from '../types';
import { toLocalISODate } from '../utils/dateHelpers';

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
    const [snapshot, language] = await Promise.all([loadWidgetSnapshot(), loadWidgetLanguage()]);
    await requestWidgetUpdate({
      widgetName: ARI_WIDGET_NAME,
      renderWidget: () => renderAriWidget(revision === currentWidgetRevision() ? snapshot : null, language),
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
  try {
    const month = toLocalISODate(now).slice(0, 7);
    const overall = scope.overallBudget;
    const overallLimit = overall?.userId === scope.ownerId && overall.month === month ? overall.limit : null;
    await saveWidgetSnapshot(computeWidgetSnapshot(
      transactions.filter(row => row.userId === scope.ownerId),
      budgets.filter(row => row.userId === scope.ownerId && row.month === month), now, overallLimit), scope);
    await pushWidgetUpdate();
  } catch {
    /* a widget refresh must never affect the write that triggered it */
  }
}

export async function clearAriWidget(): Promise<void> {
  await clearWidgetSnapshot();
  await pushWidgetUpdate();
}
