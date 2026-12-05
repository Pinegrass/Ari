/* eslint-disable @typescript-eslint/no-require-imports -- Jest mock factories resolve dependencies locally. */
import React from 'react';
import { render, fireEvent, act, within } from '@testing-library/react-native';
import { Alert } from 'react-native';
import DashboardScreen from '../DashboardScreen';
import BalanceCard from '../../components/BalanceCard';
import { todayISO } from '../../utils/dateHelpers';
import { track } from '../../lib/analytics';
const mockNavigate = jest.fn();
const mockToggle = jest.fn();
let mockPrivate = false;
let mockLanguage: 'en' | 'hi' = 'en';
const mockFetch = jest.fn();
const entries = Array.from({ length: 5 }, (_, i) => ({ id: String(i), type: 'expense', amount: i === 0 ? 125.55 : 10, category: 'food', description: `Entry ${i}`, date: todayISO() }));
let mockData: any;
let mockUser={name:'Test',country:'IN',currency:'INR'};
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../../context/DataContext', () => ({ useData: () => mockData }));
jest.mock('../../context/PrivacyContext', () => ({ usePrivacy: () => ({ isPrivate: mockPrivate, togglePrivate: mockToggle, formatAmount: (n: number) => mockPrivate ? '••••' : `₹${n}` }) }));
jest.mock('../../context/ThemeContext', () => ({ useColors: () => require('../../theme/tokens').color }));
jest.mock('../../i18n/LanguageContext', () => ({ useLanguage: () => ({ language: mockLanguage, phrase: (text: string) => require('../../i18n/phrases').phrase(mockLanguage, text), t: (key: string, values: any) => require('../../i18n/catalog').translate(mockLanguage, key, values) }) }));
jest.mock('../../hooks/useHaptics', () => ({ useHaptics: () => ({ light: jest.fn(), medium: jest.fn() }) }));
jest.mock('../../components/ui/Icon', () => ({ __esModule: true, default: () => null }));
jest.mock('../../lib/analytics', () => ({ track: jest.fn() }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate }), useFocusEffect: (effect: any) => require('react').useEffect(effect, [effect]) }));
beforeEach(() => {
  jest.clearAllMocks(); mockPrivate = false; mockLanguage = 'en';
  mockUser={name:'Test',country:'IN',currency:'INR'};
  mockData = { transactions: entries, summary: { expenses: 800.25 }, nudge: null, loadingData: false, refreshing: false,
    fetchAll: mockFetch, fetchNudge: mockFetch, refresh: mockFetch, dismissNudge: jest.fn() };
});
it('shows three recent entries and preserves all core navigation', () => {
  const screen = render(<DashboardScreen />);
  expect(screen.getByText('₹165.55')).toBeTruthy();
  expect(screen.getByText('₹800.25')).toBeTruthy();
  expect(screen.queryByTestId('txn-row-3')).toBeNull();
  expect(screen.getByTestId('txn-row-2')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('View all transactions'));
  expect(mockNavigate).toHaveBeenLastCalledWith('Tabs', { screen: 'Transactions' });
  fireEvent.press(screen.getByText('Plan to payday →'));
  expect(mockNavigate).toHaveBeenLastCalledWith('Planning');
  fireEvent.press(screen.getByLabelText('Tomo updates'));
  expect(mockNavigate).toHaveBeenLastCalledWith('NudgeInbox');
  fireEvent.press(screen.getByText('Money reports'));
  expect(mockNavigate).toHaveBeenLastCalledWith('PeriodicReports');
  fireEvent.press(screen.getByTestId('txn-row-0'));
  expect(mockNavigate).toHaveBeenLastCalledWith('AddTransaction', { editTransaction: expect.objectContaining({ id: '0', amount: 125.55 }) });
  expect(screen.queryByText('YOUR RHYTHM')).toBeNull();
  expect(screen.queryByText('Money out')).toBeNull();
});
it('keeps an explicit first-entry action only for an empty ledger', () => {
  mockData.transactions = [];
  const screen = render(<DashboardScreen />);
  fireEvent.press(screen.getByText('Add entry'));
  expect(mockNavigate).toHaveBeenCalledWith('AddTransaction', { type: 'expense' });
});

it('opens weekly and monthly reviews directly from Home', () => {
 const screen = render(<DashboardScreen />);
 fireEvent.press(screen.getByText('Weekly →'));
 expect(mockNavigate).toHaveBeenLastCalledWith('PeriodicReports', { period: 'weekly' });
 fireEvent.press(screen.getByText('Monthly →'));
 expect(mockNavigate).toHaveBeenLastCalledWith('PeriodicReports', { period: 'monthly' });
});
it('shows a single compact nudge and preserves open/dismiss', () => {
  mockData.nudge = { id: 'n1', title: 'Review your entries', message: 'Long sensitive detail', actionPrompt: 'Review', trigger: 'review' };
  const screen = render(<DashboardScreen />);
  expect(screen.queryByText('Long sensitive detail')).toBeNull();
  fireEvent.press(screen.getByText('Review your entries'));
  expect(mockNavigate).toHaveBeenCalledWith('Tabs', expect.objectContaining({ screen: 'Tomo' }));
  fireEvent.press(screen.getByText('Not now'));
  expect(mockData.dismissNudge).toHaveBeenCalledWith(mockData.nudge);
});
it('masks figures and suppresses both nudge display and impression in Private Mode', () => {
  mockPrivate = true;
  mockData.nudge = { id: 'n1', title: 'Sensitive title' };
  const screen = render(<DashboardScreen />);
  expect(screen.queryByText('₹165.55')).toBeNull();
  expect(screen.queryByText('₹800.25')).toBeNull();
  expect(screen.queryByText('Sensitive title')).toBeNull();
  expect(track).not.toHaveBeenCalledWith('nudge_presented', expect.anything());
  fireEvent.press(screen.getByLabelText('Show amounts'));
  expect(mockToggle).toHaveBeenCalled();
});
it('uses Hindi for the new hierarchy and controls', () => {
  mockLanguage = 'hi';
  const screen = render(<DashboardScreen />);
  expect(screen.getByText('आज का खर्च')).toBeTruthy();
  expect(screen.getByText('हाल की एंट्री')).toBeTruthy();
  expect(screen.getByLabelText('रकम छिपाएँ')).toBeTruthy();
});

it.each([
  ['open_planning', 'Planning'], ['open_budget', 'BudgetPlanner'], ['add_entry', 'AddTransaction'], ['open_report', 'PeriodicReports'],
])('routes %s directly from Home', (action, destination) => {
  mockData.nudge = { id: 'direct', title: 'Take action', message: 'Detail', action, actionPrompt: 'Review', trigger: 'review', period: 'weekly', anchor: '2026-09-13' };
  const screen = render(<DashboardScreen />);
  fireEvent.press(screen.getByText('Take action'));
  expect(mockNavigate.mock.calls.at(-1)?.[0]).toBe(destination);
  if (action === 'open_report') expect(mockNavigate).toHaveBeenLastCalledWith('PeriodicReports', { period: 'weekly', anchor: '2026-09-13' });
});

it('keeps dismissal failure visible so the user can retry', async () => {
  mockData.nudge = { id: 'n1', title: 'Review', message: 'Detail', actionPrompt: 'Review', trigger: 'review' };
  mockData.dismissNudge.mockRejectedValue(new Error('offline'));
  const screen = render(<DashboardScreen />);
  await act(async () => { fireEvent.press(screen.getByText('Not now')); });
  expect(await screen.findByText('Could not dismiss this update. Try again.')).toBeTruthy();
});

it.each(['create','edit'] as const)('keeps monthly help on request while a queued %s changes today locally',kind=>{
 const alert=jest.spyOn(Alert,'alert').mockImplementation(()=>{});
 mockUser={name:'Test',country:'KW',currency:'KWD'};
 const baseline={...entries[0],id:'owned-existing',amount:1.235,syncStatus:'synced'};
 mockData.transactions=kind==='create'?[baseline,{...baseline,id:'owned-new',amount:2.346,syncStatus:'pending'}]
  :[{...baseline,amount:3.581,syncStatus:'pending'}];
 mockData.summary={expenses:1.235};
 const ui=render(<DashboardScreen/>);
 const card=within(ui.UNSAFE_getByType(BalanceCard));
 expect(card.getByText(/3\.581/)).toBeTruthy();
 expect(card.getByText(/1\.235/)).toBeTruthy();
 expect(card.queryByText(/Last synced total/)).toBeNull();
 expect(alert).not.toHaveBeenCalled();
 fireEvent.press(card.getByRole('button',{name:'About this monthly total'}));
 expect(alert).toHaveBeenCalledWith('Spent this month','This total shows the latest entries saved to your account. Changes waiting to update may not appear yet.');
 expect(mockData.summary.expenses).toBe(1.235);
 alert.mockRestore();
});

it('keeps the dashboard free of permanent sync notes and preserves navigation',()=>{
 mockData.transactions=entries.map(entry=>({...entry,syncStatus:'synced'}));
 const ui=render(<DashboardScreen/>);
 expect(ui.queryByText(/Last synced total/)).toBeNull();
 expect(ui.getByRole('button',{name:'About this monthly total'})).toBeTruthy();
 fireEvent.press(ui.getByText('Plan to payday →'));
 expect(mockNavigate).toHaveBeenLastCalledWith('Planning');
});
