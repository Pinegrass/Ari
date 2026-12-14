import React from 'react';
import { act, render } from '@testing-library/react-native';
import { ActivityIndicator, Text as MockText } from 'react-native';
import RootNavigator from '../RootNavigator';

let mockAuth: { user: null | { id: string }; loading: boolean };
let mockBiometric: { isChecking: boolean; isAuthenticated: boolean };
jest.mock('../../context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../../hooks/useBiometric', () => ({ useBiometric: () => mockBiometric }));
jest.mock('@react-navigation/stack', () => ({ createStackNavigator: () => ({
  Navigator: ({ children }: { children: React.ReactNode }) => children,
  Screen: ({ name }: { name: string }) => <MockText>{name}</MockText>,
}) }));
jest.mock('../AuthNavigator', () => () => null);
jest.mock('../MainNavigator', () => () => null);
jest.mock('../../components/ui/Icon', () => () => null);
jest.mock('../../screens/AccountSetupScreen', () => ({
  __esModule: true, default: () => null, AccountServiceCheck: () => <MockText>Checking account</MockText>,
}));
jest.mock('../../screens/OnboardingScreen', () => function Demo() {
  return <MockText>Optional demo</MockText>;
});

it('isolates the guest route while authentication and biometric state resolve', async () => {
  mockAuth = { user: null, loading: true };
  mockBiometric = { isChecking: true, isAuthenticated: false };
  const app = render(<RootNavigator />);
  expect(app.UNSAFE_getByType(ActivityIndicator)).toBeDefined();
  mockAuth = { user: null, loading: false };
  app.rerender(<RootNavigator />);
  await act(async () => {});
  expect(app.getByText('Optional demo')).toBeTruthy();
  mockAuth = { user: { id: 'test' }, loading: false };
  app.rerender(<RootNavigator />);
  expect(app.queryByText('Optional demo')).toBeNull();
  expect(app.UNSAFE_getByType(ActivityIndicator)).toBeDefined();
  mockBiometric = { isChecking: false, isAuthenticated: false };
  app.rerender(<RootNavigator />);
  expect(app.getByText('Ari is Locked')).toBeTruthy();
  expect(app.queryByText('Checking account')).toBeNull();
  expect(app.queryByText('Main')).toBeNull();
  mockBiometric = { isChecking: false, isAuthenticated: true };
  app.rerender(<RootNavigator />);
  expect(app.getByText('Checking account')).toBeTruthy();
});
