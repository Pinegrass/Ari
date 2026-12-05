/* eslint-disable @typescript-eslint/no-require-imports -- Jest factory reads the actual translation catalog. */
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import type { Language } from '../../i18n/languages';
import { translate, type MessageKey } from '../../i18n/catalog';
import type { Nudge } from '../../types';
import NudgeCard from '../NudgeCard';
import BalanceCard from '../BalanceCard';

let mockLanguage: Language = 'ar';
let mockPrivate = false;
jest.mock('../../i18n/LanguageContext', () => ({
  useLanguage: () => ({
    language: mockLanguage,
    t: (key: MessageKey) => require('../../i18n/catalog').translate(mockLanguage, key),
  }),
}));
jest.mock('../../context/PrivacyContext', () => ({ usePrivacy: () => ({ isPrivate: mockPrivate }) }));
jest.mock('../../hooks/useLocale', () => ({ useLocale: () => ({ formatCurrency: (value: number) => `£${value.toFixed(2)}` }) }));

const nudge: Nudge = {
  id: 'fictional', type: 'tip', emoji: '💡', title: 'راجع سجلك الأسبوعي',
  message: 'هذا مثال اختباري.', trigger: 'test', action: 'open_tomo',
  actionPrompt: 'test', experimentVariant: 'test',
};

beforeEach(() => { mockLanguage = 'ar'; mockPrivate = false; });

it('renders a coherent Arabic nudge label without Latin uppercase or tracking and keeps both actions accessible', () => {
  const onPress = jest.fn();
  const onDismiss = jest.fn();
  const ui = render(<NudgeCard nudge={nudge} onPress={onPress} onDismiss={onDismiss} compact />);
  const badge = ui.getByText('لاحظ تومو');
  expect(StyleSheet.flatten(badge.props.style)).toMatchObject({ flex: 1, letterSpacing: 0, textTransform: 'none', writingDirection: 'rtl' });
  expect(badge.props.numberOfLines).toBeUndefined();
  expect(badge.props.allowFontScaling).not.toBe(false);
  fireEvent.press(ui.getByRole('button', { name: `لاحظ تومو: ${nudge.title}` }));
  fireEvent.press(ui.getByRole('button', { name: translate('ar', 'homeDismissNudge') }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledTimes(1);
});

it('keeps the complete Arabic monthly label flexible beside an amount and preserves Private Mode', () => {
  const onPlan = jest.fn();
  const ui = render(<BalanceCard spentToday={0} spentThisMonth={12.35} onPlan={onPlan} />);
  const label = ui.getByText('مصروفات هذا الشهر');
  expect(StyleSheet.flatten(label.props.style)).toMatchObject({ flexShrink: 1, flexGrow: 1 });
  expect(label.props.numberOfLines).toBeUndefined();
  expect(label.props.allowFontScaling).not.toBe(false);
  expect(ui.getByText('£12.35')).toBeTruthy();
  fireEvent.press(ui.getByRole('button'));
  expect(onPlan).toHaveBeenCalledTimes(1);
  mockPrivate = true;
  ui.rerender(<BalanceCard spentToday={0} spentThisMonth={12.35} onPlan={onPlan} />);
  expect(ui.queryByText('£12.35')).toBeNull();
  expect(ui.getAllByText('••••')).toHaveLength(2);
});

it('uses the corrected Portuguese labels in the actual catalog', () => {
  expect(translate('pt-BR', 'homeHideAmounts')).toBe('Ocultar valores');
  expect(translate('pt-BR', 'homeDismissNudge')).toBe('Ocultar esta sugestão do Tomo por 24 horas');
  expect(translate('pt-BR', 'push')).toBe('Notificações push');
  expect(translate('pt-BR', 'spendingNotice')).toBe('Variação dos gastos');
});

it.each([
  ['en','Last synced total. May exclude pending changes.'],
  ['hi','आखिरी सिंक की गई कुल रकम। इसमें लंबित बदलाव शामिल न भी हों।'],
  ['es','Último total sincronizado. Puede excluir cambios pendientes.'],
  ['fr','Dernier total synchronisé. Peut exclure les changements en attente.'],
  ['pt-BR','Último total sincronizado. Pode não incluir alterações pendentes.'],
  ['ar','آخر إجمالي تمت مزامنته. قد لا يشمل التغييرات المعلّقة.'],
] as const)('keeps the %s monthly snapshot note readable and amount-free in Private Mode', (language,note) => {
  mockLanguage=language;
  const onPlan=jest.fn();
  const ui=render(<BalanceCard spentToday={3.581} spentThisMonth={1.235} onPlan={onPlan}/>);
  const text=ui.getByText(note);
  expect(text.props.numberOfLines).toBeUndefined();
  expect(text.props.allowFontScaling).not.toBe(false);
  expect(StyleSheet.flatten(text.props.style)).toMatchObject({flexShrink:1,lineHeight:18});
  mockPrivate=true;
  ui.rerender(<BalanceCard spentToday={3.581} spentThisMonth={1.235} onPlan={onPlan}/>);
  expect(ui.getByText(note)).toBeTruthy();
  expect(ui.getAllByText('••••')).toHaveLength(2);
  expect(ui.queryByText('£3.58')).toBeNull();
  expect(ui.queryByText('£1.24')).toBeNull();
  fireEvent.press(ui.getByRole('button'));
  expect(onPlan).toHaveBeenCalledTimes(1);
});
