"""Failure-only projection. Never produces a release PASS or reads Ari's sandbox."""
import hashlib,json,os,shutil,tempfile
from datetime import date,timedelta
from pathlib import Path
from safe_export import CHECKS,ALLOWED_KEYS,CAPTURES,ExportError,ensure,validate_native_png,AI_RESULTS,LOW_RESULTS,REQUIRED_CASES,OPTIONAL_CASES
SOURCE='e48d5d8c8c65a1d7fed1f3719b01f949753f62ac'
REPORT_PREDICATES={'weeklyExists','weeklySelected','monthlyExists','monthlySelected','expectedRangeKnown','expectedRangeExists','expectedRangeHittable','netExists','buildingExists','unavailableExists','activityPresent','moneyReportsExists','somethingWentWrongExists','tryAgainExists','uiLoading','accountantHeaderExists','homeContextExists','dailyToolExists','dailyToolHittable'}
MARKERS={'home','accountant','dailyTool','moneyReports','somethingWentWrong','tryAgain','unavailable','continueAri','accountantHeader','homeContext','editorContext'}

def initial_auth(proof,source):
 ensure(source==SOURCE and type(proof)is dict and set(proof)<=ALLOWED_KEYS,'partial_proof_keys_or_source')
 ensure(proof.get('sourceCommit')==SOURCE and type(proof.get('schema'))is int and proof.get('schema')==1,'partial_source_mismatch')
 ensure(type(proof.get('credentialChecks'))is dict,'partial_initial_auth_required')
 checks=proof['credentialChecks'].get('initial')
 ensure(type(checks)is dict and set(checks)==CHECKS and all(v is True for v in checks.values()),'partial_initial_auth_required')
 ensure(type(proof.get('cases'))is dict and proof['cases'].get('normalFixtureEmailLogin')=='PASS','partial_login_required')
 captures=proof.get('captures')
 ensure(type(captures)is list and all(type(v)is str for v in captures) and len(set(captures))==len(captures) and set(captures)<=CAPTURES,'partial_capture_allowlist')
 ensure(proof.get('financialSaveOrConsentPreferenceActions')is False,'partial_financial_actions_forbidden')
 return {'initialCredentialChecksPassed':True,'normalFixtureEmailLogin':'PASS'}

def capture_evidence(value):
 keys={'schema','status','sourceCommit','initialAuthVerified','privacyBefore','privacyAfter','markersBefore','markersAfter','reportPredicates'}
 ensure(type(value)is dict and set(value)==keys,'partial_capture_keys')
 ensure(type(value['schema'])is int and value['schema']==1 and value['status']=='PARTIAL_NOT_RELEASE_ACCEPTED' and value['sourceCommit']==SOURCE,'partial_capture_source_status')
 ensure(all(value[k]is True for k in ('initialAuthVerified','privacyBefore','privacyAfter')),'partial_capture_privacy_required')
 for key in ('markersBefore','markersAfter'):
  markers=value[key]
  ensure(type(markers)is dict and set(markers)==MARKERS and all(type(v)is bool for v in markers.values()) and markers['continueAri']is False,'partial_marker_projection')
 ensure(type(value['reportPredicates'])is dict and set(value['reportPredicates'])==REPORT_PREDICATES and all(type(v)is bool for v in value['reportPredicates'].values()),'partial_report_predicate_projection')
 ensure(all(any(value[k][name]is True for name in ('moneyReports','accountantHeader','homeContext','editorContext'))for k in ('markersBefore','markersAfter')),'partial_known_postauth_context_required')
 return {k:value[k]for k in keys}

CAPTURE_GUARD_REASONS={'KNOWN_POSTAUTH_CONTEXT_MISSING','NOT_ATTEMPTED','INITIAL_AUTH_NOT_VERIFIED','AUTH_OR_FOREGROUND_GUARD_REJECTED','REPORT_HEADER_MISSING','OWNED_EMAIL_IN_PRIVATE_SNAPSHOT','CAPTURE_PRIVACY_BEFORE_PASSED','CAPTURE_PRIVACY_BOTH_PASSED','PNG_WRITTEN'}
def validate_report_diagnostic(value):
 ensure(type(value)is dict and set(value)=={'schema','sourceCommit','reportPredicates','captureGuardFailureReason'},'report_diagnostic_keys')
 ensure(type(value['schema'])is int and value['schema']==1 and value['sourceCommit']==SOURCE,'report_diagnostic_source')
 ensure(type(value['captureGuardFailureReason'])is str and value['captureGuardFailureReason']in CAPTURE_GUARD_REASONS,'report_diagnostic_guard_enum')
 ensure(type(value['reportPredicates'])is dict and set(value['reportPredicates'])==REPORT_PREDICATES and all(type(v)is bool for v in value['reportPredicates'].values()),'report_diagnostic_booleans')
 return {k:value[k]for k in sorted(value)}


def fixed_read(root,relative,limit):
 p=root/relative
 ensure(not p.is_symlink(),'partial_symlink_refused')
 p=p.resolve(strict=True)
 ensure(p.is_relative_to(root.resolve())and p.is_file()and 0<p.stat().st_size<=limit,'partial_owned_file_bound')
 with p.open('rb')as stream:data=stream.read(limit+1)
 ensure(len(data)<=limit,'partial_owned_file_bound')
 return data

def validate_report_checkpoint(proof,source,anchor):
 initial_auth(proof,source)
 ensure(type(anchor)is str and proof.get('reportAnchorISO')==anchor,'partial_report_external_anchor_required')
 try:end=date.fromisoformat(anchor)
 except (ValueError,TypeError):raise ExportError('partial_report_anchor_invalid')from None
 ensure({'weeklyMonthlyReadonlyScreens','monthlyPreviousTodayRoundTrip'}<=set(proof['cases']) and all(proof['cases'][k]=='PASS'for k in ('weeklyMonthlyReadonlyScreens','monthlyPreviousTodayRoundTrip')),'partial_report_cases_required')
 ensure(set(proof['captures'])==CAPTURES,'partial_all_prior_captures_required')
 ranges=proof.get('reportRanges');expected={'weekly':end-timedelta(days=6),'monthly':end.replace(day=1)}
 ensure(type(ranges)is dict and set(ranges)==set(expected),'partial_report_ranges_required')
 for period,start in expected.items():
  value=ranges[period]
  ensure(type(value)is dict and set(value)=={'start','end','selectedAndSettled'} and value['start']==start.isoformat() and value['end']==anchor and value['selectedAndSettled']is True,'partial_report_range_mismatch')
 previous=proof.get('previousMonthRange');previous_end=end.replace(day=1)-timedelta(days=1)
 ensure(type(previous)is dict and set(previous)=={'start','end','selectedAndSettled'} and previous['start']==previous_end.replace(day=1).isoformat() and previous['end']==previous_end.isoformat() and previous['selectedAndSettled']is True,'partial_report_roundtrip_mismatch')
 return {'reportAnchorISO':anchor,'reportRanges':ranges,'previousMonthRange':previous,'weeklyMonthlyReadonlyScreens':'PASS','monthlyPreviousTodayRoundTrip':'PASS'}

AI_EDITOR_STEPS={'NOT_STARTED','OPEN_ADD_ENTRY','WAIT_EDITOR','KEY_4','KEY_DECIMAL','KEY_2','KEY_5','ADD_NOTE','DESCRIPTION'}
AI_EDITOR_FLAGS={'saveEntryExists','cancelExists','targetExists','targetHittable','targetFullyContained','uniqueVerticalScroll','knownEditorContext','snapshotObserved'}
def validate_ai_editor_progress(value):
 ensure(type(value)is dict and set(value)=={'schema','step','predicates'} and type(value['schema'])is int and value['schema']==1,'ai_editor_progress_keys')
 ensure(type(value['step'])is str and value['step']in AI_EDITOR_STEPS,'ai_editor_step_enum')
 ensure(type(value['predicates'])is dict and set(value['predicates'])==AI_EDITOR_FLAGS and all(type(v)is bool for v in value['predicates'].values()),'ai_editor_predicate_bool')
 return {k:value[k]for k in sorted(value)}


PASSWORD_GUARD_BOOLS={'triggerUnexpectedInterruption','triggerAriTitlePresent','triggerSpringboardTitlePresent','ariTitlePresent','springboardTitlePresent','ariNotNowUnique','ariNotNowHittable','ariSaveUnique','ariSaveHittable','ariExactSignature','springboardNotNowUnique','springboardNotNowHittable','springboardSaveUnique','springboardSaveHittable','springboardExactSignature','currentLoginReserved','controlSnapshotObserved'}
PASSWORD_GUARD_BOUNDS={'triggerSpringboardAlertCount':16,'currentLoginGeneration':1,'declinesReserved':2,'ariAlertCount':16,'springboardAlertCount':16}
def validate_password_guard_diagnostic(value):
 ensure(type(value)is dict and set(value)=={'schema'}|PASSWORD_GUARD_BOOLS|set(PASSWORD_GUARD_BOUNDS),'password_guard_keys')
 ensure(type(value['schema'])is int and value['schema']==1,'password_guard_schema')
 ensure(all(type(value[k])is bool for k in PASSWORD_GUARD_BOOLS),'password_guard_booleans')
 ensure(all(type(value[k])is int and 0<=value[k]<=limit for k,limit in PASSWORD_GUARD_BOUNDS.items()),'password_guard_counters')
 return {k:value[k]for k in sorted(value)}


SIGNED_OUT_FLAGS={'foreground','ariWordExists','taglineExists','existingAccountButtonUnique','getStartedButtonUnique','landingButtonsHittable','providerTitleExists','providerButtonsHittable','authenticatedHomeExists','authenticatedMoreExists','mainEditorExists','secureFieldExists','emailFieldExists','ariAlertPresent','springboardAlertPresent','unexpectedInterruption','landingContractMatched','providerContractMatched'}
def validate_signed_out_diagnostic(value):
 ensure(type(value)is dict and set(value)=={'schema','phase','predicates'} and type(value['schema'])is int and value['schema']==1,'signed_out_diagnostic_keys')
 ensure(type(value['phase'])is str and value['phase']in {'POST_LOGOUT','COLD_SIGNED_OUT'},'signed_out_phase')
 ensure(type(value['predicates'])is dict and set(value['predicates'])==SIGNED_OUT_FLAGS and all(type(v)is bool for v in value['predicates'].values()),'signed_out_booleans')
 flags=value['predicates']
 clear=flags['foreground']and not any(flags[k]for k in ('authenticatedHomeExists','authenticatedMoreExists','mainEditorExists','secureFieldExists','emailFieldExists','ariAlertPresent','springboardAlertPresent','unexpectedInterruption'))
 landing=clear and flags['ariWordExists']and flags['taglineExists']and flags['existingAccountButtonUnique']and flags['getStartedButtonUnique']and flags['landingButtonsHittable']
 provider=clear and flags['providerTitleExists']and flags['providerButtonsHittable']
 ensure(flags['landingContractMatched']==landing and flags['providerContractMatched']==provider,'signed_out_contract_consistency')
 return {k:value[k]for k in sorted(value)}

def validate_partial_ai_checkpoint(proof,source,anchor):
 validate_report_checkpoint(proof,source,anchor)
 cases=proof['cases'];ensure(set(cases)<=REQUIRED_CASES|OPTIONAL_CASES and all(v=='PASS'for v in cases.values()),'partial_AI_case_scope');required={'nativeAIEntryPermissionDecline','manualAmount425PreservedWithoutSave','nativeAIEntryManualExitNoSave'}
 ensure(required<=set(cases) and all(cases[k]=='PASS'for k in required),'partial_AI_cases_required')
 ensure(type(proof.get('providerAllowActions'))is int and proof['providerAllowActions']==1 and proof.get('providerHttpRequestCount')=='NOT_INSTRUMENTED','partial_AI_allow_contract')
 result=proof.get('nativeAIResult');low=proof.get('nativeLowConfidence')
 ensure(type(result)is str and result in AI_RESULTS-{'NOT_EXERCISED'} and type(low)is str and low in LOW_RESULTS,'partial_AI_result_contract')
 if result=='HIGH_CONFIDENCE_VISIBLE_CATEGORY_TYPE':
  ensure(cases.get('nativeAIEntryHighConfidenceFeedback')=='PASS' and low=='NOT_EXERCISED_REAL_RESPONSE_WAS_NOT_LOW_CONFIDENCE','partial_AI_high_feedback')
 elif result=='LOW_CONFIDENCE_EDIT_EXITED':
  ensure(low=='PASS_REAL_RESPONSE_SHOWN_AND_EDIT_EXITED_CONFIRM_NOT_EXERCISED','partial_AI_low_feedback')
 else:ensure(cases.get('nativeAIEntryFailureManualExit')=='PASS' and low=='NOT_EXERCISED_REQUEST_FAILED_OR_TIMED_OUT','partial_AI_failed_feedback')
 ensure(type(proof.get('passwordSaveDeclines'))is int and 0<=proof['passwordSaveDeclines']<=2 and proof.get('passwordPromptAbsentAtCaptures')is True,'partial_AI_password_scope')
 count=proof.get('quickPathContinueActions');context=proof.get('quickPathTutorialContext')
 ensure(type(count)is int and 0<=count<=1,'partial_AI_quickpath_count')
 if count==1:
  keys={'descriptionPhaseVerified','noteEditorVerified','credentialFormsAbsent','initialLoginVerified','exactTutorialVerified','uniqueContinueVerified','fictionalPrefixVerified','actionReservedBeforeTap'}
  ensure(type(context)is dict and set(context)==keys and all(v is True for v in context.values()),'partial_AI_quickpath_context')
 else:ensure(context is None,'partial_AI_quickpath_context_without_action')
 return {'status':'VALIDATED_PARTIAL_AI_NOT_RELEASE_ACCEPTED','providerAllowActions':1,'providerHttpRequestCount':'NOT_INSTRUMENTED','nativeAIResult':result,'nativeLowConfidence':low,'aiSuggestionPassed':result in {'HIGH_CONFIDENCE_VISIBLE_CATEGORY_TYPE','LOW_CONFIDENCE_EDIT_EXITED'},'relevantCases':{k:'PASS'for k in sorted(required)},'quickPathContinueActions':count,'quickPathTutorialContext':context,'passwordSaveDeclines':proof['passwordSaveDeclines'],'coldRetainedSession':'PASS'if cases.get('coldRetainedSession')=='PASS'else 'NOT_CHECKPOINTED'}


XCT_ISSUE_TYPES={'SYSTEM','ASSERTION','THROWN_ERROR','UNCAUGHT_EXCEPTION','PERFORMANCE','UNMATCHED_EXPECTED','OTHER'}
XCT_ERROR_DOMAINS={'XCTEST_EXPECTATION','NONE','POSIX','COCOA','MACH','OSSTATUS','URL','OTHER'}
def validate_xct_issue_diagnostic(value):
 ensure(type(value)is dict and set(value)=={'schema','issueType','isFailure','hasAssociatedError','errorDomain','codePresent','posixCode'},'xct_issue_keys')
 ensure(type(value['schema'])is int and value['schema']==1,'xct_issue_schema')
 ensure(type(value['issueType'])is str and value['issueType']in XCT_ISSUE_TYPES and type(value['errorDomain'])is str and value['errorDomain']in XCT_ERROR_DOMAINS,'xct_issue_enums')
 ensure(value['isFailure']is True and type(value['hasAssociatedError'])is bool and type(value['codePresent'])is bool,'xct_issue_booleans')
 ensure(type(value['posixCode'])is int and 0<=value['posixCode']<=255,'xct_issue_code_bound')
 ensure((value['errorDomain']=='NONE')==(not value['hasAssociatedError']),'xct_issue_domain_presence')
 if value['codePresent']:ensure(value['errorDomain']=='POSIX'and value['hasAssociatedError'],'xct_issue_code_domain')
 else:ensure(value['posixCode']==0,'xct_issue_absent_code')
 return {k:value[k]for k in sorted(value)}


def validate_capture_boundary_diagnostic(value):
 ensure(type(value)is dict and set(value)=={'schema','image','phase','recoveryCounter','pngProduced','pngDiscarded','priorPngDiscarded','accepted'},'capture_boundary_keys')
 ensure(type(value['schema'])is int and value['schema']==1 and type(value['image'])is str and value['image']in {'HOME','WEEKLY','MONTHLY'} and type(value['phase'])is str and value['phase']in {'PRE','POST'},'capture_boundary_enums')
 ensure(type(value['recoveryCounter'])is int and 0<=value['recoveryCounter']<=1,'capture_boundary_budget')
 ensure(all(type(value[k])is bool for k in ('pngProduced','pngDiscarded','priorPngDiscarded','accepted')),'capture_boundary_booleans')
 ensure(not value['pngDiscarded']or value['pngProduced'],'capture_boundary_discard_without_image')
 ensure(not value['accepted']or(value['phase']=='POST'and value['pngProduced']and not value['pngDiscarded']),'capture_boundary_acceptance')
 return {k:value[k]for k in sorted(value)}


def export_partial(root,destination,spec,expected_anchor=None):
 proof=json.loads(fixed_read(root,'Documents/AriPassedCaptures/proof.json',65536))
 auth=initial_auth(proof,spec['sourceCommit'])
 ensure(not destination.exists(),'partial_destination_must_be_fresh')
 images={};evidence=None;report_checkpoint=None;ai_checkpoint=None;ai_state='NOT_CHECKPOINTED';report_state='NOT_REQUESTED';failure_state='NOT_AVAILABLE'
 if '01-home.png'in proof['captures']:
  data=fixed_read(root,'Documents/AriPassedCaptures/01-home.png',32*1024*1024)
  validate_native_png(data,spec['expectedPngSize']);images['01-home.png']=data
 if any(name in proof['captures']for name in ('02-weekly.png','03-monthly.png')):
  try:
   checkpoint=validate_report_checkpoint(proof,spec['sourceCommit'],expected_anchor)
   prior={}
   for name in ('02-weekly.png','03-monthly.png'):
    data=fixed_read(root,'Documents/AriPassedCaptures/'+name,32*1024*1024)
    validate_native_png(data,spec['expectedPngSize']);prior[name]=data
   images.update(prior);report_checkpoint=checkpoint;report_state='VALIDATED_PRIOR_REPORTS'
  except (ExportError,OSError,ValueError,TypeError,KeyError):report_state='REJECTED_PRIOR_REPORTS'
 try:
  candidate=capture_evidence(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/capture-evidence.json',4096)))
  data=fixed_read(root,'Documents/AriSafeDiagnostic/failure.png',32*1024*1024)
  validate_native_png(data,spec['expectedPngSize']);images['failure.png']=data;evidence=candidate;failure_state='VALIDATED_FAILURE_IMAGE'
 except FileNotFoundError:pass
 except (ExportError,OSError,ValueError,TypeError,KeyError):failure_state='REJECTED_FAILURE_IMAGE'
 if proof['cases'].get('nativeAIEntryManualExitNoSave')=='PASS':
  try:ai_checkpoint=validate_partial_ai_checkpoint(proof,spec['sourceCommit'],expected_anchor);ai_state='VALIDATED_PARTIAL_AI'
  except (ExportError,ValueError,TypeError,KeyError):ai_state='REJECTED_PARTIAL_AI'
 ensure(bool(images),'partial_no_guarded_images')
 payload={'schema':1,'status':'PARTIAL_NOT_RELEASE_ACCEPTED','sourceCommit':SOURCE,**auth,
  'releaseAccepted':False,'reportCaptureState':report_state,'failureCaptureState':failure_state,'aiCheckpointState':ai_state,'captures':[{'file':n,'sha256':hashlib.sha256(d).hexdigest()}for n,d in sorted(images.items())]}
 if evidence is not None:payload['failureCapture']=evidence
 if report_checkpoint is not None:payload['reportCheckpoint']=report_checkpoint
 if ai_checkpoint is not None:payload['aiCheckpoint']=ai_checkpoint
 staging=Path(tempfile.mkdtemp(prefix='partial-staging-',dir=destination.parent));os.chmod(staging,0o700)
 try:
  for name,data in images.items():(staging/name).write_bytes(data)
  (staging/'partial-proof.json').write_text(json.dumps(payload,indent=2)+'\n')
  os.replace(staging,destination)
 finally:
  if staging.exists():shutil.rmtree(staging)
 return payload
