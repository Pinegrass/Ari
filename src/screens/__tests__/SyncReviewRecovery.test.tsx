/* eslint-disable @typescript-eslint/no-require-imports -- Jest isolates this screen's dependencies. */
import React from 'react';
import { Alert, Linking } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import SyncReviewScreen from '../accountant/SyncReviewScreen';
import { getMe } from '../../api/auth';
import { ledgerStorage } from '../../lib/ledgerStorage';
import { localStore } from '../../lib/localStore';
import { saveOrShareFile } from '../../utils/exportFiles';

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
  useNavigation: () => ({ goBack: jest.fn() }),
}));
let mockPrivate = false;
let mockAccount = 'alice';
let mockSession = 1;
jest.mock('../../i18n/LanguageContext', () => ({ useLanguage: () => ({ phrase: (text: string) => text }) }));
jest.mock('../../context/PrivacyContext', () => ({ usePrivacy: () => ({ formatAmount: (amount: number) => mockPrivate ? '••••' : String(amount) }) }));
jest.mock('../../components/ScreenShell', () => ({ children }: { children: React.ReactNode }) => children);
jest.mock('../../context/DataContext', () => ({ useData: () => ({ fetchTransactions: jest.fn() }) }));
jest.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: mockAccount } }) }));
jest.mock('../../lib/requestSession', () => ({
  requestAccountId: () => mockAccount, requestSessionRevision: () => mockSession,
}));
jest.mock('../../api/auth', () => ({ getMe: jest.fn() }));
jest.mock('../../lib/localStore', () => ({ localStore: {
  getPending: jest.fn(), recoverOwnedLegacy: jest.fn(), resolveConflict: jest.fn(),
} }));
jest.mock('../../lib/ledgerStorage', () => ({ ledgerStorage: {
  inspectLegacy: jest.fn(), ownedLegacyRows: jest.fn(),
} }));
jest.mock('../../lib/syncEngine', () => ({ flushPending: jest.fn() }));
jest.mock('../../utils/exportFiles', () => ({
  buildLegacyRecoveryCsv: jest.fn(() => 'safe csv'), saveOrShareFile: jest.fn(),
}));

const older = { id: 'owned', userId: 'alice', amount: 10, type: 'expense',
  date: '2026-10-02', category: 'food', description: 'owned', note: '' };
jest.setTimeout(15000);

beforeEach(() => {
  mockPrivate = false;
  mockAccount = 'alice';
  mockSession = 1;
  jest.clearAllMocks();
  (localStore.getPending as jest.Mock).mockResolvedValue([]);
  (ledgerStorage.inspectLegacy as jest.Mock).mockResolvedValue({ owned: 1, unresolved: 1 });
  (ledgerStorage.ownedLegacyRows as jest.Mock).mockResolvedValue([older]);
  (localStore.recoverOwnedLegacy as jest.Mock).mockResolvedValue(1);
  (saveOrShareFile as jest.Mock).mockResolvedValue('saved');
});

it('shows unresolved rows without details and refuses export when fresh account verification fails', async () => {
  (getMe as jest.Mock).mockRejectedValue(new Error('expired'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const screen = render(<SyncReviewScreen />);
  await waitFor(() => expect(screen.getByText('1 linked to this account; 1 need separate ownership review.')).toBeTruthy());
  expect(screen.queryByText('foreign')).toBeNull();
  fireEvent.press(screen.getByText('Export my linked entries'));
  await act(async () => { alert.mock.calls.at(-1)?.[2]?.[1]?.onPress?.(); });
  await waitFor(() => expect(screen.getByText('Export could not finish. Original older data is still on this device.')).toBeTruthy());
  expect(saveOrShareFile).not.toHaveBeenCalled();
  expect(localStore.recoverOwnedLegacy).not.toHaveBeenCalled();
  alert.mockRestore();
});

it('exports only account-bound rows after a fresh matching /me response', async () => {
  (getMe as jest.Mock).mockResolvedValue({ id: 'alice' });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const screen = render(<SyncReviewScreen />);
  await waitFor(() => expect(screen.getByText('Export my linked entries')).toBeTruthy());
  fireEvent.press(screen.getByText('Export my linked entries'));
  await act(async () => { alert.mock.calls.at(-1)?.[2]?.[1]?.onPress?.(); });
  await waitFor(() => expect(saveOrShareFile).toHaveBeenCalledWith(
    expect.stringContaining('ari-legacy-recovery-'), 'safe csv', 'text/csv'));
  expect(ledgerStorage.ownedLegacyRows).toHaveBeenCalledWith('alice');
  alert.mockRestore();
});

it('opens support without attaching account or financial data', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  const screen = render(<SyncReviewScreen />);
  await waitFor(() => expect(screen.getByText('Contact support about unlinked entries')).toBeTruthy());
  fireEvent.press(screen.getByText('Contact support about unlinked entries'));
  expect(open).toHaveBeenCalledWith('mailto:dev@pinegrass.in?subject=Legacy%20transaction%20recovery');
  open.mockRestore();
});


it('masks both versions while privacy mode is enabled', async () => {
  mockPrivate = true;
  (localStore.getPending as jest.Mock).mockResolvedValue([{ ...older, syncStatus: 'failed',
    conflict: { ...older, amount: 123456.78 } }]);
  const screen = render(<SyncReviewScreen />);
  await waitFor(() => expect(screen.getByText(/Your saved version: ••••/)).toBeTruthy());
  expect(screen.getByText(/Server version: ••••/)).toBeTruthy();
  expect(screen.queryByText(/123456/)).toBeNull();
});


it('hides previous account rows and ignores their late loading result after an account switch', async () => {
  let finishAlice: (rows: unknown[]) => void = () => {};
  (localStore.getPending as jest.Mock).mockImplementationOnce(() => new Promise(resolve => { finishAlice = resolve; }));
  const screen = render(<SyncReviewScreen />);
  mockAccount = 'bob';
  mockSession++;
  screen.rerender(<SyncReviewScreen />);
  await act(async () => { finishAlice([{ ...older, description: 'Alice private entry', syncStatus: 'failed' }]); });
  await waitFor(() => expect(screen.getByText('No entries need review.')).toBeTruthy());
  expect(screen.queryByText('Alice private entry')).toBeNull();
});
