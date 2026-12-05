/* eslint-disable @typescript-eslint/no-require-imports -- Isolate native dependencies. */
import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import SavingsGoalsScreen from '../accountant/SavingsGoalsScreen';
import * as api from '../../api/savingsGoals';

jest.mock('../../api/savingsGoals', () => ({
  getSavingsGoals: jest.fn(), contributeToGoal: jest.fn(), confirmGoalCurrency: jest.fn(),
  PendingGoalContributionError: class PendingGoalContributionError extends Error {},
}));
jest.mock('../../i18n/LanguageContext', () => ({ useLanguage: () => ({ phrase: (value: string) => value }) }));
jest.mock('../../context/PrivacyContext', () => ({ usePrivacy: () => ({ isPrivate: false, formatAmount: (value: number) => `USD${value}` }) }));
jest.mock('../../hooks/useLocale', () => ({ useLocale: () => ({ locale: { currency: 'USD', localeTag: 'en-US', symbol: '$', usesDecimalAmounts: true } }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('../../components/ScreenShell', () => ({ children }: { children: React.ReactNode }) => children);
jest.mock('../../components/ui/AnimatedEntry', () => ({ children }: { children: React.ReactNode }) => children);
jest.mock('../../hooks/useHaptics', () => ({ useHaptics: () => ({ light: jest.fn(), success: jest.fn(), error: jest.fn() }) }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ goBack: jest.fn() }), useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]) }));
jest.mock('../../lib/requestSession', () => ({ requestAccountId: () => 'alice', requestSessionRevision: () => 1 }));

const goal = { id: 'goal', userId: 'alice', name: 'Holiday', currency: 'USD',
  currentAmount: 200, targetAmount: 1000, percentage: 20, remainingAmount: 800,
  monthlyRequired: 0, isCompleted: false, targetDate: null, icon: 'flag', color: '#000', createdAt: '' };
beforeEach(() => { jest.clearAllMocks(); });

it('reloads current balances instead of replacing them with an older replay receipt', async () => {
  (api.getSavingsGoals as jest.Mock).mockResolvedValueOnce([goal]).mockResolvedValueOnce([{ ...goal, currentAmount: 250 }]);
  (api.contributeToGoal as jest.Mock).mockResolvedValue({ ...goal, currentAmount: 100 });
  const screen = render(<SavingsGoalsScreen />);
  await waitFor(() => expect(screen.getByText('200 USD')).toBeTruthy());
  fireEvent.press(screen.getByLabelText('Add to goal: Holiday'));
  fireEvent.changeText(screen.getByLabelText('Contribution amount'), '50');
  fireEvent.press(screen.getByText('Add Savings'));
  await waitFor(() => expect(screen.getByText('250 USD')).toBeTruthy());
  expect(api.contributeToGoal).toHaveBeenCalledWith('goal', 50);
  expect(screen.queryByText('100 USD')).toBeNull();
});

it('requires explicit historical currency confirmation before opening a contribution', async () => {
  (api.getSavingsGoals as jest.Mock).mockResolvedValue([{ ...goal, currency: null }]);
  (api.confirmGoalCurrency as jest.Mock).mockResolvedValue(goal);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const screen = render(<SavingsGoalsScreen />);
  await waitFor(() => expect(screen.getByText('200 Currency unconfirmed')).toBeTruthy());
  fireEvent.press(screen.getByLabelText('Add to goal: Holiday'));
  expect(api.confirmGoalCurrency).not.toHaveBeenCalled();
  expect(api.contributeToGoal).not.toHaveBeenCalled();
  expect(alert.mock.calls.at(-1)?.[1]).toContain('USD');
  await act(async () => { alert.mock.calls.at(-1)?.[2]?.[1]?.onPress?.(); });
  await waitFor(() => expect(api.confirmGoalCurrency).toHaveBeenCalledWith('goal', 'USD'));
  expect(api.contributeToGoal).not.toHaveBeenCalled();
  alert.mockRestore();
});

it('coalesces two taps before React renders the busy state', async () => {
  (api.getSavingsGoals as jest.Mock).mockResolvedValue([goal]);
  let finish!: (value: typeof goal) => void;
  (api.contributeToGoal as jest.Mock).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  const screen = render(<SavingsGoalsScreen />);
  await waitFor(() => expect(screen.getByLabelText('Add to goal: Holiday')).toBeTruthy());
  fireEvent.press(screen.getByLabelText('Add to goal: Holiday'));
  fireEvent.changeText(screen.getByLabelText('Contribution amount'), '50');
  act(() => {
    fireEvent.press(screen.getByText('Add Savings'));
    fireEvent.press(screen.getByText('Add Savings'));
  });
  expect(api.contributeToGoal).toHaveBeenCalledTimes(1);
  await act(async () => { finish(goal); });
});

it('excludes unconfirmed and different currencies from account totals', async () => {
  (api.getSavingsGoals as jest.Mock).mockResolvedValue([goal,
    { ...goal, id: 'euro', name: 'Euro goal', currency: 'EUR', currentAmount: 50 },
    { ...goal, id: 'older', name: 'Older goal', currency: null, currentAmount: 30 }]);
  const screen = render(<SavingsGoalsScreen />);
  await waitFor(() => expect(screen.getByText('USD200')).toBeTruthy());
  expect(screen.queryByText('USD280')).toBeNull();
  expect(screen.getByText('50 EUR')).toBeTruthy();
  expect(screen.getByText('Totals include only goals confirmed in USD.')).toBeTruthy();
});

it('displays all three recorded dinar decimals on a USD account without conversion',async()=>{
 (api.getSavingsGoals as jest.Mock).mockResolvedValue([{...goal,currency:'KWD',currentAmount:1.234,targetAmount:3.456,remainingAmount:2.222}]);
 const screen=render(<SavingsGoalsScreen/>);
 await waitFor(()=>expect(screen.getByText('1.234 KWD')).toBeTruthy());
 expect(screen.queryByText('1.23 KWD')).toBeNull();
});
it('hides values and contribution/edit controls for unknown future goal currency',async()=>{
 (api.getSavingsGoals as jest.Mock).mockResolvedValue([{...goal,currency:'FUTURE'}]);
 const screen=render(<SavingsGoalsScreen/>);
 await waitFor(()=>expect(screen.getByText('Could not load goals')).toBeTruthy());
 expect(screen.queryByText('200 FUTURE')).toBeNull();
 expect(screen.queryByLabelText('Add to goal: Holiday')).toBeNull();
 expect(screen.queryByLabelText('Edit Goal: Holiday')).toBeNull();
});
it('does not round historical unconfirmed three-place amounts',async()=>{
 (api.getSavingsGoals as jest.Mock).mockResolvedValue([{...goal,currency:null,currentAmount:1.234}]);
 const screen=render(<SavingsGoalsScreen/>);
 await waitFor(()=>expect(screen.getByText('1.234 Currency unconfirmed')).toBeTruthy());
});
