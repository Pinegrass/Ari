import { apiRequest } from '../client';
import { getAiReportConsent, saveAiReportConsent } from '../aiReportConsent';
jest.mock('../client',()=>({apiRequest:jest.fn()}));
const valid={enabled:true,noticeVersion:'personalized-reports-v2',savedNoticeVersion:'personalized-reports-v2',processing:'ari-recorded-data',providers:[],updatedAt:null};
it('saves an explicit versioned choice to the owner-scoped endpoint',async()=>{
  (apiRequest as jest.Mock).mockResolvedValue(valid);
  expect(await saveAiReportConsent(true)).toEqual(valid);
  expect(apiRequest).toHaveBeenCalledWith('/auth/ai-report-consent',{method:'PUT',body:JSON.stringify({enabled:true,noticeVersion:'personalized-reports-v2'})});
});
it.each([{...valid,enabled:1},{...valid,noticeVersion:'scheduled-reports-v1'}, {...valid,providers:['Unknown AI']}, {...valid,processing:'provider-ai'}, {...valid,savedNoticeVersion:'scheduled-reports-v1'}, {...valid,savedNoticeVersion:undefined}])('rejects unsupported or mismatched consent responses',async invalid=>{
  (apiRequest as jest.Mock).mockResolvedValue(invalid);
  await expect(getAiReportConsent()).rejects.toThrow('Updated personalized report preferences required');
});

it('allows a preserved legacy choice to be shown as effectively off without saving or relabeling it',async()=>{
  const legacy={...valid,enabled:false,savedNoticeVersion:'scheduled-reports-v1'};
  (apiRequest as jest.Mock).mockResolvedValue(legacy);
  expect(await getAiReportConsent()).toEqual(legacy);
  expect(apiRequest).toHaveBeenLastCalledWith('/auth/ai-report-consent');
});
