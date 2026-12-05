import { Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import type { PnlReport, Transaction } from '../types';
import { getCurrencyMetadata } from './globalLocales';
import { toMinorUnits } from './moneyUnits';
import { requestAccountId, requestSessionRevision } from '../lib/requestSession';
import { isAccountDeleted } from '../lib/accountStorage';

export interface CsvMoneyScope { ownerId: string; currency: string; accountVerified: true }

function moneyCell(amount: number, currency: string): string {
  const digits = getCurrencyMetadata(currency)?.minorUnit;
  const units = digits === undefined ? null : toMinorUnits(amount, digits);
  if (units === null || !Number.isFinite(amount)) throw new Error('Unverified export amount or currency');
  const absolute = Math.abs(units).toString().padStart(digits! + 1, '0');
  const value = digits === 0 ? absolute : `${absolute.slice(0, -digits!)}.${absolute.slice(-digits!)}`;
  return units < 0 ? `-${value}` : value;
}

function verifiedScope(scope: CsvMoneyScope): void {
  if (!scope?.ownerId || scope.accountVerified !== true || !getCurrencyMetadata(scope.currency)) throw new Error('Unverified export scope');
}

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

// Quotes make commas/newlines safe; the leading apostrophe prevents Excel or
// Sheets from evaluating user-controlled descriptions as formulas.
const escapeCell = (value: string): string => {
  const safeValue = FORMULA_PREFIX.test(value) ? `'${value}` : value;
  return `"${safeValue.replace(/"/g, '""')}"`;
};

export function buildTransactionsCsv(transactions: Transaction[], scope: CsvMoneyScope): string {
  verifiedScope(scope);
  const header = 'Date,Type,Category,Description,Amount,Currency,Note';
  const rows = transactions.map((transaction) => {
    if (transaction.userId !== '' && transaction.userId !== scope.ownerId) throw new Error('Export account changed');
    if (!['income','expense'].includes(transaction.type) || transaction.amount < 0) throw new Error('Invalid export transaction');
    return [
      escapeCell(transaction.date),
      escapeCell(transaction.type),
      escapeCell(transaction.category),
      escapeCell(transaction.description || ''),
      moneyCell(transaction.type === 'income' ? transaction.amount : -transaction.amount, scope.currency),
      scope.currency,
      escapeCell(transaction.note || ''),
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

/** Only account-verified legacy rows reach this builder. Currency is left
 * explicit as unknown; old profile settings cannot determine denomination. */
export function buildLegacyRecoveryCsv(rows: {
  id: string; date: string; type: string; category: string | null;
  description: string; amount: number; note: string;
}[]): string {
  const header = 'Record ID,Date,Type,Category,Description,Amount,Currency status,Note';
  return [header, ...rows.map(row => [
    escapeCell(row.id), escapeCell(row.date), escapeCell(row.type),
    escapeCell(row.category ?? ''), escapeCell(row.description), row.amount,
    escapeCell('Unverified legacy denomination'), escapeCell(row.note),
  ].join(','))].join('\n');
}

export function buildPnlCsv(report: PnlReport, scope: CsvMoneyScope): string {
  verifiedScope(scope);
  if (report.currency !== scope.currency) throw new Error('Export report currency mismatch');
  const money = (amount: number) => moneyCell(amount, scope.currency);
  const rate = (value: number) => { if (!Number.isFinite(value)) throw new Error('Invalid export rate'); return value; };
  const lines = ['Month,Income,Expenses,Net,Savings Rate %,Currency'];

  for (const month of report.months) {
    lines.push(
      [escapeCell(month.month), money(month.income), money(-month.expenses), money(month.net), rate(month.savingsRate), scope.currency].join(','),
    );
  }
  lines.push(
    [
      'Total',
      money(report.totals.income),
      money(-report.totals.expenses),
      money(report.totals.net),
      rate(report.totals.avgSavingsRate),
      scope.currency,
    ].join(','),
  );

  lines.push('', 'Expense Category,Amount,Currency');
  for (const [category, amount] of Object.entries(report.categories).sort((a, b) => b[1] - a[1])) {
    lines.push([escapeCell(category), money(-amount), scope.currency].join(','));
  }

  const incomeEntries = Object.entries(report.incomeBreakdown ?? {});
  if (incomeEntries.length > 0) {
    lines.push('', 'Income Source,Amount,Currency');
    for (const [source, amount] of incomeEntries.sort((a, b) => b[1] - a[1])) {
      lines.push([escapeCell(source), money(amount), scope.currency].join(','));
    }
  }

  return lines.join('\n');
}

export type ExportOutcome = 'saved' | 'shared' | 'cancelled';
let exportSequence = 0;

export async function saveOrShareFile(
  filename: string,
  contents: string,
  mimeType: string,
  assertScope?: () => void | Promise<void>,
): Promise<ExportOutcome> {
  const owner = requestAccountId();
  const revision = requestSessionRevision();
  const assertCurrent = async () => {
    if (!owner || owner !== requestAccountId() || revision !== requestSessionRevision()
        || await isAccountDeleted(owner)) throw new Error('Export account changed');
    await assertScope?.();
    if (owner !== requestAccountId() || revision !== requestSessionRevision()) throw new Error('Export account changed');
  };
  await assertCurrent();

  if (Platform.OS === 'android') {
    const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (!permissions.granted) return 'cancelled';
    await assertCurrent();
    const uri = await FileSystem.StorageAccessFramework.createFileAsync(
      permissions.directoryUri,
      filename,
      mimeType,
    );
    try {
      await assertCurrent();
      await FileSystem.writeAsStringAsync(uri, contents, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      await assertCurrent();
    } catch (error) {
      await FileSystem.deleteAsync(uri, {idempotent:true}).catch(() => {});
      throw error;
    }
    return 'saved';
  }

  if (!FileSystem.cacheDirectory) throw new Error('File cache is unavailable.');
  // Separate concurrent owners/attempts so a delayed share cannot read a newer
  // export or remove another attempt's temporary file.
  const fileUri = `${FileSystem.cacheDirectory}ari-${encodeURIComponent(owner!)}-${Date.now()}-${++exportSequence}-${filename}`;
  try {
    await assertCurrent();
    await FileSystem.writeAsStringAsync(fileUri, contents, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    await assertCurrent();
    const result = await Share.share({ url: fileUri, title: filename });
    await assertCurrent();
    return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
  } finally {
    await FileSystem.deleteAsync(fileUri, {idempotent:true}).catch(() => {});
  }
}
