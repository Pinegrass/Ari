/**
 * localStore — account-scoped offline transaction store.
 *
 * The on-device source of truth for transactions. The UI reads from here, not
 * the network; writes commit here first and return immediately, then a flush
 * reconciles to the server. See docs/sprint-2-offline-sync-design.md.
 *
 * Encrypted account snapshots commit through alternating manifests. Legacy
 * plaintext is migrated only after owner verification and encrypted readback.
 *
 * Records carry server-invisible sync-control fields (syncStatus/op/deleted/
 * retryCount). `tags`, recurring, incomeSource, accountId and merchantId are
 * intentionally NOT persisted offline this sprint (online-only paths set them).
 */
import * as Crypto from 'expo-crypto';
import type { Transaction, TransactionType, Category } from '../types';
import type { TransactionChange } from '../api/transactions';
import { requestAccountId, requestSessionRevision } from './requestSession';
import { ledgerStorage, type LedgerMeta } from './ledgerStorage';
import { isAccountDeleted } from './accountStorage';

const EMPTY_META: LedgerMeta = { seeded: false, changeCursor: 0 };

export type SyncStatus = 'synced' | 'pending' | 'failed';
export type SyncOp = 'create' | 'update' | 'delete';

export interface PendingOperation {
  operationId: string;
  localRevision: number;
  baseServerRevision: number | null;
  op: SyncOp;
  payload: Record<string, unknown>;
  accountId?: string | null;
  sessionRevision?: number;
}

export interface LocalTxn {
  id: string; // client UUID v4 (canonical id — ID model A)
  amount: number; // major units in the record's account currency
  type: TransactionType;
  category: string | null; // 'uncategorized' until AI/user sets it (D4)
  description: string;
  note: string;
  date: string; // 'YYYY-MM-DD'
  // parse provenance — kept because the voice/AI entry path stays (D1)
  merchant: string | null;
  entryType: 'manual' | 'voice';
  rawInput: string | null;
  parseSource: 'local' | 'fuzzy' | 'ai' | 'aa';
  confidence: number | null;
  // timestamps
  createdAt: string; // ISO 8601 UTC
  updatedAt: string; // server-authoritative once synced (G1)
  // sync control (local only)
  userId: string; // filled from server on sync; '' for offline-born rows
  syncStatus: SyncStatus;
  op: SyncOp;
  deleted: boolean;
  retryCount: number;
  lastError: string | null;
  localRevision?: number;
  serverRevision?: number | null;
  inFlight?: PendingOperation;
  conflict?: Transaction;
  retryableFailure?: boolean;
  isRecurring?: boolean;
  recurrenceRule?: 'monthly' | 'weekly' | 'biweekly' | 'quarterly' | 'yearly';
  parentRecurringId?: string;
  isPaused?: boolean;
  resumeFrom?: string | null;
}

export interface CreateInput {
  type: TransactionType;
  amount: number;
  category: string | null;
  description: string;
  note: string;
  date: string;
  merchant?: string | null;
  entryType?: 'manual' | 'voice';
  rawInput?: string | null;
  parseSource?: 'local' | 'fuzzy' | 'ai' | 'aa';
  confidence?: number | null;
  isRecurring?: boolean;
  recurrenceRule?: 'monthly' | 'weekly' | 'biweekly' | 'quarterly' | 'yearly';
  parentRecurringId?: string;
}

export interface UpdateInput {
  type?: TransactionType;
  amount?: number;
  category?: string | null;
  description?: string;
  note?: string;
  date?: string;
  recurrenceRule?: 'monthly' | 'weekly' | 'biweekly' | 'quarterly' | 'yearly';
  isRecurring?: boolean;
  isPaused?: boolean;
  resumeFrom?: string | null;
}

// In-memory cache of the full row set. Loaded once, kept in sync with every
// persist so reads never touch disk after the first.
let cache: LocalTxn[] | null = null;
let cacheKey: string | null = null;
let cacheMeta: LedgerMeta | null = null;
// Invalidates a server snapshot if a local write or logout happens in flight.
let revision = 0;

// Serialize all mutations so concurrent read-modify-write cycles cannot
// clobber each other. Every mutation
// runs through this chain; reads do not need it.
let writeChain: Promise<unknown> = Promise.resolve();
let mutationScope: { account: string | null; session: number } | null = null;
function withLock<T>(fn: () => Promise<T>, requireCurrentSession = true): Promise<T> {
  const account = requestAccountId();
  const session = requestSessionRevision();
  const guarded = async () => {
    if (requireCurrentSession && (account !== requestAccountId() || session !== requestSessionRevision())) {
      throw new Error('Account changed before the local write');
    }
    mutationScope = { account, session };
    try { return await fn(); }
    finally { mutationScope = null; }
  };
  const run = writeChain.then(guarded, guarded);
  writeChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function load(): Promise<LocalTxn[]> {
  const accountId = requestAccountId();
  const key = accountId ?? '__anonymous__';
  const deleted = await isAccountDeleted(accountId);
  if (key !== storeKey()) throw new Error('Account changed during transaction load');
  if (deleted) {
    cache = []; cacheMeta = { ...EMPTY_META }; cacheKey = key;
    return cache;
  }
  if (cacheKey !== key) { cache = null; cacheMeta = null; cacheKey = key; revision += 1; }
  if (cache) return cache;
  const snapshot = await ledgerStorage.read<LocalTxn>(accountId);
  if (key !== storeKey()) throw new Error('Account changed during transaction load');
  if (snapshot.rows.some((r) => !r || typeof r.id !== 'string' || typeof r.amount !== 'number'
      || (accountId && r.userId && r.userId !== accountId))) {
    throw new Error('Transaction storage is damaged; restore or export it before continuing');
  }
  cache = snapshot.rows;
  cacheMeta = snapshot.meta;
  return cache;
}

async function persist(rows: LocalTxn[], meta?: LedgerMeta): Promise<void> {
  const accountId = requestAccountId();
  if (!mutationScope || mutationScope.account !== accountId || mutationScope.session !== requestSessionRevision()) {
    throw new Error('Account changed before transaction persistence');
  }
  const key = accountId ?? '__anonymous__';
  const nextMeta = meta ?? cacheMeta ?? EMPTY_META;
  await ledgerStorage.write(accountId, { rows, meta: nextMeta });
  if (key !== storeKey()) return;
  cache = rows;
  cacheMeta = nextMeta;
  cacheKey = key;
  revision += 1;
}

function storeKey(): string {
  return requestAccountId() ?? '__anonymous__';
}

async function mutableRows(): Promise<LocalTxn[]> {
  return (await load()).map((row) => ({
    ...row,
    ...(row.inFlight && { inFlight: { ...row.inFlight, payload: { ...row.inFlight.payload } } }),
  }));
}

function nowISO(): string {
  return new Date().toISOString();
}

function copyOperation(operation: PendingOperation): PendingOperation {
  return JSON.parse(JSON.stringify(operation)) as PendingOperation;
}

/** LocalTxn -> the Transaction shape the UI consumes. */
function toTxn(r: LocalTxn): Transaction {
  return {
    id: r.id,
    userId: r.userId,
    amount: r.amount,
    type: r.type,
    category: (r.category ?? 'uncategorized') as Category,
    description: r.description,
    note: r.note,
    date: r.date,
    month: r.date.slice(0, 7),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    serverRevision: r.serverRevision ?? null,
    syncStatus: r.syncStatus,
    ...(r.isRecurring !== undefined && { isRecurring: r.isRecurring }),
    ...(r.recurrenceRule !== undefined && { recurrenceRule: r.recurrenceRule }),
    ...(r.parentRecurringId !== undefined && { parentRecurringId: r.parentRecurringId }),
    ...(r.isPaused !== undefined && { isPaused: r.isPaused }),
    ...(r.resumeFrom !== undefined && { resumeFrom: r.resumeFrom }),
  };
}

/** Server Transaction -> a synced LocalTxn (one-time seed / reconcile). */
function fromServer(t: Transaction): LocalTxn {
  const anyT = t as Transaction & {
    merchant?: string | null;
    parseSource?: LocalTxn['parseSource'];
    confidence?: number | null;
    entryType?: string;
    rawInput?: string | null;
    updatedAt?: string;
  };
  return {
    id: t.id,
    amount: t.amount,
    type: t.type,
    category: t.category ?? 'uncategorized',
    description: t.description ?? '',
    note: t.note ?? '',
    date: t.date,
    merchant: anyT.merchant ?? null,
    entryType: anyT.entryType === 'voice' ? 'voice' : 'manual',
    rawInput: anyT.rawInput ?? null,
    parseSource: anyT.parseSource ?? 'local',
    confidence: anyT.confidence ?? null,
    createdAt: t.createdAt,
    updatedAt: anyT.updatedAt ?? t.createdAt,
    serverRevision: t.serverRevision ?? null,
    localRevision: 0,
    userId: t.userId ?? '',
    syncStatus: 'synced',
    op: 'create',
    deleted: false,
    retryCount: 0,
    lastError: null,
    ...(t.isRecurring !== undefined && { isRecurring: t.isRecurring }),
    ...(t.recurrenceRule !== undefined && { recurrenceRule: t.recurrenceRule }),
    ...(t.parentRecurringId !== undefined && { parentRecurringId: t.parentRecurringId }),
    ...(t.isPaused !== undefined && { isPaused: t.isPaused }),
    ...(t.resumeFrom !== undefined && { resumeFrom: t.resumeFrom }),
  };
}

function sortRows(rows: LocalTxn[]): LocalTxn[] {
  return rows
    .filter((r) => !r.deleted)
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return a.createdAt < b.createdAt ? 1 : -1;
    });
}

export const localStore = {
  async recoverOwnedLegacy(accountId: string): Promise<number> {
    return withLock(async () => {
      if (accountId !== requestAccountId()) throw new Error('Recovery account changed');
      const count = await ledgerStorage.recoverOwnedLegacy<LocalTxn>(accountId);
      if (accountId !== requestAccountId()) throw new Error('Recovery account changed');
      cache = null;
      cacheMeta = null;
      cacheKey = null;
      revision += 1;
      return count;
    });
  },

  async getChangeCursor(): Promise<number> {
    await load();
    return cacheMeta?.changeCursor ?? 0;
  },

  /** Apply one ordered server page, then advance the per-account cursor.
   * A crash between the row write and cursor write only replays events.
   * Pending edits/deletes are never replaced by a remote page. */
  async applyChanges(changes: TransactionChange[], nextCursor: number,
                     accountId: string, sessionRevision: number,
                     startedAt?: number): Promise<boolean> {
    return withLock(async () => {
      if (accountId !== requestAccountId() || sessionRevision !== requestSessionRevision()
          || (startedAt !== undefined && startedAt !== revision)) return false;
      const oldCursor = await localStore.getChangeCursor();
      if (!Number.isSafeInteger(nextCursor) || nextCursor < oldCursor) throw new Error('Invalid transaction change cursor');
      const rows = await mutableRows();
      let last = oldCursor;
      for (const change of changes) {
        if (!Number.isSafeInteger(change.cursor) || change.cursor <= last || change.cursor > nextCursor) {
          throw new Error('Out-of-order transaction changes');
        }
        last = change.cursor;
        const index = rows.findIndex((row) => row.id === change.id);
        const local = rows[index];
        if (local?.syncStatus !== undefined && local.syncStatus !== 'synced') {
          if (change.deleted) {
            local.syncStatus = 'failed';
            local.retryableFailure = false;
            local.lastError = 'This transaction was deleted on another device';
          }
          continue;
        }
        if (change.deleted) {
          if (index >= 0) rows.splice(index, 1);
        } else {
          if (!change.record || change.record.id !== change.id || change.record.userId !== accountId) {
            throw new Error('Invalid transaction change owner or record');
          }
          if (index >= 0) rows[index] = fromServer(change.record);
          else rows.push(fromServer(change.record));
        }
      }
      if (changes.length && last !== nextCursor) throw new Error('Transaction change cursor mismatch');
      if (!changes.length && nextCursor !== oldCursor) throw new Error('Empty transaction page advanced cursor');
      if (accountId !== requestAccountId() || sessionRevision !== requestSessionRevision()) return false;
      await persist(rows, { ...(cacheMeta ?? EMPTY_META), seeded: true,
        changeCursor: nextCursor, lastSyncAt: nowISO() });
      return true;
    });
  },

  async beginRefresh(): Promise<number> {
    return withLock(async () => revision);
  },

  /** Reconcile a complete server history without losing unsent local work.
   * A response racing a local write/logout is discarded and retried on the
   * next refresh. Never use a filtered/paginated response here.
   */
  async reconcile(serverTxns: Transaction[], startedAt: number): Promise<boolean> {
    return withLock(async () => {
      if (revision !== startedAt) return false;
      const rows = await mutableRows();
      const unsent = rows.filter((r) => r.syncStatus !== 'synced');
      const protectedIds = new Set(unsent.map((r) => r.id));
      await persist([
        ...unsent,
        ...serverTxns.filter((t) => !protectedIds.has(t.id)).map(fromServer),
      ], { ...(cacheMeta ?? EMPTY_META), seeded: true, lastSyncAt: nowISO() });
      return true;
    });
  },

  /** Non-deleted rows, newest first, in the UI's Transaction shape. */
  async getAll(): Promise<Transaction[]> {
    const rows = await load();
    return sortRows(rows).map(toTxn);
  },

  async isSeeded(): Promise<boolean> {
    await load();
    return cacheMeta?.seeded === true;
  },

  /**
   * One-time seed from the server's full history. MERGES by id — server rows
   * not already present are added as `synced`; existing local rows (incl.
   * offline-born pending creates) are preserved. Marks the store seeded.
   */
  async seed(serverTxns: Transaction[]): Promise<void> {
    return withLock(async () => {
      const rows = await mutableRows();
      const byId = new Set(rows.map((r) => r.id));
      for (const t of serverTxns) {
        if (!byId.has(t.id)) rows.push(fromServer(t));
      }
      await persist(rows, { ...(cacheMeta ?? EMPTY_META), seeded: true, lastSyncAt: nowISO() });
    });
  },

  /** Write a new pending create with a client-generated id. Returns the row. */
  async create(input: CreateInput): Promise<LocalTxn> {
    return withLock(async () => {
      const rows = await mutableRows();
      const ts = nowISO();
      const record: LocalTxn = {
        id: Crypto.randomUUID(),
        amount: input.amount,
        type: input.type,
        category: input.category ?? 'uncategorized',
        description: input.description,
        note: input.note,
        date: input.date,
        merchant: input.merchant ?? null,
        entryType: input.entryType ?? 'manual',
        rawInput: input.rawInput ?? null,
        parseSource: input.parseSource ?? 'local',
        confidence: input.confidence ?? null,
        createdAt: ts,
        updatedAt: ts,
        userId: requestAccountId() ?? '',
        syncStatus: 'pending',
        op: 'create',
        deleted: false,
        retryCount: 0,
        lastError: null,
        localRevision: 1,
        serverRevision: null,
        ...(input.isRecurring !== undefined && { isRecurring: input.isRecurring }),
        ...(input.recurrenceRule !== undefined && { recurrenceRule: input.recurrenceRule }),
        ...(input.parentRecurringId !== undefined && { parentRecurringId: input.parentRecurringId }),
      };
      rows.push(record);
      await persist(rows);
      return record;
    });
  },

  /**
   * Patch an existing row (edit path). The edit is applied locally and the row
   * is re-queued as a pending update so the sync engine can PUT it. If the row
   * is itself still a pending-create (never reached the server), we just patch
   * it inline — the next create flush will carry the updated fields. Returns
   * the updated Transaction view or null if the id isn't found.
   */
  async update(id: string, patch: UpdateInput): Promise<Transaction | null> {
    return withLock(async () => {
      const rows = await mutableRows();
      const r = rows.find((x) => x.id === id && !x.deleted);
      if (!r) return null;
      if (patch.type !== undefined) r.type = patch.type;
      if (patch.amount !== undefined) r.amount = patch.amount;
      if (patch.category !== undefined) r.category = patch.category;
      if (patch.description !== undefined) r.description = patch.description;
      if (patch.note !== undefined) r.note = patch.note;
      if (patch.date !== undefined) r.date = patch.date;
      if (patch.recurrenceRule !== undefined) r.recurrenceRule = patch.recurrenceRule;
      if (patch.isRecurring !== undefined) r.isRecurring = patch.isRecurring;
      if (patch.isPaused !== undefined) r.isPaused = patch.isPaused;
      if (patch.resumeFrom !== undefined) r.resumeFrom = patch.resumeFrom;
      r.updatedAt = nowISO();
      r.localRevision = (r.localRevision ?? 0) + 1;
      // A never-synced create just gets re-queued as the same create op with
      // the new fields — the server will see the final state on first flush.
      if (r.syncStatus === 'synced' || (r.syncStatus === 'failed' && !r.conflict && r.retryableFailure === false)) {
        r.syncStatus = 'pending';
        r.op = r.serverRevision == null ? 'create' : 'update';
        r.inFlight = undefined;
      }
      r.retryCount = 0;
      r.lastError = null;
      await persist(rows);
      return toTxn(r);
    });
  },

  /**
   * Delete a row. If it never reached the server (a pending create), drop it
   * outright — there's nothing to propagate. Otherwise leave a pending-delete
   * tombstone for the flush to send, with the UI already hiding it.
   */
  async softDelete(id: string): Promise<void> {
    return withLock(async () => {
      const rows = await mutableRows();
      const r = rows.find((x) => x.id === id);
      if (!r) return;
      if (r.syncStatus !== 'synced' && r.op === 'create' && !r.inFlight) {
        await persist(rows.filter((x) => x.id !== id));
        return;
      }
      r.op = 'delete';
      r.deleted = true;
      r.syncStatus = 'pending';
      r.updatedAt = nowISO();
      r.localRevision = (r.localRevision ?? 0) + 1;
      await persist(rows);
    });
  },

  /** Mark a create/update row synced, merging server-authoritative fields. */
  async markSynced(
    id: string,
    server?: { updatedAt?: string; userId?: string; serverRevision?: number }
  ): Promise<void> {
    return withLock(async () => {
      const rows = await mutableRows();
      const r = rows.find((x) => x.id === id);
      if (!r) return;
      r.syncStatus = 'synced';
      r.retryCount = 0;
      r.lastError = null;
      if (server?.updatedAt) r.updatedAt = server.updatedAt;
      if (server?.userId) r.userId = server.userId;
      if (server?.serverRevision !== undefined) r.serverRevision = server.serverRevision;
      await persist(rows);
    });
  },

  /** Freeze one logical mutation before any network call. Its ID and payload
   * survive retries, edits, process death and lost replies. */
  async prepareOperation(id: string): Promise<PendingOperation | null> {
    return withLock(async () => {
      const rows = await mutableRows();
      const r = rows.find((x) => x.id === id && x.syncStatus !== 'synced');
      if (!r) return null;
      if (r.inFlight) {
        r.inFlight.sessionRevision = requestSessionRevision();
        r.inFlight.accountId = requestAccountId();
        await persist(rows);
        return copyOperation(r.inFlight);
      }
      if (r.op !== 'create' && typeof r.serverRevision !== 'number') {
        r.syncStatus = 'failed';
        r.lastError = 'This older edit needs server reconciliation before sending';
        r.retryableFailure = false;
        await persist(rows);
        return null;
      }
      const payload: Record<string, unknown> = r.op === 'delete' ? {} : {
        type: r.type, amount: r.amount, category: r.category ?? 'uncategorized',
        description: r.description, note: r.note, date: r.date,
        ...(r.op === 'create' && {
          id: r.id, parseSource: r.parseSource === 'aa' ? 'local' : r.parseSource,
          confidence: r.confidence, merchant: r.merchant, rawInput: r.rawInput,
          entryType: r.entryType,
          parentRecurringId: r.parentRecurringId, suppressAlerts: true,
        }),
        ...(r.recurrenceRule !== undefined && { recurrenceRule: r.recurrenceRule }),
        ...(r.isRecurring !== undefined && { isRecurring: r.isRecurring }),
        ...(r.isPaused !== undefined && { isPaused: r.isPaused }),
        ...(r.resumeFrom !== undefined && { resumeFrom: r.resumeFrom }),
      };
      const operation: PendingOperation = {
        operationId: Crypto.randomUUID(), localRevision: r.localRevision ?? 1,
        baseServerRevision: r.serverRevision ?? null, op: r.op, payload,
        accountId: requestAccountId(), sessionRevision: requestSessionRevision(),
      };
      r.inFlight = operation;
      await persist(rows);
      return copyOperation(operation);
    });
  },

  async acknowledgeOperation(id: string, operationId: string, server: {
    serverRevision?: number | null; updatedAt?: string; userId?: string;
  }, sessionRevision?: number): Promise<boolean> {
    return withLock(async () => {
      if (sessionRevision !== requestSessionRevision()) return false;
      const rows = await mutableRows();
      const r = rows.find((x) => x.id === id);
      const sent = r?.inFlight;
      if (!r || !sent || sent.operationId !== operationId) return false;
      if (typeof server.serverRevision !== 'number') {
        throw new Error('Server did not acknowledge a revision');
      }
      if (sent.op === 'delete' && (r.localRevision ?? 0) === sent.localRevision) {
        await persist(rows.filter((x) => x.id !== id));
        return true;
      }
      r.serverRevision = server.serverRevision;
      r.userId = server.userId ?? r.userId;
      r.inFlight = undefined;
      r.retryCount = 0;
      r.lastError = null;
      if ((r.localRevision ?? 0) === sent.localRevision) {
        r.syncStatus = 'synced';
        if (server.updatedAt) r.updatedAt = server.updatedAt;
      } else {
        r.syncStatus = 'pending';
        r.op = r.deleted ? 'delete' : 'update';
      }
      await persist(rows);
      return true;
    });
  },

  async failOperation(id: string, operationId: string, error: string, retryable: boolean, current?: Transaction, sessionRevision?: number): Promise<void> {
    return withLock(async () => {
      if (sessionRevision !== requestSessionRevision()) return;
      const rows = await mutableRows();
      const r = rows.find((x) => x.id === id);
      if (!r || r.inFlight?.operationId !== operationId) return;
      r.syncStatus = 'failed';
      r.retryCount += 1;
      r.lastError = error;
      r.retryableFailure = retryable;
      if (current) r.conflict = current;
      await persist(rows);
    });
  },

  async resolveConflict(id: string, choice: 'reapply' | 'discard'): Promise<void> {
    return withLock(async () => {
      const rows = await mutableRows();
      const index = rows.findIndex((r) => r.id === id);
      const row = rows[index];
      if (!row?.conflict || typeof row.conflict.serverRevision !== 'number') {
        throw new Error('No reviewed server version is available');
      }
      if (choice === 'discard') {
        rows[index] = fromServer(row.conflict);
      } else {
        row.serverRevision = row.conflict.serverRevision;
        row.inFlight = undefined;
        row.conflict = undefined;
        row.syncStatus = 'pending';
        row.op = row.deleted ? 'delete' : 'update';
        row.retryCount = 0;
        row.lastError = null;
        row.localRevision = (row.localRevision ?? 0) + 1;
      }
      await persist(rows);
    });
  },

  /** Mark a row failed (network/5xx — still retryable; 4xx surfaces it). */
  async markFailed(id: string, error: string, retryable = false): Promise<void> {
    return withLock(async () => {
      const rows = await mutableRows();
      const r = rows.find((x) => x.id === id);
      if (!r) return;
      r.syncStatus = 'failed';
      r.retryCount += 1;
      r.lastError = error;
      r.retryableFailure = retryable;
      await persist(rows);
    });
  },

  /** Physically remove a row (after a delete is confirmed on the server). */
  async removeRow(id: string): Promise<void> {
    return withLock(async () => {
      const rows = await mutableRows();
      await persist(rows.filter((x) => x.id !== id));
    });
  },

  /** Rows not yet reconciled with the server, oldest first (causal order). */
  async getPending(): Promise<LocalTxn[]> {
    const rows = await load();
    return rows
      .filter((r) => r.syncStatus !== 'synced')
      .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  },

  /** Explicit destructive reset for tests/account deletion; logout detaches. */
  async clear(): Promise<void> {
    return withLock(async () => {
      const account = requestAccountId();
      await ledgerStorage.clear(account);
      if (account !== requestAccountId()) return;
      revision += 1;
      cache = [];
      cacheMeta = { ...EMPTY_META };
      cacheKey = storeKey();
    });
  },

  /** Confirmed deletion uses its captured owner, never the current session. */
  async eraseDeletedAccount(account: string): Promise<void> {
    return withLock(async () => {
      try { await ledgerStorage.eraseDeletedAccount(account); }
      finally {
        if (cacheKey === account) { cache = null; cacheMeta = null; cacheKey = null; revision += 1; }
      }
    }, false);
  },

  /** Logout fences memory but preserves pending work under its owner's key. */
  async detach(): Promise<void> {
    return withLock(async () => {
      cache = null;
      cacheMeta = null;
      cacheKey = null;
      revision += 1;
    });
  },
};
