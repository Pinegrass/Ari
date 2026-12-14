import { act, renderHook } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager, Platform } from 'react-native';
import { reloadAppAsync } from 'expo';
import { LanguageProvider, useLanguage } from '../LanguageContext';

jest.mock('expo', () => ({ reloadAppAsync: jest.fn() }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'ar-SA' }] }));

afterEach(() => { jest.restoreAllMocks(); });

it('restores Arabic on repeated iOS launches without restarting the runtime', async () => {
  expect(Platform.OS).toBe('ios');
  jest.spyOn(I18nManager, 'allowRTL').mockImplementation(() => {});
  const force = jest.spyOn(I18nManager, 'forceRTL').mockImplementation(() => {});
  jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
  for (let index = 0; index < 3; index++) {
    const app = renderHook(useLanguage, { wrapper: LanguageProvider });
    await act(async () => {});
    expect(app.result.current.language).toBe('ar');
    expect(force).toHaveBeenLastCalledWith(true);
    app.unmount();
  }
  expect(reloadAppAsync).not.toHaveBeenCalled();
});

it('can reverse a direction change in one session without a stale native preference', async () => {
  jest.spyOn(I18nManager, 'allowRTL').mockImplementation(() => {});
  const force = jest.spyOn(I18nManager, 'forceRTL').mockImplementation(() => {});
  jest.mocked(AsyncStorage.getItem).mockResolvedValue('en');
  const { result } = renderHook(useLanguage, { wrapper: LanguageProvider });
  await act(async () => {});
  await act(async () => { await result.current.setLanguage('ar'); });
  expect(force).toHaveBeenLastCalledWith(true);
  await act(async () => { await result.current.setLanguage('en'); });
  expect(result.current.language).toBe('en');
  expect(force).toHaveBeenLastCalledWith(false);
  expect(reloadAppAsync).not.toHaveBeenCalled();
});
