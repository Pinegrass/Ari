import { register } from '../auth';
import { apiRequest } from '../client';
import type { RegisterPayload } from '../../types';
jest.mock('../client', () => ({ ...jest.requireActual('../client'), apiRequest: jest.fn() }));
it('blocks retired email signup locally without creating a provider identity or session', async () => {
  await expect(register({} as RegisterPayload)).rejects.toMatchObject({ status: 403, body: { code: 'social_signup_required' } });
  expect(apiRequest).not.toHaveBeenCalled();
});
