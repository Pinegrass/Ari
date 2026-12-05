import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import AiReportConsent from '../AiReportConsent';
import { getAiReportConsent, saveAiReportConsent } from '../../api/aiReportConsent';
import { observeRequestAccount, resetRequestSession } from '../../lib/requestSession';

let mockOwner = 'owner-a';
jest.mock('../../context/AuthContext', () => ({useAuth:()=>({user:{id:mockOwner}})}));
jest.mock('../../api/aiReportConsent', () => ({getAiReportConsent:jest.fn(), saveAiReportConsent:jest.fn()}));
const choice = (enabled:boolean) => ({enabled, noticeVersion:'scheduled-reports-v1', providers:['Google Gemini','DeepSeek'], updatedAt:null});
let actions: NonNullable<Parameters<typeof Alert.alert>[2]>;
beforeEach(() => {
  jest.clearAllMocks(); mockOwner='owner-a'; resetRequestSession(); observeRequestAccount(mockOwner);
  (getAiReportConsent as jest.Mock).mockResolvedValue(choice(false));
  (saveAiReportConsent as jest.Mock).mockImplementation(async enabled=>choice(enabled));
  jest.spyOn(Alert,'alert').mockImplementation((_title,_message,buttons)=>{actions=buttons!;});
});
afterEach(()=>jest.restoreAllMocks());

it('loads the server default without turning AI on and cancellation writes nothing', async()=>{
  const view=render(<AiReportConsent/>);
  await waitFor(()=>expect(view.getByText('Off')).toBeTruthy());
  fireEvent.press(view.getByRole('button',{name:'Enable AI reports'}));
  expect(Alert.alert).toHaveBeenCalledWith('Scheduled AI reports', expect.stringMatching(/Google Gemini or DeepSeek/), expect.any(Array), expect.any(Object));
  await act(async()=>{actions[0].onPress!();});
  expect(saveAiReportConsent).not.toHaveBeenCalled();
  expect(view.getByText('Off')).toBeTruthy();
});

it('shows on only after an approved save is acknowledged', async()=>{
  let finish!: (value:ReturnType<typeof choice>)=>void;
  (saveAiReportConsent as jest.Mock).mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
  const view=render(<AiReportConsent/>);
  await waitFor(()=>expect(view.getByText('Off')).toBeTruthy());
  fireEvent.press(view.getByRole('button',{name:'Enable AI reports'}));
  await act(async()=>{actions[1].onPress!();});
  expect(saveAiReportConsent).toHaveBeenCalledWith(true);
  expect(view.queryByText('On')).toBeNull();
  await act(async()=>{finish(choice(true));});
  expect(view.getByText('On')).toBeTruthy();
});

it('does not claim off if withdrawal fails and lets a retry reconcile server state', async()=>{
  (getAiReportConsent as jest.Mock).mockResolvedValue(choice(true));
  (saveAiReportConsent as jest.Mock).mockRejectedValue(new Error('offline'));
  const view=render(<AiReportConsent/>);
  await waitFor(()=>expect(view.getByText('On')).toBeTruthy());
  fireEvent.press(view.getByRole('button',{name:'Turn off AI reports'}));
  await waitFor(()=>expect(view.getByRole('alert')).toBeTruthy());
  expect(view.getByText('On')).toBeTruthy(); expect(Alert.alert).not.toHaveBeenCalled();
  (getAiReportConsent as jest.Mock).mockResolvedValue(choice(false));
  fireEvent.press(view.getByRole('button',{name:'Retry'}));
  await waitFor(()=>expect(view.getByText('Off')).toBeTruthy());
});

it('treats a failed initial read as unavailable, not an off choice', async()=>{
  (getAiReportConsent as jest.Mock).mockRejectedValue(new Error('service unavailable'));
  const view=render(<AiReportConsent/>);
  await waitFor(()=>expect(view.getByRole('alert')).toBeTruthy());
  expect(view.queryByText('Off')).toBeNull();
  expect(saveAiReportConsent).not.toHaveBeenCalled();
});

it('cannot apply an old account approval to another account', async()=>{
  const view=render(<AiReportConsent/>);
  await waitFor(()=>expect(view.getByText('Off')).toBeTruthy());
  fireEvent.press(view.getByRole('button',{name:'Enable AI reports'}));
  mockOwner='owner-b'; observeRequestAccount(mockOwner); view.rerender(<AiReportConsent/>);
  await act(async()=>{actions[1].onPress!();});
  await waitFor(()=>expect(getAiReportConsent).toHaveBeenCalledTimes(2));
  expect(saveAiReportConsent).not.toHaveBeenCalled();
  expect(view.getByText('Off')).toBeTruthy();
});

it('loads a choice saved on another device', async()=>{
  (getAiReportConsent as jest.Mock).mockResolvedValue(choice(true));
  const view=render(<AiReportConsent/>);
  await waitFor(()=>expect(view.getByText('On')).toBeTruthy());
  expect(saveAiReportConsent).not.toHaveBeenCalled();
});
