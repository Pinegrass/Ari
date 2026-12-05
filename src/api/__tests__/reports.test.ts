import { apiRequest } from '../client';
import { getPeriodicReport } from '../reports';

jest.mock('../client', () => ({ apiRequest: jest.fn() }));

it.each(['en','hi','es', 'fr', 'pt-BR', 'ar'])('requests %s report explanations without an English downgrade', language => {
  getPeriodicReport('monthly', language, '2026-10-31');
  expect(apiRequest).toHaveBeenLastCalledWith(`/reports/periodic?period=monthly&language=${language}&anchor=2026-10-31`);
});

it('keeps Hindi report explanations and historical dates', () => {
  getPeriodicReport('weekly', 'hi', '2026-11-14');
  expect(apiRequest).toHaveBeenLastCalledWith('/reports/periodic?period=weekly&language=hi&anchor=2026-11-14');
});
it('does not allow language to alter report query parameters',()=>{
  getPeriodicReport('monthly','ar&anchor=1901-01-01');
  expect(apiRequest).toHaveBeenLastCalledWith('/reports/periodic?period=monthly&language=en');
});
