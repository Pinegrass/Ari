import { apiRequest } from './client';
import type { Transaction, Summary } from '../types';

export const getTransactions = (month?: string) =>
  apiRequest<Transaction[]>(
    `/transactions${month ? `?month=${month}` : ''}`
  );

export interface TransactionChange {
  cursor: number;
  id: string;
  deleted: boolean;
  record: Transaction | null;
}

export interface TransactionChangePage {
  changes: TransactionChange[];
  nextCursor: number;
  hasMore: boolean;
}

export const getTransactionChanges = (cursor: number) =>
  apiRequest<TransactionChangePage>(`/transactions/changes?cursor=${cursor}&limit=200`);

export const getSummary = (month?: string) =>
  apiRequest<Summary>(
    `/transactions/summary${month ? `?month=${month}` : ''}`
  );

export const addTransaction = (data: {
  // Client-generated UUID for an offline record. The backend reserves this
  // identity; an operationId permits immutable replay after a lost response.
  // Omit the id only for the legacy path where the server mints one.
  id?: string;
  operationId?: string;
  type: string;
  amount: number;
  category: string;
  description: string;
  note: string;
  date: string;
  // Spec §4 parse provenance — optional; backend defaults to 'manual' / 'local'.
  parseSource?: 'local' | 'fuzzy' | 'ai';
  confidence?: number;
  merchant?: string | null;
  rawInput?: string;
  entryType?: 'manual' | 'voice' | 'aa_sync';
  // Recurring template fields — must ride along on backlog creates too, or an
  // offline-created template syncs as a plain transaction (recurrence lost).
  isRecurring?: boolean;
  recurrenceRule?: 'monthly' | 'weekly' | 'biweekly' | 'quarterly' | 'yearly';
  isPaused?: boolean;
  resumeFrom?: string | null;
  // Sync engine sets this when flushing a backlog so old offline writes don't
  // fire stale budget pushes (G7).
  suppressAlerts?: boolean;
}) =>
  apiRequest<Transaction>('/transactions', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export interface UpdateConflict {
  conflict: true;
  current: Transaction;
}

export const updateTransaction = (
  id: string,
  patch: {
    type?: string;
    amount?: number;
    category?: string;
    description?: string;
    note?: string;
    date?: string;
    // Edit a recurring template's schedule (Phase 1 recurring management).
    recurrenceRule?: 'monthly' | 'weekly' | 'biweekly' | 'quarterly' | 'yearly';
    // Pause/resume a recurring template (Phase 1 recurring management).
    isPaused?: boolean;
    // Skip-on-resume: due dates before this day are never generated.
    resumeFrom?: string | null;
    // Last-write-wins baseline: the updatedAt the client edited from. If the
    // server has moved past it, the PUT returns 409 (ApiError 409) and the
    // sync engine reconciles by taking the server's version.
    updatedAt?: string;
    operationId?: string;
    baseRevision?: number;
  }
) =>
  apiRequest<Transaction>(`/transactions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });

export const deleteTransaction = (id: string, operation?: { operationId: string; baseRevision: number }) =>
  apiRequest<{ message: string; serverRevision?: number }>(`/transactions/${id}`, {
    method: 'DELETE',
    ...(operation && { body: JSON.stringify(operation) }),
  });
