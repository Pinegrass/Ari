import React from 'react';
import { Text } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { createNavigatorFactory, NavigationContainer, StackRouter, TabRouter, useNavigationBuilder } from '@react-navigation/native';
import SyncReviewScreen from '../accountant/SyncReviewScreen';
import { localStore } from '../../lib/localStore';
import { ledgerStorage } from '../../lib/ledgerStorage';
import { flushPending } from '../../lib/syncEngine';

jest.mock('../../i18n/LanguageContext', () => ({ useLanguage: () => ({ phrase: (text: string) => text }) }));
jest.mock('../../context/PrivacyContext', () => ({ usePrivacy: () => ({ formatAmount: String }) }));
jest.mock('../../components/ScreenShell', () => ({ children }: { children: React.ReactNode }) => children);
jest.mock('../../context/DataContext', () => ({ useData: () => ({ fetchTransactions: jest.fn() }) }));
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'owned-review-fixture' } }) }));
jest.mock('../../lib/requestSession', () => ({ requestAccountId: () => 'owned-review-fixture', requestSessionRevision: () => 1 }));
jest.mock('../../api/auth', () => ({ getMe: jest.fn() }));
jest.mock('../../lib/localStore', () => ({ localStore: { getPending: jest.fn(), resolveConflict: jest.fn(), recoverOwnedLegacy: jest.fn() } }));
jest.mock('../../lib/ledgerStorage', () => ({ ledgerStorage: { inspectLegacy: jest.fn() } }));
jest.mock('../../lib/syncEngine', () => ({ flushPending: jest.fn() }));
jest.mock('../../utils/exportFiles', () => ({ buildLegacyRecoveryCsv: jest.fn(), saveOrShareFile: jest.fn() }));

// Exercise the installed navigation library's real stack/tab routers and screen
// contexts. Only the native transition/tab-bar chrome is replaced. This matches
// MainNavigator's Tabs(Accountant) -> SyncReview history, not an invented route.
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
function AccountantTab() { return <Text>Returned to Accountant tab</Text>; }
function DashboardTab() { return <Text>Unexpected Dashboard destination</Text>; }
function AccountTabs() {
  return <Tabs.Navigator><Tabs.Screen name="Dashboard" component={DashboardTab} /><Tabs.Screen name="Accountant" component={AccountantTab} /></Tabs.Navigator>;
}
function openReview() {
  return render(<NavigationContainer initialState={{ index: 1, routes: [
    { name: 'Tabs', state: { index: 1, routes: [{ name: 'Dashboard' }, { name: 'Accountant' }] } },
    { name: 'SyncReview' },
  ] }}><Stack.Navigator><Stack.Screen name="Tabs" component={AccountTabs} /><Stack.Screen name="SyncReview" component={SyncReviewScreen} /></Stack.Navigator></NavigationContainer>);
}

beforeEach(() => {
  jest.clearAllMocks();
  (localStore.getPending as jest.Mock).mockResolvedValue([]);
  (ledgerStorage.inspectLegacy as jest.Mock).mockResolvedValue({ owned: 0, unresolved: 0 });
});

it('returns to the actual Accountant tab using the accessible app Back control', async () => {
  const screen = openReview();
  await screen.findByText('No entries need review.');
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText('Returned to Accountant tab');
  expect(screen.queryByText('Unexpected Dashboard destination')).toBeNull();
  expect(screen.queryByText('Sync review')).toBeNull();
  expect(localStore.resolveConflict).not.toHaveBeenCalled();
  expect(flushPending).not.toHaveBeenCalled();
});

it('can leave while saved entries are loading without resolving or discarding them', async () => {
  let finish: (rows: unknown[]) => void = () => {};
  (localStore.getPending as jest.Mock).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const screen = openReview();
  await screen.findByLabelText('Loading saved entries');
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText('Returned to Accountant tab');
  await act(async () => { finish([{ id: 'pending-owned', userId: 'owned-review-fixture', description: 'Pending saved work', syncStatus: 'failed' }]); });
  await waitFor(() => expect(screen.queryByText('Pending saved work')).toBeNull());
  expect(localStore.resolveConflict).not.toHaveBeenCalled();
  expect(localStore.recoverOwnedLegacy).not.toHaveBeenCalled();
  expect(flushPending).not.toHaveBeenCalled();
});

it('can leave an actual conflict without choosing either stored version', async () => {
  (localStore.getPending as jest.Mock).mockResolvedValue([{ id: 'pending-owned', userId: 'owned-review-fixture',
    description: 'Owned review draft', amount: 5, date: '2026-12-05', category: 'food', syncStatus: 'failed',
    conflict: { amount: 6, date: '2026-12-05', category: 'food' } }]);
  const screen = openReview();
  await screen.findByText('Owned review draft');
  expect(screen.getByRole('button', { name: 'Reapply my version' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Use server version' })).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText('Returned to Accountant tab');
  expect(localStore.resolveConflict).not.toHaveBeenCalled();
  expect(flushPending).not.toHaveBeenCalled();
});

it('keeps the app Back control usable when stored review data cannot be loaded', async () => {
  (localStore.getPending as jest.Mock).mockRejectedValue(new Error('Synthetic unreadable store'));
  const screen = openReview();
  await screen.findByText('Saved transaction data needs recovery before sync review.');
  fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  await screen.findByText('Returned to Accountant tab');
  expect(localStore.resolveConflict).not.toHaveBeenCalled();
  expect(localStore.recoverOwnedLegacy).not.toHaveBeenCalled();
});
