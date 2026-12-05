/* eslint-disable @typescript-eslint/no-require-imports -- Native-only presentation dependencies are isolated. */
import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { createNavigatorFactory, NavigationContainer, StackRouter, TabRouter, useNavigationBuilder } from '@react-navigation/native';
import * as WebBrowser from 'expo-web-browser';
import LinkBankScreen from '../LinkBankScreen';
import LinkBankConsentScreen from '../LinkBankConsentScreen';
import LinkBankConsentDetailScreen from '../LinkBankConsentDetailScreen';
import TaxUnavailableScreen from '../accountant/TaxUnavailableScreen';
import GroupDetailScreen from '../GroupDetailScreen';
import AddSharedExpenseScreen from '../AddSharedExpenseScreen';
import ShareCaptureScreen from '../ShareCaptureScreen';
import * as aa from '../../api/aa';
import * as groups from '../../api/groups';
import { parseExpenseAI } from '../../api/parse';

jest.mock('../../i18n/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', phrase: (text: string) => text }) }));
jest.mock('../../components/ScreenShell', () => ({ children }: { children: React.ReactNode }) => children);
jest.mock('../../components/ui/AnimatedEntry', () => ({ children }: { children: React.ReactNode }) => children);
jest.mock('../../context/ThemeContext', () => ({ useColors: () => require('../../theme/tokens').color }));
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'owned-bank-fixture' } }) }));
const mockAddTransaction = jest.fn();
jest.mock('../../context/DataContext', () => ({ useData: () => ({ addTransaction: mockAddTransaction }) }));
jest.mock('../../context/PrivacyContext', () => ({ usePrivacy: () => ({ isPrivate: false, formatAmount: String }) }));
jest.mock('../../hooks/useHaptics', () => ({ useHaptics: () => ({ light: jest.fn() }) }));
jest.mock('../../hooks/useLocale', () => ({ useLocale: () => ({ formatDate: String }) }));
jest.mock('../../lib/analytics', () => ({ track: jest.fn() }));
jest.mock('../../api/aa', () => ({ getAaStatus: jest.fn(), getAaConsents: jest.fn(), getAaConsent: jest.fn(), createAaConsent: jest.fn(), syncAaConsent: jest.fn() }));
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'owned-navigation-draft' }));
jest.mock('../../api/groups', () => ({ getGroupDetail: jest.fn(), listSharedExpenses: jest.fn(), getBalances: jest.fn(), logSharedExpense: jest.fn(), createInvite: jest.fn(), settleSplit: jest.fn(), confirmUpiSettlement: jest.fn(), confirmGroupCurrency: jest.fn() }));
jest.mock('../../api/parse', () => ({ parseExpenseAI: jest.fn() }));

// Real installed stack/tab navigation and screen lifetimes, without native
// transition chrome. Bank entry originates from Settings; tax uses Accountant.
function HistoryStack({ children }: { children: React.ReactNode }) {
  const { state, descriptors, render: renderNavigation } = useNavigationBuilder(StackRouter, { children });
  return renderNavigation(descriptors[state.routes[state.index].key].render());
}
function HistoryTabs({ children }: { children: React.ReactNode }) {
  const { state, descriptors, render: renderNavigation } = useNavigationBuilder(TabRouter, { children });
  return renderNavigation(descriptors[state.routes[state.index].key].render());
}
const Stack = createNavigatorFactory(HistoryStack)();
const Tabs = createNavigatorFactory(HistoryTabs)();
function DashboardTab() { return <Text>Unexpected Dashboard</Text>; }
function AccountantTab() { return <Text>Returned to Accountant</Text>; }
function SettingsTab() { return <Text>Returned to Settings</Text>; }
function GroupList() { return <Text>Returned to groups</Text>; }
function AccountTabs() {
  return <Tabs.Navigator><Tabs.Screen name="Dashboard" component={DashboardTab} /><Tabs.Screen name="Accountant" component={AccountantTab} /><Tabs.Screen name="Settings" component={SettingsTab} /></Tabs.Navigator>;
}
type Destination = 'LinkBank' | 'LinkBankConsent' | 'LinkBankConsentDetail' | 'TaxEstimator' | 'GroupDetail' | 'AddSharedExpense' | 'ShareCapture';
function openRoute(destination: Destination) {
  const routes: {name: string; params?: object; state?: {index: number; routes: {name: string}[]}}[] = [
    { name: 'Tabs', state: { index: destination === 'TaxEstimator' ? 1 : 2, routes: [{ name: 'Dashboard' }, { name: 'Accountant' }, { name: 'Settings' }] } },
  ];
  if (destination === 'LinkBankConsent' || destination === 'LinkBankConsentDetail') routes.push({ name: 'LinkBank' });
  if (destination === 'GroupDetail' || destination === 'AddSharedExpense') routes.push({ name: 'Groups' });
  if (destination === 'AddSharedExpense') routes.push({ name: 'GroupDetail', params: { groupId: 'owned-group' } });
  const params = destination === 'LinkBankConsentDetail' ? { consentHandle: 'synthetic-consent' }
    : destination === 'GroupDetail' || destination === 'AddSharedExpense' ? { groupId: 'owned-group' }
    : destination === 'ShareCapture' ? { text: 'Fictional shared text only' } : undefined;
  routes.push({ name: destination, ...(params ? { params } : {}) });
  return render(<NavigationContainer initialState={{ index: routes.length - 1, routes }}><Stack.Navigator>
    <Stack.Screen name="Tabs" component={AccountTabs} /><Stack.Screen name="LinkBank" component={LinkBankScreen} />
    <Stack.Screen name="LinkBankConsent" component={LinkBankConsentScreen} /><Stack.Screen name="LinkBankConsentDetail" component={LinkBankConsentDetailScreen} />
    <Stack.Screen name="TaxEstimator" component={TaxUnavailableScreen} />
    <Stack.Screen name="Groups" component={GroupList} /><Stack.Screen name="GroupDetail" component={GroupDetailScreen} />
    <Stack.Screen name="AddSharedExpense" component={AddSharedExpenseScreen} /><Stack.Screen name="ShareCapture" component={ShareCaptureScreen} />
  </Stack.Navigator></NavigationContainer>);
}

beforeEach(() => {
  jest.clearAllMocks();
  (aa.getAaStatus as jest.Mock).mockResolvedValue({ enabled: false, linked: false });
  (aa.getAaConsents as jest.Mock).mockResolvedValue({ consents: [] });
  (aa.getAaConsent as jest.Mock).mockResolvedValue({ status: 'PENDING', fiTypes: [] });
  (groups.getGroupDetail as jest.Mock).mockResolvedValue({ id: 'owned-group', name: 'Owned shared group', currency: 'USD', createdBy: 'owned-bank-fixture', members: [{ id: 'owned-bank-fixture', name: 'Synthetic owner' }] });
  (groups.listSharedExpenses as jest.Mock).mockResolvedValue({ expenses: [] });
  (groups.getBalances as jest.Mock).mockResolvedValue({ currency: 'USD', nets: [], pairs: [] });
  (parseExpenseAI as jest.Mock).mockResolvedValue({ amount: 1, type: 'expense', category: 'food', description: 'Synthetic parse' });
});

it.each(['loading', 'error', 'disabled', 'enabled'] as const)('returns bank entry %s state to its actual Settings tab', async state => {
  if (state === 'loading') (aa.getAaStatus as jest.Mock).mockImplementationOnce(() => new Promise(() => {}));
  if (state === 'error') (aa.getAaStatus as jest.Mock).mockRejectedValueOnce(new Error('Synthetic unavailable service'));
  if (state === 'enabled') (aa.getAaStatus as jest.Mock).mockResolvedValueOnce({ enabled: true, linked: false });
  const screen = openRoute('LinkBank');
  if (state === 'loading') await screen.findByText('Checking bank linking…');
  if (state === 'error') await screen.findByText("Couldn't reach Ari");
  if (state === 'disabled') await screen.findByText("Bank linking isn't available yet");
  if (state === 'enabled') await screen.findByText('No bank linked yet');
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText('Returned to Settings');
  expect(screen.queryByText('Unexpected Dashboard')).toBeNull();
  expect(aa.createAaConsent).not.toHaveBeenCalled();
  expect(aa.syncAaConsent).not.toHaveBeenCalled();
});

it.each(['loading', 'error', 'loaded'] as const)('returns bank detail %s state to LinkBank without importing transactions', async state => {
  if (state === 'loading') (aa.getAaConsent as jest.Mock).mockImplementationOnce(() => new Promise(() => {}));
  if (state === 'error') (aa.getAaConsent as jest.Mock).mockRejectedValueOnce(new Error('Synthetic unavailable consent'));
  const screen = openRoute('LinkBankConsentDetail');
  if (state === 'loading') await screen.findByText('Loading bank link…');
  if (state === 'error') await screen.findByText("Couldn't load this bank link");
  if (state === 'loaded') await screen.findByText('Not active yet');
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText("Bank linking isn't available yet");
  expect(aa.syncAaConsent).not.toHaveBeenCalled();
  expect(aa.createAaConsent).not.toHaveBeenCalled();
});

it('exits the bank consent form before creating any bank permission', async () => {
  const screen = openRoute('LinkBankConsent');
  await screen.findByText('Approve bank access');
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText("Bank linking isn't available yet");
  expect(aa.createAaConsent).not.toHaveBeenCalled();
  expect(WebBrowser.openAuthSessionAsync).not.toHaveBeenCalled();
});

it('exits actual waiting state and cancels its local polling without syncing or revoking consent', async () => {
  (aa.createAaConsent as jest.Mock).mockResolvedValue({ consentHandle: 'synthetic-consent', redirectUrl: 'https://bank-approval.invalid/synthetic' });
  (WebBrowser.openAuthSessionAsync as jest.Mock).mockResolvedValue({ type: 'dismiss' });
  const intervals = jest.spyOn(globalThis, 'setInterval');
  const clear = jest.spyOn(globalThis, 'clearInterval');
  try {
    const screen = openRoute('LinkBankConsent');
    fireEvent.changeText(screen.getByPlaceholderText('9876543210@onemoney'), 'fictional@onemoney');
    fireEvent.press(screen.getByRole('button', { name: 'Continue to bank approval' }));
    await screen.findByText('Waiting for your bank approval…');
    const poll = intervals.mock.calls.findIndex(call => call[1] === 3000);
    expect(poll).toBeGreaterThanOrEqual(0);
    const handle = intervals.mock.results[poll].value;
    fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    await screen.findByText("Bank linking isn't available yet");
    await waitFor(() => expect(clear).toHaveBeenCalledWith(handle));
    expect(aa.createAaConsent).toHaveBeenCalledTimes(1);
    expect(aa.getAaConsent).not.toHaveBeenCalled();
    expect(aa.syncAaConsent).not.toHaveBeenCalled();
  } finally { intervals.mockRestore(); clear.mockRestore(); }
});

it('leaves the registered unavailable-tax route for Accountant without calculating anything', async () => {
  const screen = openRoute('TaxEstimator');
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText('Returned to Accountant');
  expect(screen.queryByText('Returned to Settings')).toBeNull();
  expect(aa.createAaConsent).not.toHaveBeenCalled();
});

it.each(['loading', 'error', 'currency', 'loaded'] as const)('returns group detail %s state to the group list without a financial action', async state => {
  if (state === 'loading') (groups.getGroupDetail as jest.Mock).mockImplementationOnce(() => new Promise(() => {}));
  if (state === 'error') (groups.getGroupDetail as jest.Mock).mockRejectedValueOnce(new Error('Synthetic inaccessible group'));
  if (state === 'currency') (groups.getGroupDetail as jest.Mock).mockResolvedValueOnce({ id: 'owned-group', name: 'Hidden group', currency: 'ZZZ', members: [] });
  const screen = openRoute('GroupDetail');
  if (state === 'error') await screen.findByText('Could not load group');
  if (state === 'currency') await screen.findByText('Update Ari to view this group’s currency safely.');
  if (state === 'loaded') await screen.findByText('Owned shared group');
  fireEvent.press(await screen.findByRole('button', { name: 'Back' }));
  await screen.findByText('Returned to groups');
  expect(groups.logSharedExpense).not.toHaveBeenCalled();
  expect(groups.settleSplit).not.toHaveBeenCalled();
  expect(groups.confirmGroupCurrency).not.toHaveBeenCalled();
});

it.each(['loading', 'error', 'unknown', 'unsupported', 'loaded'] as const)('leaves shared entry %s state for its group without saving a draft', async state => {
  if (state === 'loading') (groups.getGroupDetail as jest.Mock).mockImplementationOnce(() => new Promise(() => {}));
  if (state === 'error') (groups.getGroupDetail as jest.Mock).mockRejectedValueOnce(new Error('Synthetic inaccessible group'));
  if (state === 'unknown' || state === 'unsupported') (groups.getGroupDetail as jest.Mock).mockResolvedValueOnce({ id: 'owned-group', name: 'Unconfirmed group', currency: state === 'unknown' ? null : 'ZZZ', members: [] });
  const screen = openRoute('AddSharedExpense');
  if (state === 'error') await screen.findByText('Could not load group');
  if (state === 'unknown') await screen.findByText('Recorded currency unknown');
  if (state === 'unsupported') await screen.findByText('Update Ari to view this group’s currency safely.');
  if (state === 'loaded') {
    await screen.findByLabelText('Amount');
    fireEvent.changeText(screen.getByLabelText('Amount'), '12.34');
    fireEvent.changeText(screen.getByLabelText('Description'), 'Unsubmitted owned draft');
  }
  fireEvent.press(await screen.findByRole('button', { name: state === 'loaded' ? 'Cancel' : 'Back' }));
  await screen.findByText('Owned shared group');
  expect(groups.logSharedExpense).not.toHaveBeenCalled();
  expect(groups.settleSplit).not.toHaveBeenCalled();
});

it.each(['loading', 'error', 'parsed'] as const)('dismisses shared capture %s state through an accessible app control without saving', async state => {
  if (state === 'loading') (parseExpenseAI as jest.Mock).mockImplementationOnce(() => new Promise(() => {}));
  if (state === 'error') (parseExpenseAI as jest.Mock).mockRejectedValueOnce(new Error('Synthetic parsing failure'));
  const screen = openRoute('ShareCapture');
  if (state === 'error') await screen.findByText('Could not parse — add manually');
  if (state === 'parsed') await screen.findByText('Synthetic parse');
  fireEvent.press(await screen.findByRole('button', { name: 'Dismiss' }));
  await screen.findByText('Returned to Settings');
  expect(mockAddTransaction).not.toHaveBeenCalled();
});
