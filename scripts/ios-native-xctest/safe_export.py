"""Fixed safe native capture export policy; no credentials, networking or UI injection."""
from datetime import date,timedelta
import re,struct,zlib
NATIVE_SIZES={(1206,2622),(1179,2556),(1320,2868)}
MAX_PNG=32*1024*1024
CAPTURES={'01-home.png','02-weekly.png','03-monthly.png'}
REQUIRED_CASES={'normalFixtureEmailLogin','weeklyMonthlyReadonlyScreens','nativeAIEntryPermissionDecline',
 'manualAmount425PreservedWithoutSave','nativeAIEntryManualExitNoSave','coldRetainedSession',
 'normalLogoutAndColdSignedOut','sameFixtureRelogin','monthlyPreviousTodayRoundTrip'}
OPTIONAL_CASES={'nativeAIEntryHighConfidenceFeedback','nativeAIEntryFailureManualExit'}
CHECKS={'afterEmailTyping','beforePasswordTyping','afterPasswordTyping','passwordMaskedLengthMatches','beforeSignIn'}
ALLOWED_KEYS={'schema','status','sourceCommit','captures','cases','financialSaveOrConsentPreferenceActions',
 'freshGoogleAppleOAuth','nativeLowConfidence','providerAllowAtUtc','providerAllowActions','providerHttpRequestCount',
 'nativeAIResult','credentialChecks','passwordActualContentsVerified','reportAnchorISO','reportRanges','previousMonthRange','passwordSaveDeclines','passwordPromptAbsentAtCaptures','quickPathContinueActions','quickPathTutorialContext'}
AI_RESULTS={'NOT_EXERCISED','HIGH_CONFIDENCE_VISIBLE_CATEGORY_TYPE','LOW_CONFIDENCE_EDIT_EXITED','REQUEST_FAILED_MANUAL_EXIT'}
LOW_RESULTS={'NOT_EXERCISED','PASS_REAL_RESPONSE_SHOWN_AND_EDIT_EXITED_CONFIRM_NOT_EXERCISED',
 'NOT_EXERCISED_REAL_RESPONSE_WAS_NOT_LOW_CONFIDENCE','NOT_EXERCISED_REQUEST_FAILED_OR_TIMED_OUT'}
NATIVE_ENV_KEYS={'PATH','HOME','TMPDIR','TMP','TEMP','LANG','LC_ALL','DEVELOPER_DIR','__CF_USER_TEXT_ENCODING'}

class ExportError(ValueError):
 pass

def ensure(value,reason):
 if not value:raise ExportError(reason)

def clean_native_environment(env):
 result={key:value for key,value in env.items() if key in NATIVE_ENV_KEYS}
 result['LANG']='en_US.UTF-8';result['LC_ALL']='en_US.UTF-8'
 return result

def sanitize_proof(proof,source,anchor):
 ensure(type(proof)is dict and set(proof)<=ALLOWED_KEYS,'proof_schema_invalid')
 ensure(type(proof.get('schema'))is int and proof.get('schema')==1 and proof.get('status')=='PASS_NORMAL_UI_BOUNDED_CORE','proof_not_final_pass')
 ensure(proof.get('sourceCommit')==source and re.fullmatch('[0-9a-f]{40}',source),'proof_source_mismatch')
 ensure(type(proof.get('captures'))is list and len(proof['captures'])==3 and set(proof['captures'])==CAPTURES,'proof_capture_allowlist')
 ensure(proof.get('financialSaveOrConsentPreferenceActions')is False and proof.get('passwordActualContentsVerified')is False,'proof_scope_mismatch')
 ensure(proof.get('freshGoogleAppleOAuth')=='NOT_EXERCISED','proof_OAuth_scope_mismatch')
 ensure(type(proof.get('quickPathContinueActions'))is int and 0<=proof['quickPathContinueActions']<=1,'proof_quickpath_continue_budget')
 context=proof.get('quickPathTutorialContext')
 if proof['quickPathContinueActions']==1:
  keys={'descriptionPhaseVerified','noteEditorVerified','credentialFormsAbsent','initialLoginVerified','exactTutorialVerified','uniqueContinueVerified','fictionalPrefixVerified','actionReservedBeforeTap'}
  ensure(type(context)is dict and set(context)==keys and all(v is True for v in context.values()),'proof_quickpath_context_required')
 else:ensure(context is None,'proof_quickpath_context_without_action')
 ensure(type(proof.get('passwordSaveDeclines'))is int and 0<=proof['passwordSaveDeclines']<=2 and proof.get('passwordPromptAbsentAtCaptures')is True,'proof_system_password_prompt_scope')
 cases=proof.get('cases')
 ensure(type(cases)is dict and REQUIRED_CASES<=set(cases)<=REQUIRED_CASES|OPTIONAL_CASES
        and all(value=='PASS'for value in cases.values()),'proof_cases_incomplete')
 checks=proof.get('credentialChecks')
 ensure(type(checks)is dict and set(checks)=={'initial','relogin'},'proof_credential_passes_missing')
 for values in checks.values():
  ensure(type(values)is dict and set(values)==CHECKS and all(v is True for v in values.values()),'proof_email_or_focus_checks_failed')
 ensure(proof.get('reportAnchorISO')==anchor,'proof_report_anchor_mismatch')
 try:end=date.fromisoformat(anchor)
 except (TypeError,ValueError):raise ExportError('proof_report_anchor_invalid') from None
 expected={'weekly':end-timedelta(days=6),'monthly':end.replace(day=1)}
 ranges=proof.get('reportRanges')
 ensure(type(ranges)is dict and set(ranges)==set(expected),'proof_report_ranges_missing')
 for period,start in expected.items():
  value=ranges[period]
  ensure(type(value)is dict and set(value)=={'start','end','selectedAndSettled'}
    and value['start']==start.isoformat() and value['end']==anchor and value['selectedAndSettled']is True,
    'proof_report_range_not_settled')
 previous=proof.get('previousMonthRange')
 previous_end=end.replace(day=1)-timedelta(days=1)
 ensure(type(previous)is dict and set(previous)=={'start','end','selectedAndSettled'}
  and previous['start']==previous_end.replace(day=1).isoformat() and previous['end']==previous_end.isoformat()
  and previous['selectedAndSettled']is True,'proof_distinct_previous_month_missing')
 ensure(type(proof.get('providerAllowActions'))is int and proof['providerAllowActions']in(0,1),'proof_AI_allow_budget')
 ensure(proof.get('providerHttpRequestCount')=='NOT_INSTRUMENTED','proof_AI_network_count_unknown')
 ensure(proof.get('nativeAIResult')in AI_RESULTS and proof.get('nativeLowConfidence')in LOW_RESULTS,'proof_AI_result_invalid')
 ensure((proof['providerAllowActions']==0)==(proof['nativeAIResult']=='NOT_EXERCISED'),'proof_AI_result_scope_conflict')
 if proof['nativeAIResult']=='HIGH_CONFIDENCE_VISIBLE_CATEGORY_TYPE':
  ensure(cases.get('nativeAIEntryHighConfidenceFeedback')=='PASS','proof_AI_feedback_missing')
 if proof['nativeAIResult']=='LOW_CONFIDENCE_EDIT_EXITED':
  ensure(proof['nativeLowConfidence']=='PASS_REAL_RESPONSE_SHOWN_AND_EDIT_EXITED_CONFIRM_NOT_EXERCISED','proof_AI_feedback_missing')
 if proof['nativeAIResult']=='REQUEST_FAILED_MANUAL_EXIT':
  ensure(cases.get('nativeAIEntryFailureManualExit')=='PASS','proof_AI_failure_exit_missing')
 # Reconstruct exact safe fields. No native values, addresses, passwords, raw
 # labels, UI hierarchy, process environment or xcresult attachments can pass.
 return {'schema':1,'status':proof['status'],'sourceCommit':source,'captures':sorted(CAPTURES),'cases':cases,
  'quickPathContinueActions':proof['quickPathContinueActions'],'quickPathTutorialContext':context,
  'passwordSaveDeclines':proof['passwordSaveDeclines'],'passwordPromptAbsentAtCaptures':True,
  'credentialChecks':checks,'passwordActualContentsVerified':False,'reportAnchorISO':anchor,'reportRanges':ranges,'previousMonthRange':previous,
  'financialSaveOrConsentPreferenceActions':False,'freshGoogleAppleOAuth':'NOT_EXERCISED',
  'providerAllowActions':proof['providerAllowActions'],'providerHttpRequestCount':'NOT_INSTRUMENTED',
  'nativeAIResult':proof['nativeAIResult'],'nativeLowConfidence':proof['nativeLowConfidence'],
  'aiSuggestionPassed':proof['nativeAIResult']in{'HIGH_CONFIDENCE_VISIBLE_CATEGORY_TYPE','LOW_CONFIDENCE_EDIT_EXITED'}}

def validate_native_png(raw, expected_size=None):
    ensure(isinstance(raw,bytes) and 32 <= len(raw) <= MAX_PNG and raw[:8] == b'\x89PNG\r\n\x1a\n', 'native_png_required')
    position, chunks, compressed, dimensions = 8, [], bytearray(), None
    idat_finished = False
    while position < len(raw):
        ensure(position + 12 <= len(raw), 'truncated_native_png')
        size = struct.unpack('>I',raw[position:position+4])[0]
        kind = raw[position+4:position+8]
        ensure(size <= MAX_PNG and position+size+12 <= len(raw), 'truncated_native_png')
        payload = raw[position+8:position+8+size]
        crc = struct.unpack('>I',raw[position+8+size:position+12+size])[0]
        ensure(zlib.crc32(kind+payload)&0xffffffff == crc, 'native_png_crc_mismatch')
        ensure(re.fullmatch(b'[A-Za-z]{4}',kind), 'invalid_png_chunk')
        if not chunks:
            ensure(kind == b'IHDR' and size == 13, 'native_png_IHDR_required')
            width,height,depth,colour,compression,filter_method,interlace = struct.unpack('>IIBBBBB',payload)
            ensure((width,height) in NATIVE_SIZES and (not expected_size or [width,height] == expected_size),
                    'original_native_dimensions_required')
            ensure(depth == 8 and colour in (2,6) and compression == filter_method == interlace == 0,
                    'unsupported_native_png_layout')
            dimensions = (width,height,3 if colour == 2 else 4)
        else:
            ensure(kind != b'IHDR', 'duplicate_native_png_IHDR')
        ensure(kind not in (b'acTL',b'fcTL',b'fdAT'), 'animated_native_png_forbidden')
        if kind == b'IDAT':
            ensure(not idat_finished, 'non_contiguous_native_png_IDAT')
            compressed.extend(payload)
        elif b'IDAT' in chunks:
            idat_finished = True
        position += size+12
        chunks.append(kind)
        if kind == b'IEND':
            ensure(size == 0 and position == len(raw) and compressed, 'native_png_IEND_or_EOF_invalid')
            break
        ensure(kind in (b'IHDR',b'IDAT',b'PLTE') or kind[0]&32, 'unknown_critical_png_chunk')
    ensure(chunks and chunks[-1] == b'IEND', 'native_png_IEND_required')
    width,height,channels = dimensions
    row = width*channels+1
    expected = row*height
    decoder = zlib.decompressobj()
    try:
        decoded = decoder.decompress(compressed,expected+1)
    except zlib.error:
        raise ExportError('native_png_decode_failed') from None
    ensure(len(decoded) == expected and decoder.eof and not decoder.unused_data and not decoder.unconsumed_tail,
            'native_png_decode_failed')
    ensure(all(decoded[offset] <= 4 for offset in range(0,expected,row)), 'native_png_filter_invalid')
    return width,height
