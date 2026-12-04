import { apiRequest } from '../client';
import { getAiReportConsent, saveAiReportConsent } from '../aiReportConsent';
jest.mock('../client',()=>({apiRequest:jest.fn()}));
const valid={enabled:true,noticeVersion:'scheduled-reports-v1',providers:['Google Gemini','DeepSeek'],updatedAt:null};
it('saves an explicit versioned choice to the owner-scoped endpoint',async()=>{
  (apiRequest as jest.Mock).mockResolvedValue(valid);
  expect(await saveAiReportConsent(true)).toEqual(valid);
  expect(apiRequest).toHaveBeenCalledWith('/auth/ai-report-consent',{method:'PUT',body:JSON.stringify({enabled:true,noticeVersion:'scheduled-reports-v1'})});
});
it.each([{...valid,enabled:1},{...valid,noticeVersion:'old'}, {...valid,providers:['Unknown AI']}, {...valid,providers:['Google Gemini','DeepSeek','Unknown AI']}])('rejects unsupported consent responses',async invalid=>{
  (apiRequest as jest.Mock).mockResolvedValue(invalid);
  await expect(getAiReportConsent()).rejects.toThrow('Updated AI report preferences required');
});
