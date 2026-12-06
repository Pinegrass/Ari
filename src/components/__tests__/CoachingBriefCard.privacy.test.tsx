/* eslint-disable @typescript-eslint/no-require-imports -- Exercise the real six-language catalog. */
import React from 'react';
import {TouchableOpacity, Text} from 'react-native';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CoachingBriefCard from '../CoachingBriefCard';
import {PrivacyProvider, usePrivacy} from '../../context/PrivacyContext';
import {getLatestBrief, type CoachingBrief, type BriefContent} from '../../api/coaching';
import {translate} from '../../i18n/catalog';
import type {Language} from '../../i18n/languages';

let mockLanguage: Language = 'en';
jest.mock('../../api/coaching', () => ({getLatestBrief: jest.fn()}));
jest.mock('../../hooks/useLocale', () => ({useLocale: () => ({locale: {currency: 'USD'}})}));
jest.mock('../../lib/analytics', () => ({setPrivacyEnabled: jest.fn()}));
jest.mock('../../lib/widgetData', () => ({setWidgetPrivacy: jest.fn()}));
jest.mock('../ui/Icon', () => ({__esModule: true, default: () => null}));
jest.mock('../../i18n/LanguageContext', () => ({useLanguage: () => ({
  phrase: (text: string) => text,
  t: (key: Parameters<typeof translate>[1]) => require('../../i18n/catalog').translate(mockLanguage, key),
})}));

function Toggle() {
  const {togglePrivate} = usePrivacy();
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel="Toggle privacy" onPress={togglePrivate}><Text>Toggle privacy</Text></TouchableOpacity>;
}
function Subject() {return <PrivacyProvider><Toggle/><CoachingBriefCard/></PrivacyProvider>;}

beforeEach(() => {
  jest.clearAllMocks(); mockLanguage = 'en';
  (AsyncStorage.getItem as jest.Mock).mockResolvedValue('1');
  (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
});

it.each(['weekly_brief', 'monthly_review'] as const)('masks legacy %s narrative from text and accessibility across runtime toggles', async reportType => {
  const content: BriefContent = {
    summary: 'Recorded ₹1,234.56 toward the private Holiday goal.',
    insights: [
      {type: 'trend', text: 'Food category total AED 125.50'},
      {type: 'saving', text: 'Goal progress KWD 9.876'},
      {type: 'anomaly', text: 'Private merchant amount JPY 4500'},
    ],
    actions: ['Review the private goal target 2,500.00', 'Record an entry of 12.34', 'Compare the hidden 87.65 amount'],
  };
  let reply!: (value: {brief: CoachingBrief}) => void;
  jest.mocked(getLatestBrief).mockImplementation(() => new Promise(resolve => {reply = resolve;}));
  const ui = render(<Subject/>);
  await waitFor(() => expect(getLatestBrief).toHaveBeenCalledTimes(1));
  await act(async () => {reply({brief: {id: 'fictional-brief', userId: 'fictional-owner', type: reportType,
    content, periodStart: '2026-11-01', periodEnd: '2026-11-30', modelUsed: null, tokensUsed: null,
    isRead: false, createdAt: '2026-12-06T00:00:00Z'}});});
  const title = reportType === 'monthly_review' ? 'Monthly review' : 'Weekly brief';
  const privateText = [content.summary, ...content.insights.map(insight => insight.text), ...content.actions];

  for (const language of ['en', 'hi', 'es', 'fr', 'pt-BR', 'ar'] as Language[]) {
    mockLanguage = language; ui.rerender(<Subject/>);
    expect(ui.getByLabelText(translate(language, 'private'))).toBeTruthy();
    expect(ui.queryByRole('button', {name: title})).toBeNull();
    const visibleAndAccessible = JSON.stringify(ui.toJSON());
    for (const text of privateText) expect(visibleAndAccessible).not.toContain(text);
    for (const amount of ['1,234.56', '125.50', '9.876', '4500', '2,500.00', '12.34', '87.65']) expect(visibleAndAccessible).not.toContain(amount);
  }

  fireEvent.press(ui.getByRole('button', {name: 'Toggle privacy'}));
  expect(ui.getByText(content.summary)).toBeTruthy();
  expect(ui.queryByText(content.insights[2].text)).toBeNull();
  fireEvent.press(ui.getByRole('button', {name: title}));
  expect(ui.getByText(content.insights[2].text)).toBeTruthy();
  expect(ui.getByText(content.actions[2])).toBeTruthy();
  fireEvent.press(ui.getByRole('button', {name: 'Toggle privacy'}));
  const masked = JSON.stringify(ui.toJSON());
  for (const text of privateText) expect(masked).not.toContain(text);
  expect(ui.queryByRole('button', {name: title})).toBeNull();
  fireEvent.press(ui.getByRole('button', {name: 'Toggle privacy'}));
  expect(ui.getByText(content.summary)).toBeTruthy();
  expect(ui.getByText(content.insights[2].text)).toBeTruthy();
  expect(ui.getByText(content.actions[2])).toBeTruthy();
  expect(getLatestBrief).toHaveBeenCalledTimes(1);
});
