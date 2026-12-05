import React from 'react';
import { Text } from 'react-native';
import { act, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PrivacyProvider, usePrivacy } from '../PrivacyContext';
jest.mock('../../lib/analytics', () => ({setPrivacyEnabled:jest.fn()}));
let mockCountry = 'IN';
jest.mock('../../hooks/useLocale', () => ({ useLocale: () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  locale: require('../../utils/locale').getLocale(mockCountry),
}) }));
beforeEach(() => { mockCountry = 'IN'; });
function Probe() { const {isPrivate} = usePrivacy(); return <Text>{isPrivate ? 'masked' : 'visible'}</Text>; }
it('keeps figures masked until the stored preference loads', async () => {
  let resolve!: (value:string|null)=>void;
  (AsyncStorage.getItem as jest.Mock).mockReturnValueOnce(new Promise<string|null>(done=>{resolve=done;}));
  const screen=render(<PrivacyProvider><Probe /></PrivacyProvider>);
  expect(screen.getByText('masked')).toBeTruthy();
  await act(async()=>{resolve('0');});
  await waitFor(()=>expect(screen.getByText('visible')).toBeTruthy());
});
it('keeps figures masked when preferences cannot be read', async () => {
  (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('unavailable'));
  const screen=render(<PrivacyProvider><Probe /></PrivacyProvider>);
  await act(async()=>{});
  expect(screen.getByText('masked')).toBeTruthy();
});

function MoneyProbe() {
  const { formatAmount } = usePrivacy();
  return <Text>{formatAmount(12.34)}</Text>;
}
it.each([['IN', '₹12.34'], ['US', '$12.34'], ['GB', '£12.34'], ['AU', '$12.34']])(
  'formats the visible account currency for %s', async (country, expected) => {
    mockCountry = country;
    (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('0');
    const view = render(<PrivacyProvider><MoneyProbe /></PrivacyProvider>);
    await waitFor(() => expect(view.getByText(expected)).toBeTruthy());
  },
);
it('updates currency after an account changes and retains masking', async () => {
  (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('0');
  const view = render(<PrivacyProvider><MoneyProbe /></PrivacyProvider>);
  await waitFor(() => expect(view.getByText('₹12.34')).toBeTruthy());
  mockCountry = 'US';
  view.rerender(<PrivacyProvider><MoneyProbe /></PrivacyProvider>);
  expect(view.getByText('$12.34')).toBeTruthy();
  view.unmount();
  (AsyncStorage.getItem as jest.Mock).mockResolvedValueOnce('1');
  const privateView = render(<PrivacyProvider><MoneyProbe /></PrivacyProvider>);
  await act(async () => {});
  expect(privateView.getByText('••••')).toBeTruthy();
});
