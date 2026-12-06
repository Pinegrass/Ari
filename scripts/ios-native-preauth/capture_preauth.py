"""Reviewed-proposal lane: one fresh account-free first-run UI diagnostic only."""
import hashlib
import importlib
import json
import os
from pathlib import Path
import platform
import re
import shutil
import struct
import subprocess
import sys
import time
import zlib

HERE=Path(__file__).resolve().parent
BRANCH='refs/heads/codex/ari-ios-preauth-diagnostic'
SOURCE='e48d5d8c8c65a1d7fed1f3719b01f949753f62ac'
ARCHIVE='593b66a0f9f682f7b2ab43fca6b72e7839de500f0ca9bdffa8d445c542e30078'
JS='cc21bd0af09221b588e99351a3af887b2e888863a89e906a208c5083c79f569c'
RUNTIME='5797e9cd168e88eea540d454ef8626ba4e3eab0e'
STATIC_RECEIPT='460b4b3d69f8a7e7541ecc5c37fee67b4e655f8b363b1ab4ff13c0de02d654fd'
NATIVE_EXECUTABLE='91287336cb0d594a7af30db7b6b26ec3b0c140ba87219e0a5cb4dd9ee36c683a'
STATIC_BINDING_SHA256='7225d275ee4b7dc2e3171c7b8ac0e6e7aeb7952b00ae0896393552f353b0d125'
BUDGETS={'owned_inventory':30,'installed_code_container':30,'executable_architecture':30,
         'executable_platform':30,'normal_launch':30,'process_identity':30,'preauth_screenshot':30}
class Stop(Exception):pass
class NativeFailure(Stop):
    def __init__(self,phase,outcome,markers):
        self.phase,self.outcome,self.markers=phase,outcome,markers
        super().__init__('preauth_'+phase+'_'+outcome)
def require(value,code):
    if not value:raise Stop(code)
def sha(path):
    result=hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda:stream.read(1024*1024),b''):result.update(block)
    return result.hexdigest()
def save(path,data):path.write_text(json.dumps(data,indent=2)+'\n')
def environment():
    allowed={'PATH','HOME','TMPDIR','USER','LOGNAME','SHELL','DEVELOPER_DIR','LANG','LC_ALL','CI'}
    return {key:value for key,value in os.environ.items() if key in allowed}
def launch_markers(data):
    text=data[:16384].decode('utf-8','replace')
    markers=[]
    if re.search(r'failed to launch|unable to launch|FBSOpenApplicationServiceErrorDomain',text,re.I):markers.append('LAUNCH_SERVICE_FAILURE_MARKER')
    if re.search(r'code signature.{0,80}(invalid|not valid)|security policy',text,re.I):markers.append('SIGNATURE_OR_SECURITY_MARKER')
    if re.search(r'signal[: ]+(?:6|9|11)|SIGABRT|SIGKILL|SIGSEGV',text,re.I):markers.append('SIGNAL_TEXT_MARKER_UNCONFIRMED')
    return markers or ['NO_KNOWN_LAUNCH_MARKER']
def command(phase,argv,check=True):
    require(phase in BUDGETS,'unknown_preauth_phase');started=time.monotonic()
    def emit(outcome,exit_status=None,stdout=b'',stderr=b''):
        print(json.dumps({'preauthPhase':phase,'outcome':outcome,'budgetSeconds':BUDGETS[phase],
                          'elapsedSeconds':round(time.monotonic()-started,3),'exitStatus':exit_status,
                          'stdoutBytes':len(stdout),'stderrBytes':len(stderr)}),flush=True)
    emit('start')
    try:result=subprocess.run(argv,capture_output=True,timeout=BUDGETS[phase],env=environment())
    except subprocess.TimeoutExpired as error:
        emit('timeout',stdout=error.output or b'',stderr=error.stderr or b'')
        raise NativeFailure(phase,'timeout',launch_markers((error.output or b'')+(error.stderr or b''))) from None
    except OSError:
        emit('start_failed');raise NativeFailure(phase,'start_failed',['NO_KNOWN_LAUNCH_MARKER']) from None
    emit('completed' if result.returncode==0 else 'failed',result.returncode,result.stdout,result.stderr)
    if result.returncode and check:raise NativeFailure(phase,'failed',launch_markers(result.stdout+result.stderr))
    require(len(result.stdout)<=1024*1024,'metadata_size_invalid')
    return result

def guard(repo):
    require(os.environ.get('GITHUB_REPOSITORY')=='Pinegrass/Ari' and os.environ.get('GITHUB_REF')==BRANCH,'preauth_branch_scope_required')
    require(os.environ.get('GITHUB_RUN_ID','').isdigit(),'owned_job_required')
    require(platform.system()=='Darwin' and platform.machine()=='x86_64','observed_Intel_mac_required')
    require(os.environ.get('DEVELOPER_DIR')=='/Applications/Xcode_26.3.app/Contents/Developer','Xcode_path_mismatch')
    require(not any(value for key,value in os.environ.items() if key.startswith(('ARI_QA_','TEST_RUNNER_'))),'credential_environment_forbidden')
    pins=json.loads((HERE/'reuse-pins.json').read_text());native=repo/'scripts/ios-native-xctest'
    require(set(pins)=={'prepare_native.py','run_reviewed_harness.py','candidate-spec.json'},'reviewed_pin_set_invalid')
    for name,pin in pins.items():
        require(hashlib.sha256((native/name).read_text().encode()).hexdigest()==pin,'reviewed_native_helper_changed')
    spec=json.loads((native/'candidate-spec.json').read_text())
    require(spec['status']=='READY' and spec['independentStaticInspection']=='PASS'
            and spec['sourceCommit']==SOURCE and spec['archiveSha256']==ARCHIVE
            and spec['embeddedJsSha256']==JS and spec['runtimeVersion']==RUNTIME and spec['otaEnabled'] is False
            and spec['bundleIdentifier']=='com.pinegrass.ari' and spec['expectedMachineArchitecture']=='x86_64'
            and spec['simulatorRuntimeVersion']=='18.6' and spec['simulatorDeviceName']=='iPhone 16 Pro'
            and spec['expectedPngSize']==[1206,2622],'exact_preauth_candidate_required')
    return native,spec

def ownership(task):
    owned=json.loads((task/'owned-state.json').read_text());run_id=os.environ['GITHUB_RUN_ID']
    require(owned.get('createdByThisJob') is True and owned.get('runId')==run_id
            and re.fullmatch('[A-Fa-f0-9-]{36}',owned.get('udid',''))
            and re.fullmatch('Ari XCTest '+run_id+' [0-9a-f]{8}',owned.get('name',''))
            and owned.get('runtime')=='com.apple.CoreSimulator.SimRuntime.iOS-18-6','owned_simulator_mismatch')
    prepared=json.loads((task/'prepared.json').read_text())
    require(prepared.get('udid')==owned['udid'] and prepared.get('sourceCommit')==SOURCE
            and prepared.get('archiveSha256')==ARCHIVE and prepared.get('fixtureSecretsRead') is False
            and prepared.get('newAriBuild') is False,'reviewed_prepare_receipt_missing')
    return owned

def verify_static_native_binding(executable,spec):
    # Exact installed bytes inherit the prior independently inspected Mach-O
    # semantics. This is not a fresh lipo/vtool probe or a new parser.
    path=HERE/'static-native-binding.json'
    require(path.is_file() and path.stat().st_size<=4096,'static_native_binding_size_invalid')
    raw=path.read_bytes()
    require(hashlib.sha256(raw).hexdigest()==STATIC_BINDING_SHA256,'static_native_binding_hash_mismatch')
    value=json.loads(raw)
    require(type(value) is dict and set(value)=={'schema','sourceCommit','archiveSha256',
            'executableSha256','staticReceiptSha256','nativeSlices'}
            and type(value['schema']) is int and value['schema']==1,'static_native_binding_schema_invalid')
    require(value['staticReceiptSha256']==STATIC_RECEIPT
            and value['sourceCommit']==spec['sourceCommit']==SOURCE
            and value['archiveSha256']==spec['archiveSha256']==ARCHIVE,
            'static_native_binding_identity_mismatch')
    require(value['executableSha256']==spec['executableSha256']==NATIVE_EXECUTABLE
            and sha(executable)==NATIVE_EXECUTABLE,'static_native_installed_hash_mismatch')
    expected={
        'x86_64':'4fb3dd86ad40b57f63fbf07455dab60ac632b31e9fe2f3c8fc925a636f723933',
        'arm64':'d7c7a1392501a3df40b00cce74a7d1609ca0826e7ae0dd3826fa4ae7424e4178',
    }
    slices=value['nativeSlices']
    require(type(slices) is list and len(slices)==2
            and all(type(x) is dict and set(x)=={'cpu','platform','sha256'} for x in slices)
            and {x['cpu'] for x in slices}==set(expected)
            and all(type(x['platform']) is int and x['platform']==7
                    and x['sha256']==expected[x['cpu']] for x in slices)
            and spec['expectedMachineArchitecture']=='x86_64',
            'static_native_architecture_platform_mismatch')

def png(path):
    require(path.is_file() and 0<path.stat().st_size<=20*1024*1024,'PNG_size_invalid')
    data=path.read_bytes();require(data[:8]==b'\x89PNG\r\n\x1a\n','PNG_signature_invalid')
    offset=8;first=True;ended=False;has_idat=False
    while offset<len(data):
        require(offset+12<=len(data),'PNG_truncated')
        size=struct.unpack('>I',data[offset:offset+4])[0];kind=data[offset+4:offset+8]
        end=offset+12+size;require(end<=len(data),'PNG_truncated')
        payload=data[offset+8:offset+8+size]
        require(zlib.crc32(kind+payload)&0xffffffff==struct.unpack('>I',data[end-4:end])[0],'PNG_crc_invalid')
        if first:require(kind==b'IHDR' and size==13 and list(struct.unpack('>II',payload[:8]))==[1206,2622],'PNG_dimensions_invalid')
        if kind==b'IDAT':has_idat=True
        first=False;offset=end
        if kind==b'IEND':require(size==0 and offset==len(data),'PNG_end_invalid');ended=True;break
    require(ended and has_idat,'PNG_end_or_image_data_missing')

def publish(temp_root,spec,status,process='NOT_OBSERVED',markers=None,image=None,failure_phase=None):
    require(status in {'PREAUTH_DIAGNOSTIC_ONLY','PREAUTH_PROCESS_NOT_RUNNING','PREAUTH_PROCESS_IDENTITY_CHANGED','PREAUTH_DIAGNOSTIC_INCOMPLETE'},'invalid_status')
    allowed={'LAUNCH_SERVICE_FAILURE_MARKER','SIGNATURE_OR_SECURITY_MARKER','SIGNAL_TEXT_MARKER_UNCONFIRMED','NO_KNOWN_LAUNCH_MARKER'}
    require(markers is None or all(x in allowed for x in markers),'invalid_markers')
    public=temp_root/'ari-ios-preauth-public';require(not public.exists(),'fresh_public_output_required');public.mkdir(mode=0o700)
    result={'schema':1,'status':status,'purpose':'FIRST_RUN_PREAUTH_DIAGNOSTIC_NOT_ACCEPTANCE_OR_STORE_IMAGE',
            'sourceCommit':SOURCE,'archiveSha256':ARCHIVE,'embeddedJsSha256':JS,'runtimeVersion':RUNTIME,
            'bundleIdentifier':spec['bundleIdentifier'],'version':spec['version'],'build':spec['build'],
            'simulatorRuntime':'18.6','device':'iPhone 16 Pro','OTAEnabled':False,
            'nativeVerificationMethod':'EXACT_INSTALLED_HASH_BOUND_TO_PRIOR_INDEPENDENT_MACHO_INSPECTION',
            'staticReceiptSha256':STATIC_RECEIPT,'staticNativeBindingSha256':STATIC_BINDING_SHA256,
            'verifiedNativeSha256':NATIVE_EXECUTABLE,'expectedArchitecture':'x86_64','expectedMachOPlatform':7,
            'freshLipoOrVtoolProbePerformed':False,
            'freshOwnedSimulator':True,'captureMethod':'simctl_io_first_run_only','credentialInputs':0,'accountsCreatedByLane':0,
            'authStorageInjected':False,'providerRequestsInitiatedByLane':0,'acceptanceProven':False,
            'processMetadata':process,'exitSignal':'NOT_OBSERVED','crashReportsOrBroadHostLogsRead':False,
            'rawDiagnosticBodiesExported':False,'captureCount':0}
    if failure_phase is not None:
        require(failure_phase in BUDGETS,'invalid_failure_phase');result['failurePhase']=failure_phase
    if markers is not None:result['boundedLaunchMarkers']=markers
    if image is not None:
        require(status=='PREAUTH_DIAGNOSTIC_ONLY' and process=='RUNNING_EXACT_EXECUTABLE','PNG_publication_guard_failed')
        png(image);target=public/'preauth-first-run.png';shutil.copyfile(image,target)
        result.update({'captureCount':1,'png':{'file':target.name,'sha256':sha(target),'pixels':[1206,2622]}})
    save(public/'preauth-provenance.json',result);print(json.dumps({'preauthStatus':status,'captureCount':result['captureCount'],'acceptanceProven':False}),flush=True)

def capture(repo,native,spec):
    temp_root=Path(os.environ['RUNNER_TEMP']).resolve();task=temp_root/'ari-native-xctest-prepared'
    owned=ownership(task)
    archive=task/'candidate.tar.gz';require(sha(archive)==ARCHIVE,'archive_hash_mismatch')
    listing=json.loads(command('owned_inventory',['xcrun','simctl','list','devices','--json']).stdout)['devices']
    found=[x for x in listing.get(owned['runtime'],[]) if x.get('udid')==owned['udid']]
    require(len(found)==1 and found[0].get('name')==owned['name'] and found[0].get('state')=='Booted','owned_device_not_booted')
    app=Path(command('installed_code_container',['xcrun','simctl','get_app_container',owned['udid'],spec['bundleIdentifier'],'app']).stdout.decode().strip()).resolve(strict=True)
    parts=app.parts;require(parts.count(owned['udid'])==1,'code_container_owner_mismatch');i=parts.index(owned['udid'])
    require(parts[i+1:i+5]==('data','Containers','Bundle','Application') and len(parts[i+5:])==2
            and app.name==spec['appDirectory'],'code_container_path_invalid')
    sys.path.insert(0,str(native));prepare=importlib.import_module('prepare_native')
    prepare.verify_app_code(app,spec)
    import plistlib
    info=plistlib.loads((app/'Info.plist').read_bytes());executable=(app/info['CFBundleExecutable']).resolve()
    require(executable.is_relative_to(app),'executable_path_invalid')
    verify_static_native_binding(executable,spec)
    try:
        launch=command('normal_launch',['xcrun','simctl','launch',owned['udid'],spec['bundleIdentifier']])
        match=re.fullmatch(r'com\.pinegrass\.ari: ([1-9][0-9]{0,8})',launch.stdout.decode().strip())
        require(match,'normal_launch_PID_not_observed');pid=match.group(1)
        time.sleep(20) # One bounded observation window, no driver/poll/retry.
        require(ownership(task)==owned,'owned_state_changed')
        process=command('process_identity',['ps','-p',pid,'-o','comm='],check=False)
        if process.returncode!=0:
            publish(temp_root,spec,'PREAUTH_PROCESS_NOT_RUNNING',process='NOT_RUNNING_CAUSE_UNKNOWN');return
        if Path(process.stdout.decode().strip()).resolve()!=executable:
            publish(temp_root,spec,'PREAUTH_PROCESS_IDENTITY_CHANGED',process='PID_NO_LONGER_MATCHES_APP');return
        image=task/'preauth-once.png';require(not image.exists(),'single_fresh_capture_required')
        command('preauth_screenshot',['xcrun','simctl','io',owned['udid'],'screenshot','--type=png',str(image)])
        publish(temp_root,spec,'PREAUTH_DIAGNOSTIC_ONLY',process='RUNNING_EXACT_EXECUTABLE',image=image)
    except NativeFailure as error:
        publish(temp_root,spec,'PREAUTH_DIAGNOSTIC_INCOMPLETE',markers=error.markers,failure_phase=error.phase);raise

def main():
    require(len(sys.argv)==2 and sys.argv[1] in {'guard','capture'},'invalid_stage')
    repo=Path(os.environ['GITHUB_WORKSPACE']).resolve();native,spec=guard(repo)
    if sys.argv[1]=='guard':print(json.dumps({'preauthGuard':'PASS_EXACT_REVIEWED_SOURCES_NO_CREDENTIALS'}))
    else:capture(repo,native,spec)
if __name__=='__main__':
    try:main()
    except Stop as error:print(json.dumps({'status':'STOP','reason':str(error)}));raise SystemExit(2)
    except Exception:print(json.dumps({'status':'STOP','reason':'preauth_internal_failure_private_only'}));raise SystemExit(1)
