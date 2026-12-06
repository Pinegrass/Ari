/* eslint-disable @typescript-eslint/no-require-imports -- Jest mock factories. */
import React from 'react';
import { Alert, Modal } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import AddTransactionScreen from '../AddTransactionScreen';
import ConfidenceConfirmSheet from '../../components/ConfidenceConfirmSheet';
import { apiRequest } from '../../api/client';
import { AI_PARSE_PERMISSION_TIMEOUT_MS, AI_PARSE_REQUEST_TIMEOUT_MS, type AiParseResult } from '../../api/parse';
import { observeRequestAccount, resetRequestSession } from '../../lib/requestSession';
import { getAiPermissionCopy } from '../../i18n/aiPermissionCopy';
import { phrase } from '../../i18n/phrases';
import type { Language } from '../../i18n/languages';
let mockLanguage: Language = 'en';

const mockAdd = jest.fn(), mockBack = jest.fn(), mockFetchCategories = jest.fn();
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: require('react-native').View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('../../context/DataContext', () => ({ useData: () => ({ addTransaction: mockAdd, userCategories: [], fetchUserCategories: mockFetchCategories }) }));
jest.mock('../../hooks/useLocale', () => ({ useLocale: () => ({ locale: require('../../utils/locale').getLocale('IN'), formatCurrency: (value: number) => `INR ${value}` }) }));
jest.mock('../../hooks/useVoiceInput', () => ({ useVoiceInput: () => ({ transcript: '', isAvailable: false }) }));
jest.mock('../../hooks/useHaptics', () => ({ useHaptics: () => ({ light: jest.fn(), success: jest.fn(), error: jest.fn() }) }));
jest.mock('../../components/CategoryPicker', () => () => null);
jest.mock('../../components/ui/Icon', () => () => null);
jest.mock('../../config/sentry', () => ({ addBreadcrumb: jest.fn() }));
jest.mock('../../i18n/LanguageContext', () => ({ useLanguage: () => ({ language: mockLanguage, phrase: (text: string) => require('../../i18n/phrases').phrase(mockLanguage, text) }) }));
jest.mock('../../api/client', () => ({ ...jest.requireActual('../../api/client'), apiRequest: jest.fn() }));
jest.mock('@react-native-community/datetimepicker', () => () => null);

const result: AiParseResult = { amount: 42, type: 'income', category: 'salary', merchant: 'Fictional shop', description: 'Example', date: '2026-12-06', confidence: 0.4, parseSource: 'ai', rawInput: 'Unrecognized example 42' };
const flush = async () => { await act(async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); }); };
function screen() { return render(<AddTransactionScreen {...({ navigation: { goBack: mockBack }, route: {} } as unknown as React.ComponentProps<typeof AddTransactionScreen>)} />); }
function open(view: ReturnType<typeof screen>) {
  fireEvent.press(view.getByRole('button', { name: phrase(mockLanguage, 'Add a note') }));
  fireEvent.changeText(view.getByPlaceholderText(phrase(mockLanguage, 'e.g. groceries, auto, electricity')), 'Unrecognized example 42');
  fireEvent.press(view.getByRole('button', { name: getAiPermissionCopy(mockLanguage).categorize }));
}
function allow(view: ReturnType<typeof screen>) { fireEvent.press(view.getByRole('button', { name: getAiPermissionCopy(mockLanguage).allow })); }
beforeEach(() => {
  jest.useFakeTimers(); jest.clearAllMocks(); mockLanguage = 'en'; resetRequestSession(); observeRequestAccount('fictional-owner');
  mockAdd.mockResolvedValue({ ok: true });
  jest.mocked(apiRequest).mockResolvedValue(result);
});
afterEach(() => { jest.useRealTimers(); });

it('uses one native modal for exact disclosure and low-confidence review; Allow is consumed once', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  const view = screen(); open(view);
  expect(view.getByText(getAiPermissionCopy('en').parse)).toBeTruthy();
  expect(apiRequest).not.toHaveBeenCalled();
  const approve = view.getByRole('button', { name: 'Allow this request' });
  fireEvent.press(approve); fireEvent.press(approve); await flush();
  expect(apiRequest).toHaveBeenCalledTimes(1);
  expect(alert).not.toHaveBeenCalled();
  expect(view.getByText('Confirm this category?')).toBeTruthy();
  expect(view.UNSAFE_getAllByType(Modal).filter(node => node.props.visible)).toHaveLength(1);
  expect(mockAdd).not.toHaveBeenCalled();
  fireEvent.press(view.getByLabelText("Confirm the AI's parse"));
  expect(view.getByText(/AI suggested these details/)).toBeTruthy();
  fireEvent.press(view.getByText('Done')); fireEvent.press(view.getByLabelText('Save entry')); await flush();
  expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({ amount: 42, type: 'income', category: 'salary', parseSource: 'ai' }));
  alert.mockRestore();
// Cold RN Modal/Button initialization measured 14.6s on the constrained host.
// Request deadlines themselves are advanced deterministically with fake timers.
}, 20_000);

it('declines without sending text and preserves the manual draft and final Save', async () => {
  const view = screen(); fireEvent.press(view.getByRole('button', { name: '9' })); open(view);
  fireEvent.press(view.getAllByRole('button', { name: 'Cancel' }).at(-1)!); await flush();
  expect(apiRequest).not.toHaveBeenCalled();
  expect(view.getByPlaceholderText('e.g. groceries, auto, electricity').props.value).toBe('Unrecognized example 42');
  fireEvent.press(view.getByText('Done')); fireEvent.press(view.getByLabelText('Save entry')); await flush();
  expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({ amount: 9, description: 'Unrecognized example 42', type: 'expense' }));
});

it('bounds unanswered permission and asks again rather than reusing an expired decision', async () => {
  const view = screen(); open(view);
  await act(async () => { jest.advanceTimersByTime(AI_PARSE_PERMISSION_TIMEOUT_MS); });
  expect(apiRequest).not.toHaveBeenCalled();
  expect(view.getByText(getAiPermissionCopy('en').failed)).toBeTruthy();
  fireEvent.press(view.getByRole('button', { name: 'Suggest with AI' }));
  expect(view.getByRole('button', { name: 'Allow this request' })).toBeTruthy();
  expect(apiRequest).not.toHaveBeenCalled();
  fireEvent.press(view.getByText('Done')); await flush();
});

it('bounds a stalled request, permits retry with fresh consent and ignores the old finally/result', async () => {
  let finish!: (value: AiParseResult) => void;
  jest.mocked(apiRequest).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const view = screen(); open(view); allow(view); await flush();
  const signal = jest.mocked(apiRequest).mock.calls[0][1]!.signal!;
  await act(async () => { jest.advanceTimersByTime(AI_PARSE_REQUEST_TIMEOUT_MS); });
  expect(signal.aborted).toBe(true);
  expect(view.getByText(getAiPermissionCopy('en').failed)).toBeTruthy();
  fireEvent.press(view.getByRole('button', { name: 'Suggest with AI' }));
  expect(apiRequest).toHaveBeenCalledTimes(1);
  await act(async () => { finish(result); });
  expect(view.getByRole('button', { name: 'Allow this request' })).toBeTruthy();
  expect(view.queryByText('Confirm this category?')).toBeNull();
  allow(view); await flush(); expect(apiRequest).toHaveBeenCalledTimes(2);
});

it.each(['Done', 'edit', 'owner', 'unmount'] as const)('ignores a delayed suggestion after %s', async action => {
  let finish!: (value: AiParseResult) => void;
  jest.mocked(apiRequest).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const view = screen(); open(view); allow(view); await flush();
  if (action === 'Done') fireEvent.press(view.getByText('Done'));
  if (action === 'edit') fireEvent.changeText(view.getByPlaceholderText('Extra note (optional)'), 'Keep my note');
  if (action === 'owner') { resetRequestSession(); observeRequestAccount('other-owner'); }
  if (action === 'unmount') view.unmount();
  await act(async () => { finish(result); });
  if (action !== 'unmount') expect(view.queryByText('Confirm this category?')).toBeNull();
  expect(mockAdd).not.toHaveBeenCalled();
});

it('rejects an already displayed confirmation after same-owner logout/relogin', async () => {
  const view = screen(); fireEvent.press(view.getByRole('button', { name: '9' })); open(view); allow(view); await flush();
  const confirm = view.getByLabelText("Confirm the AI's parse");
  resetRequestSession(); observeRequestAccount('fictional-owner'); fireEvent.press(confirm);
  fireEvent.press(view.getByText('Done')); fireEvent.press(view.getByLabelText('Save entry')); await flush();
  expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({ amount: 9, type: 'expense', category: 'food' }));
});

it('invalidates a displayed suggestion on manual note edit, including a captured old confirm handler', async () => {
  const view = screen(); fireEvent.press(view.getByRole('button', { name: '9' })); open(view); allow(view); await flush();
  const confirm = view.UNSAFE_getByType(ConfidenceConfirmSheet).props.onConfirm;
  fireEvent.changeText(view.getByPlaceholderText('Extra note (optional)'), 'My own note');
  act(() => { confirm(); });
  expect(view.queryByText('Confirm this category?')).toBeNull();
  fireEvent.press(view.getByText('Done')); fireEvent.press(view.getByLabelText('Save entry')); await flush();
  expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({ amount: 9, type: 'expense', category: 'food', note: 'My own note', merchant: null, parseSource: undefined }));
});

it('recovers from a provider failure with the draft intact and requires new permission to retry', async () => {
  jest.mocked(apiRequest).mockRejectedValueOnce(new Error('unavailable'));
  const view = screen(); open(view); allow(view); await flush();
  expect(view.getByText(getAiPermissionCopy('en').failed)).toBeTruthy();
  expect(view.getByPlaceholderText('e.g. groceries, auto, electricity').props.value).toBe('Unrecognized example 42');
  fireEvent.press(view.getByRole('button', { name: 'Suggest with AI' }));
  expect(apiRequest).toHaveBeenCalledTimes(1);
  expect(view.getByRole('button', { name: 'Allow this request' })).toBeTruthy();
  fireEvent.press(view.getByText('Done')); await flush();
});

it('shows high-confidence feedback, keeps an existing manual amount and never auto-saves', async () => {
  jest.mocked(apiRequest).mockResolvedValue({ ...result, confidence: 0.95 });
  const view = screen(); fireEvent.press(view.getByRole('button', { name: '9' })); open(view); allow(view); await flush();
  expect(view.getByText(/AI suggested these details/)).toBeTruthy(); expect(mockAdd).not.toHaveBeenCalled();
  fireEvent.press(view.getByText('Done')); fireEvent.press(view.getByLabelText('Save entry')); await flush();
  expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({ amount: 9, type: 'income', category: 'salary' }));
});

it.each(['en', 'hi', 'es', 'fr', 'pt-BR', 'ar'] as const)('keeps the exact %s disclosure and localizes the inline review', async language => {
  mockLanguage = language;
  const view = screen(); open(view);
  const copy = getAiPermissionCopy(language);
  expect(view.getByText(copy.title)).toBeTruthy(); expect(view.getByText(copy.parse)).toBeTruthy();
  expect(apiRequest).not.toHaveBeenCalled();
  allow(view); await flush();
  expect(view.getByText(phrase(language, 'Confirm this category?'))).toBeTruthy();
  expect(view.getByText(phrase(language, 'Salary'))).toBeTruthy();
  expect(view.UNSAFE_getAllByType(Modal).filter(node => node.props.visible)).toHaveLength(1);
  fireEvent.press(view.getByText(phrase(language, 'Done'))); await flush();
});
