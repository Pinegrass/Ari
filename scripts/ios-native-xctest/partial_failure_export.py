"""Failure-only projection. Never produces a release PASS or reads Ari's sandbox."""
import hashlib,json,os,shutil,tempfile
from pathlib import Path
from safe_export import CHECKS,ALLOWED_KEYS,CAPTURES,ExportError,ensure,validate_native_png
SOURCE='e48d5d8c8c65a1d7fed1f3719b01f949753f62ac'
REPORT_PREDICATES={'weeklyExists','weeklySelected','monthlyExists','monthlySelected','expectedRangeKnown','expectedRangeExists','expectedRangeHittable','netExists','buildingExists','unavailableExists','activityPresent','moneyReportsExists','somethingWentWrongExists','tryAgainExists','uiLoading','accountantHeaderExists','homeContextExists','dailyToolExists','dailyToolHittable'}
MARKERS={'home','accountant','dailyTool','moneyReports','somethingWentWrong','tryAgain','unavailable','continueAri','accountantHeader','homeContext'}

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
 ensure(all(any(value[k][name]is True for name in ('moneyReports','accountantHeader','homeContext'))for k in ('markersBefore','markersAfter')),'partial_known_postauth_context_required')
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

def export_partial(root,destination,spec):
 proof=json.loads(fixed_read(root,'Documents/AriPassedCaptures/proof.json',65536))
 auth=initial_auth(proof,spec['sourceCommit'])
 ensure(not destination.exists(),'partial_destination_must_be_fresh')
 images={};evidence=None
 if '01-home.png'in proof['captures']:
  data=fixed_read(root,'Documents/AriPassedCaptures/01-home.png',32*1024*1024)
  validate_native_png(data,spec['expectedPngSize']);images['01-home.png']=data
 try:
  evidence=capture_evidence(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/capture-evidence.json',4096)))
  data=fixed_read(root,'Documents/AriSafeDiagnostic/failure.png',32*1024*1024)
  validate_native_png(data,spec['expectedPngSize']);images['failure.png']=data
 except FileNotFoundError:pass
 ensure(bool(images),'partial_no_guarded_images')
 payload={'schema':1,'status':'PARTIAL_NOT_RELEASE_ACCEPTED','sourceCommit':SOURCE,**auth,
  'releaseAccepted':False,'captures':[{'file':n,'sha256':hashlib.sha256(d).hexdigest()}for n,d in sorted(images.items())]}
 if evidence is not None:payload['failureCapture']=evidence
 staging=Path(tempfile.mkdtemp(prefix='partial-staging-',dir=destination.parent));os.chmod(staging,0o700)
 try:
  for name,data in images.items():(staging/name).write_bytes(data)
  (staging/'partial-proof.json').write_text(json.dumps(payload,indent=2)+'\n')
  os.replace(staging,destination)
 finally:
  if staging.exists():shutil.rmtree(staging)
 return payload
