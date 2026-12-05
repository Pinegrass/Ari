/* eslint-disable @typescript-eslint/no-require-imports -- Native widget primitives. */
import React from 'react';
import { render } from '@testing-library/react-native';
import { renderAriWidget } from '../AriWidget';
import type { OwnedWidgetSnapshot } from '../../lib/widgetData';
import {formatCurrency,getLocale} from '../../utils/locale';

jest.mock('react-native-android-widget', () => {
  const { Text, View } = require('react-native');
  return {
    FlexWidget: ({ children, accessibilityLabel }: { children: React.ReactNode; accessibilityLabel?: string }) => <View accessibilityLabel={accessibilityLabel}>{children}</View>,
    TextWidget: ({ text }: { text: string }) => <Text>{text}</Text>,
  };
});

const snapshot: OwnedWidgetSnapshot = { version: 2, ownerId: 'u1', country: 'US', currency: 'USD',
  language: 'en', spentToday: 12.34, spentThisMonth: 12.34, monthBudget: 50.55,
  budgetFraction: 12.34 / 50.55, overBudget: false, updatedAt: '2026-12-02T00:00:00Z' };

it.each([['US', 'USD', '$12.34'], ['GB', 'GBP', '£12.34']])(
  'retains minor units and the account currency for %s', (country, currency, expected) => {
    const screen = render(renderAriWidget({ ...snapshot, country, currency }));
    expect(screen.getByText(expected)).toBeTruthy();
    expect(screen.queryByText(/₹/)).toBeNull();
  },
);

it('shows no cached amount when visibility cannot be established', () => {
  const screen = render(renderAriWidget(null));
  expect(screen.getByText('••••')).toBeTruthy();
  expect(screen.queryByText(/[$₹£]/)).toBeNull();
});

it.each([['JP','JPY',125,0],['KW','KWD',1.001,3],['PA','USD',12.34,2]])(
  'renders selected %s/%s with its canonical exponent', (country,currency,amount,currencyMinorUnit) => {
    const current={...snapshot,country,currency,currencyMinorUnit,reportTimezone:'UTC',spentToday:amount,spentThisMonth:amount,monthBudget:0};
    const screen=render(renderAriWidget(current));
    expect(screen.getByText(formatCurrency(amount,getLocale(country,currency,'en')))).toBeTruthy();
  });

it('masks unsupported or unverified expanded metadata instead of formatting a fallback currency',()=>{
  const screen=render(renderAriWidget({...snapshot,country:'KW',currency:'KWD',spentToday:1.001}));
  expect(screen.getByText('••••')).toBeTruthy();expect(screen.queryByText(/1\.001/)).toBeNull();
});

it('uses the recorded app language for widget labels', () => {
  const screen = render(renderAriWidget({ ...snapshot, language: 'ar' }));
  expect(screen.getAllByText(/[\u0600-\u06ff]/).length).toBeGreaterThan(0);
  expect(screen.queryByText('Spent today')).toBeNull();
});

it('retains the chosen language while financial details are masked', () => {
  const screen = render(renderAriWidget(null, 'ar'));
  expect(screen.getByText('المصروفات المسجلة اليوم')).toBeTruthy();
  expect(screen.getByText('••••')).toBeTruthy();
});

it('exposes only visible localized amounts and budget to screen readers', () => {
 const screen=render(renderAriWidget(snapshot));
 expect(screen.getByLabelText(/Recorded spending today: \$12.34/)).toBeTruthy();
 expect(screen.getByLabelText(/Recorded spending this month: \$12.34 \/ \$50.55/)).toBeTruthy();
 screen.unmount();
 const hidden=render(renderAriWidget(null));
 expect(hidden.getByLabelText(/Recorded spending today: ••••/)).toBeTruthy();
 expect(hidden.queryByLabelText(/12.34|50.55/)).toBeNull();
});
