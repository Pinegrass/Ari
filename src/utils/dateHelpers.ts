import type { Transaction } from '../types';
import { displayLocale, type Language } from '../i18n/languages';
import { phrase } from '../i18n/phrases';

export const getCurrentMonth = (timeZone?: string | null, now = new Date()): string => {
  return toLocalISODate(now,timeZone).slice(0,7);
};

export const toLocalISODate = (date: Date, timeZone?: string | null): string => {
  if(timeZone){
    const parts=new Intl.DateTimeFormat('en-US',{timeZone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
    const part=(type:string)=>parts.find(value=>value.type===type)?.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateShort = (dateStr: string): string => {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export const formatSectionDate = (dateStr: string, language: Language = 'en'): string => {
  const date = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const isToday = date.toDateString() === today.toDateString();
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) return language === 'hi' ? 'आज' : phrase(language, 'Today');
  if (isYesterday) return language === 'hi' ? 'कल' : phrase(language, 'Yesterday');

  return date.toLocaleDateString(displayLocale(language, 'en-IN'), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

export const groupTransactionsByDate = (
  transactions: Transaction[],
  language: Language = 'en'
): { title: string; data: Transaction[] }[] => {
  const groups: Record<string, Transaction[]> = {};

  for (const txn of transactions) {
    const key = txn.date;
    if (!groups[key]) groups[key] = [];
    groups[key].push(txn);
  }

  return Object.entries(groups)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, data]) => ({
      title: formatSectionDate(date, language),
      data,
    }));
};

export const todayISO = (timeZone?: string | null, now = new Date()): string => {
  return toLocalISODate(now,timeZone);
};
