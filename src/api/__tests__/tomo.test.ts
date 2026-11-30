import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../client';
import { chatWithTomo } from '../tomo';

jest.mock('../client', () => ({ apiRequest: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn() }));

it.each(['en', 'hi', 'es', 'fr', 'pt-BR', 'ar'])('preserves the selected %s chat language and scrubs sensitive input', async language => {
  (AsyncStorage.getItem as jest.Mock).mockResolvedValue(language);
  await chatWithTomo('My card is 4111 1111 1111 1111', []);
  const [, options] = (apiRequest as jest.Mock).mock.calls.at(-1);
  expect(options.headers['Accept-Language']).toBe(language);
  expect(options.body).not.toContain('4111');
});

it('falls back to English for unsupported or unreadable language settings', async () => {
  (AsyncStorage.getItem as jest.Mock).mockResolvedValue('untrusted-language');
  await chatWithTomo('Help me budget', []);
  expect((apiRequest as jest.Mock).mock.calls.at(-1)[1].headers['Accept-Language']).toBe('en');
  (AsyncStorage.getItem as jest.Mock).mockRejectedValue(new Error('Unavailable'));
  await chatWithTomo('Help me budget', []);
  expect((apiRequest as jest.Mock).mock.calls.at(-1)[1].headers['Accept-Language']).toBe('en');
});
