import { Alert } from 'react-native';
import { waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseExpenseAI, AI_PARSE_PERMISSION_TIMEOUT_MS } from '../parse';
import { chatWithTomo } from '../tomo';
import { apiRequest } from '../client';
import { AiPermissionError } from '../../lib/aiPermission';
import { observeRequestAccount, resetRequestSession } from '../../lib/requestSession';

jest.mock('../client', () => ({ apiRequest: jest.fn().mockResolvedValue({ response: 'OK' }) }));

let buttons: NonNullable<Parameters<typeof Alert.alert>[2]>;
let dismiss: (() => void) | undefined;
let alert: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  dismiss = undefined;
  resetRequestSession();
  observeRequestAccount('account-a');
  (AsyncStorage.getItem as jest.Mock).mockResolvedValue('en');
  alert = jest.spyOn(Alert, 'alert').mockImplementation((_title, _body, actions, options) => {
    buttons = actions!; dismiss = options?.onDismiss;
  });
});
afterEach(async () => { dismiss?.(); await Promise.resolve(); await Promise.resolve(); alert.mockRestore(); });

it('sends no parse text until permission, then sends only the approved request', async () => {
  const pending = parseExpenseAI('Some merchant 25', 'en');
  expect(apiRequest).not.toHaveBeenCalled();
  expect(alert).toHaveBeenCalledWith('Share with AI?', expect.stringMatching(/Google Gemini or DeepSeek/), expect.any(Array), expect.any(Object));
  buttons[1].onPress!();
  await pending;
  expect(apiRequest).toHaveBeenCalledWith('/parse/expense', expect.objectContaining({ body: JSON.stringify({text:'Some merchant 25'}), headers: { 'X-Ari-AI-Permission': 'interactive-v1' } }));
});

it('does not reuse permission for the next request', async () => {
  const first = parseExpenseAI('First merchant 25');
  buttons[1].onPress!(); await first;
  const second = parseExpenseAI('Second merchant 30');
  expect(alert).toHaveBeenCalledTimes(2);
  buttons[0].onPress!();
  await expect(second).rejects.toBeInstanceOf(AiPermissionError);
  expect(apiRequest).toHaveBeenCalledTimes(1);
});

it('dismissal and cancellation send no text', async () => {
  const first = parseExpenseAI('Private text');
  dismiss!();
  await expect(first).rejects.toBeInstanceOf(AiPermissionError);
  const second = parseExpenseAI('Private text');
  buttons[0].onPress!();
  await expect(second).rejects.toBeInstanceOf(AiPermissionError);
  expect(apiRequest).not.toHaveBeenCalled();
});

it('rejects an approval after an account change or sign-out/sign-in of the same account', async () => {
  const first = parseExpenseAI('Account A data');
  observeRequestAccount('account-b');
  buttons[1].onPress!();
  await expect(first).rejects.toBeInstanceOf(AiPermissionError);
  observeRequestAccount('account-a');
  const second = parseExpenseAI('Older account A data');
  resetRequestSession(); observeRequestAccount('account-a');
  buttons[1].onPress!();
  await expect(second).rejects.toBeInstanceOf(AiPermissionError);
  expect(apiRequest).not.toHaveBeenCalled();
});

it('rejects stale edited or unmounted parse requests before network transmission', async () => {
  let active = true;
  const pending = parseExpenseAI('Earlier description', 'en', () => active);
  active = false; buttons[1].onPress!();
  await expect(pending).rejects.toBeInstanceOf(AiPermissionError);
  expect(apiRequest).not.toHaveBeenCalled();
});

it('does not stack another prompt or start a parallel provider request', async () => {
  const first = parseExpenseAI('First text');
  await expect(parseExpenseAI('Second text')).rejects.toBeInstanceOf(AiPermissionError);
  expect(alert).toHaveBeenCalledTimes(1);
  buttons[0].onPress!(); await expect(first).rejects.toBeInstanceOf(AiPermissionError);
  expect(apiRequest).not.toHaveBeenCalled();
});

it('keeps an undisposed native permission alert locked rather than expiring and stacking it', async () => {
  jest.useFakeTimers();
  try {
    const first = parseExpenseAI('First native prompt');
    jest.advanceTimersByTime(AI_PARSE_PERMISSION_TIMEOUT_MS * 2);
    await expect(parseExpenseAI('Second native prompt')).rejects.toBeInstanceOf(AiPermissionError);
    expect(alert).toHaveBeenCalledTimes(1);
    expect(apiRequest).not.toHaveBeenCalled();
    buttons[0].onPress!(); await expect(first).rejects.toBeInstanceOf(AiPermissionError);
  } finally { jest.useRealTimers(); }
});

it('requires permission for Tomo messages and finance context, preserving PII scrubbing', async () => {
  const pending = chatWithTomo('password=secret budget', []);
  await waitFor(() => expect(alert).toHaveBeenCalled());
  expect(apiRequest).not.toHaveBeenCalled();
  expect(alert).toHaveBeenCalledWith('Share with AI?', expect.stringContaining('tax inputs'), expect.any(Array), expect.any(Object));
  buttons[1].onPress!(); await pending;
  expect(apiRequest).toHaveBeenCalledWith('/tomo/chat', expect.objectContaining({ body: expect.not.stringContaining('secret') }));
});

it('does not transfer a delayed chat permission to another account', async () => {
  let resolveLanguage!: (language:string) => void;
  (AsyncStorage.getItem as jest.Mock).mockImplementationOnce(() => new Promise(resolve => { resolveLanguage = resolve; }));
  const pending = chatWithTomo('Account A message', []);
  observeRequestAccount('account-b'); resolveLanguage('fr');
  await expect(pending).rejects.toBeInstanceOf(AiPermissionError);
  expect(alert).not.toHaveBeenCalled(); expect(apiRequest).not.toHaveBeenCalled();
});

it.each(['en','hi','es','fr','pt-BR','ar'] as const)('names both recipients in the %s disclosure', async language => {
  const pending = parseExpenseAI('Example 25', language);
  expect(alert).toHaveBeenCalledWith(expect.any(String), expect.stringMatching(/Google Gemini.*DeepSeek/), expect.any(Array), expect.any(Object));
  buttons[0].onPress!(); await expect(pending).rejects.toBeInstanceOf(AiPermissionError);
});
