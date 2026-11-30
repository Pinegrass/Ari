/**
 * syncEngine — the sole sender of durable transaction operations.
 *
 * Triggers (D8 — no NetInfo, to keep the sprint OTA-able; NetInfo is a native
 * module and D7 deliberately avoided native deps):
 *   - app foreground (AppState 'active') — JS-only, no native module
 *   - a 60s safety interval while foregrounded
 *   - an exponential-backoff retry while pending work remains
 *   - plus the per-write opportunistic flush requested by DataContext
 * Online-ness is detected implicitly: a write either succeeds or it doesn't.
 *
 * Single-flight: only one flush runs at a time. An immutable operation ID and
 * snapshot survive lost responses. The backend stores its receipt atomically.
 */
import { AppState, type AppStateStatus } from 'react-native';
import { localStore, type LocalTxn } from './localStore';
import { requestAccountId } from './requestSession';
import * as txnApi from '../api/transactions';
import { ApiError } from '../api/client';
import { addBreadcrumb, captureError } from '../config/sentry';
import { track } from './analytics';
import type { Transaction } from '../types';

const SAFETY_INTERVAL_MS = 60_000;
const BASE_BACKOFF_MS = 2_000;
const MAX_BACKOFF_MS = 300_000; // 5 min ceiling
const GIVE_UP_AFTER = 6; // stop auto-retrying a row that keeps failing (likely a 4xx)

// Older installs did not persist the failure class. Recover their known
// offline failures as well, without re-enabling exhausted validation errors.
function exhausted(r: LocalTxn): boolean {
  if (r.conflict) return true;
  if (r.syncStatus === 'failed' && r.retryableFailure === false
      && r.lastError !== 'Network unavailable') return true;
  return r.syncStatus === 'failed' && r.retryCount >= GIVE_UP_AFTER
    && !r.retryableFailure && r.lastError !== 'Network unavailable';
}

let flushing = false;

/**
 * One flush pass. Single-flight. Returns whether any local row changed state
 * (so the caller can refresh the UI). Never throws — failures are recorded on
 * the row and the pass stops/continues per error class.
 */
export async function flushPending(): Promise<{ changed: boolean }> {
  if (!requestAccountId()) return { changed: false };
  if (flushing) return { changed: false };
  flushing = true;
  let changed = false;
  try {
    const pending = await localStore.getPending();
    for (const r of pending) {
      // A row that has failed repeatedly is almost certainly a permanent
      // (4xx) error — stop hammering it; it stays visible as 'failed'.
      if (exhausted(r)) continue;

      const operation = await localStore.prepareOperation(r.id);
      if (!operation) { changed = true; continue; }

      try {
        if (operation.op === 'delete') {
          const server = await txnApi.deleteTransaction(r.id, {
            operationId: operation.operationId,
            baseRevision: operation.baseServerRevision as number,
          });
          await localStore.acknowledgeOperation(r.id, operation.operationId, server, operation.sessionRevision);
        } else if (operation.op === 'update') {
          const server = await txnApi.updateTransaction(r.id, {
            ...operation.payload,
            operationId: operation.operationId,
            baseRevision: operation.baseServerRevision as number,
          } as Parameters<typeof txnApi.updateTransaction>[1]);
          await localStore.acknowledgeOperation(r.id, operation.operationId, server, operation.sessionRevision);
        } else {
          const server = await txnApi.addTransaction({
            ...operation.payload,
            operationId: operation.operationId,
          } as Parameters<typeof txnApi.addTransaction>[0]);
          await localStore.acknowledgeOperation(r.id, operation.operationId, server, operation.sessionRevision);
        }
        changed = true;
      } catch (err) {
        const status = err instanceof ApiError ? err.status : 0;
        const msg = err instanceof Error ? err.message : 'sync failed';
        const retryable = status === 0 || status >= 500 || [401, 408, 425, 429].includes(status);
        const current = status === 409 ? (err as ApiError).body as { current?: Transaction } : undefined;
        await localStore.failOperation(r.id, operation.operationId, msg, retryable, current?.current, operation.sessionRevision);
        changed = true; // status flip is a change worth reflecting

        // Telemetry — make silent sync rot visible (B6). Every failure leaves a
        // breadcrumb + a metric; a row that has now exhausted its retries is a
        // stuck write (usually a persistent 4xx) and is escalated to Sentry.
        addBreadcrumb('sync', `flush failed op=${r.op} status=${status}`, 'warning');
        track('sync_failed', { op: r.op, status });
        if (!retryable) {
          captureError(new Error(`sync row stuck after ${GIVE_UP_AFTER} tries: ${msg}`), {
            area: 'sync',
            op: r.op,
            status: String(status),
          });
          track('sync_stuck', { op: r.op, status });
        }

        if (!retryable && status >= 400 && status < 500) {
          // Validation error on this row — skip it, keep draining the rest.
          continue;
        }
        // Network / 5xx — stop the pass; a later trigger/backoff retries.
        break;
      }
    }
  } finally {
    flushing = false;
  }
  return { changed };
}

/**
 * Wire up the recurring triggers. Calls onChange() whenever a flush mutated
 * local state. Returns a cleanup to tear everything down. Safe to start once
 * at app level (DataContext).
 */
export function startAutoFlush(onChange: () => void): () => void {
  let stopped = false;
  let failureStreak = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let lastDepth = -1;

  const run = async () => {
    if (stopped) return;
    const { changed } = await flushPending();
    if (changed) onChange();

    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (stopped) return;

    // If work remains, schedule an exponential-backoff retry with jitter so a
    // fleet of clients reconnecting at once doesn't thunder the server.
    const remaining = (await localStore.getPending()).filter(
      (r) => !exhausted(r)
    ).length;

    // Queue-depth telemetry (B6). Emit only on change so a healthy idle app
    // (depth 0) or a stable backlog doesn't spam analytics every 60s tick.
    if (remaining !== lastDepth) {
      lastDepth = remaining;
      addBreadcrumb('sync', `queue depth ${remaining}`);
      if (remaining > 0) track('sync_queue_depth', { depth: remaining });
    }

    if (remaining > 0) {
      failureStreak = Math.min(failureStreak + 1, 8);
      const base = Math.min(BASE_BACKOFF_MS * 2 ** (failureStreak - 1), MAX_BACKOFF_MS);
      const jitter = base * 0.2 * Math.random();
      retryTimer = setTimeout(() => void run(), base + jitter);
    } else {
      failureStreak = 0;
    }
  };

  const onAppState = (s: AppStateStatus) => {
    if (s === 'active') void run();
  };
  const sub = AppState.addEventListener('change', onAppState);
  const interval = setInterval(() => void run(), SAFETY_INTERVAL_MS);
  void run(); // initial drain

  return () => {
    stopped = true;
    sub.remove();
    clearInterval(interval);
    if (retryTimer) clearTimeout(retryTimer);
  };
}
