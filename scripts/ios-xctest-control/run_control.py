"""Review proposal: credential-free owned-host XCTest control, never Ari acceptance."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import platform
import re
import signal
import subprocess
import sys
import time
from uuid import uuid4

HERE=Path(__file__).resolve().parent
BRANCH='refs/heads/codex/ari-ios-xctest-host-control'
PHASE_BUDGETS={'xcode_version':30,'simulator_primer':110,'simulator_inventory':30,'simulator_create':30,
               'simulator_boot':30,'simulator_bootstatus':180,'harness_build':300,
               'harness_test':600,'result_summary':30,'cleanup_inventory':30,
               'cleanup_shutdown':30,'cleanup_delete':30}
PATTERNS=(
 ('DESTINATION_UNAVAILABLE_MARKER',r'unable to find a destination|ineligible destinations'),
 ('SIMULATOR_SERVICE_FAILURE_MARKER',r'(?:CoreSimulator|simulatord|launchd_sim).{0,180}(?:unavailable|connection.{0,40}(?:lost|invalid)|failed|timed out)'),
 ('RUNNER_START_OR_ATTACH_FAILURE_MARKER',r'failed to (?:launch|establish communication with).{0,160}(?:test|runner)|early unexpected exit|test runner.{0,100}(?:timed out|failed|crash|disconnect)|timed out.{0,100}test runner'),
 ('CODE_SIGNING_MARKER',r'code signature.{0,100}(?:invalid|not valid|not signed)|requires a provisioning profile|signing.{0,100}requires.{0,100}development team'),
 ('COMPILER_ERROR_MARKER',r'(?m)^.{0,220}\berror:'),
 ('OWN_HOST_LABEL_CHECK_FAILURE_MARKER',r'fixed_public_label_missing'),
)

class Stop(Exception):pass
class NativeFailure(Stop):
    def __init__(self,phase,outcome):
        require(phase in PHASE_BUDGETS and outcome in {'failed','timeout','start_failed'},'invalid_failure_code')
        self.phase,self.outcome=phase,outcome
        super().__init__(phase+'_'+outcome)

def require(value,code):
    if not value:raise Stop(code)

def save(path,data):path.write_text(json.dumps(data,indent=2)+'\n')
def child_environment():
    allowed={'PATH','HOME','TMPDIR','USER','LOGNAME','SHELL','DEVELOPER_DIR','LANG','LC_ALL','CI'}
    return {key:value for key,value in os.environ.items() if key in allowed}

def classify_log(path):
    # Credential-free control log only; bounded first/last32KiB, fixed outputs.
    with path.open('rb') as stream:
        data=stream.read(32768)
        if path.stat().st_size>32768:
            stream.seek(max(32768,path.stat().st_size-32768));data+=stream.read(32768)
    text=data.decode('utf-8','replace')
    result=[name for name,pattern in PATTERNS if re.search(pattern,text,re.I)]
    return result or ['NO_KNOWN_INFRASTRUCTURE_MARKER']

def native(phase,argv,task):
    require(phase in PHASE_BUDGETS,'unknown_phase')
    budget=PHASE_BUDGETS[phase];started=time.monotonic();logfile=task/(phase+'.private.log')
    def emit(outcome,exit_status=None):
        print(json.dumps({'controlPhase':phase,'outcome':outcome,'budgetSeconds':budget,
                          'elapsedSeconds':round(time.monotonic()-started,3),'exitStatus':exit_status,
                          'privateLogBytes':logfile.stat().st_size if logfile.exists() else 0}),flush=True)
    emit('start')
    with logfile.open('wb') as log:
        os.chmod(logfile,0o600)
        try:
            process=subprocess.Popen(argv,stdout=log,stderr=subprocess.STDOUT,
                                     env=child_environment(),start_new_session=True)
        except OSError:
            emit('start_failed');raise NativeFailure(phase,'start_failed') from None
        try:result=process.wait(timeout=budget)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(process.pid,signal.SIGTERM)
                try:process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    os.killpg(process.pid,signal.SIGKILL);process.wait(timeout=5)
            except (OSError,subprocess.TimeoutExpired):pass
            log.flush();emit('timeout');raise NativeFailure(phase,'timeout') from None
    emit('completed' if result==0 else 'failed',result)
    if result!=0:raise NativeFailure(phase,'failed')
    return logfile

def bounded_json(path):
    require(0<path.stat().st_size<=1024*1024,'metadata_json_size_invalid')
    with path.open('rb') as stream:data=stream.read(1024*1024+1)
    require(len(data)<=1024*1024,'metadata_json_size_invalid')
    return json.loads(data)

def state(task,run_id):
    value=json.loads((task/'owned-state.json').read_text())
    require(value.get('runId')==run_id and value.get('createdByThisJob') is True
            and re.fullmatch('[A-Fa-f0-9-]{36}',value.get('udid',''))
            and re.fullmatch('XCTest Control '+run_id+' [0-9a-f]{8}',value.get('name',''))
            and value.get('runtime')=='com.apple.CoreSimulator.SimRuntime.iOS-18-6',
            'owned_simulator_mismatch')
    return value

def verify_counts(data):
    expected={'totalTestCount':1,'passedTests':1,'failedTests':0,'skippedTests':0}
    require(type(data) is dict and all(type(data.get(k)) is int and data[k]==v for k,v in expected.items())
            and data.get('result')=='Passed','one_control_test_pass_not_proven')
    return expected

def publish(task,phase,status,categories=None,counts=None):
    allowed={name for name,_ in PATTERNS}|{'NO_KNOWN_INFRASTRUCTURE_MARKER'}
    require(phase in set(PHASE_BUDGETS)|{'control'} and status in {'PASS_OWN_HOST_CONTROL_ONLY','CONTROL_NOT_PASSED'},'invalid_public_status')
    require(categories is None or type(categories) is list and len(categories)<=len(PATTERNS)
            and all(x in allowed for x in categories),'invalid_public_category')
    result={'schema':1,'status':status,'phase':phase,'ariAcceptance':False,
            'ariAppInstalledOrLaunched':False,'credentialInputs':False,'providerCalls':0,
            'signingBaseline':'CODE_SIGNING_ALLOWED=NO','rawLogsXcresultImagesUploaded':False}
    if categories is not None:result['boundedLogMarkerCategories']=categories
    if counts is not None:
        require(type(counts) is dict and counts=={'totalTestCount':1,'passedTests':1,'failedTests':0,'skippedTests':0}
                and all(type(x) is int for x in counts.values()),'invalid_public_counts')
        result['verifiedTestCounts']=counts
    destination=task.parent/'ari-xctest-control-public'
    require(not destination.exists(),'public_output_must_be_fresh');destination.mkdir(mode=0o700)
    save(destination/'control-result.json',result);print(json.dumps(result),flush=True)

def prepare(task,run_id):
    require(not task.exists(),'fresh_control_task_required');task.mkdir(mode=0o700)
    version=native('xcode_version',['xcodebuild','-version'],task).read_text()
    require(version.startswith('Xcode 26.3'),'Xcode_version_mismatch')
    native('simulator_primer',['xcrun','simctl','list','--json'],task)
    inventory=bounded_json(native('simulator_inventory',['xcrun','simctl','list','--json'],task))
    devices=[x for x in inventory['devicetypes'] if x.get('name')=='iPhone 16 Pro']
    runtimes=[x for x in inventory['runtimes'] if x.get('version')=='18.6' and x.get('isAvailable')
              and x.get('identifier')=='com.apple.CoreSimulator.SimRuntime.iOS-18-6']
    require(len(devices)==len(runtimes)==1,'observed_runtime_unavailable')
    name='XCTest Control '+run_id+' '+uuid4().hex[:8]
    udid=native('simulator_create',['xcrun','simctl','create',name,devices[0]['identifier'],runtimes[0]['identifier']],task).read_text().strip()
    require(re.fullmatch('[A-Fa-f0-9-]{36}',udid),'simulator_create_invalid')
    save(task/'owned-state.json',{'runId':run_id,'udid':udid,'name':name,
                                'runtime':runtimes[0]['identifier'],'createdByThisJob':True})
    native('simulator_boot',['xcrun','simctl','boot',udid],task)
    native('simulator_bootstatus',['xcrun','simctl','bootstatus',udid,'-b'],task)

def run(task,run_id):
    owned=state(task,run_id);destination='platform=iOS Simulator,id='+owned['udid']
    project=HERE/'Harness/AriNativeHarness.xcodeproj';derived=task/'DerivedData'
    native('harness_build',['xcodebuild','-quiet','build-for-testing','-project',str(project),
                           '-scheme','AriNativeHarness','-sdk','iphonesimulator','-destination',destination,
                           '-derivedDataPath',str(derived),'CODE_SIGNING_ALLOWED=NO'],task)
    plans=list((derived/'Build/Products').glob('*.xctestrun'))
    require(len(plans)==1,'unique_control_plan_missing')
    result=task/'PrivateControl.xcresult'
    native('harness_test',['xcodebuild','-quiet','test-without-building','-xctestrun',str(plans[0]),
                          '-destination',destination,'-parallel-testing-enabled','NO',
                          '-only-testing:AriNativeUITests/XCTestHostControlTests/testHostShowsPublicLabel',
                          '-resultBundlePath',str(result)],task)
    summary=bounded_json(native('result_summary',['xcrun','xcresulttool','get','test-results','summary','--path',str(result)],task))
    counts=verify_counts(summary)
    publish(task,'control','PASS_OWN_HOST_CONTROL_ONLY',counts=counts)

def cleanup(task,run_id):
    if not (task/'owned-state.json').exists():
        print(json.dumps({'controlCleanup':'NO_OWNED_SIMULATOR_CREATED'}));return
    owned=state(task,run_id)
    listing=bounded_json(native('cleanup_inventory',['xcrun','simctl','list','devices','--json'],task))['devices']
    found=[x for x in listing.get(owned['runtime'],[]) if x.get('udid')==owned['udid']]
    require(len(found)==1 and found[0].get('name')==owned['name'],'cleanup_owned_device_mismatch')
    if found[0].get('state')!='Shutdown':native('cleanup_shutdown',['xcrun','simctl','shutdown',owned['udid']],task)
    native('cleanup_delete',['xcrun','simctl','delete',owned['udid']],task)
    print(json.dumps({'controlCleanup':'DELETED_ONLY_THIS_JOB_SIMULATOR'}))

def main():
    require(len(sys.argv)==2 and sys.argv[1] in {'prepare','run','cleanup'},'invalid_stage')
    require(os.environ.get('GITHUB_REPOSITORY')=='Pinegrass/Ari'
            and os.environ.get('GITHUB_REF')==BRANCH,'control_branch_scope_required')
    run_id=os.environ.get('GITHUB_RUN_ID','');require(run_id.isdigit(),'owned_GitHub_job_required')
    require(platform.system()=='Darwin' and platform.machine()=='x86_64','observed_Intel_mac_required')
    require(os.environ.get('DEVELOPER_DIR')=='/Applications/Xcode_26.3.app/Contents/Developer','Xcode_path_mismatch')
    task=Path(os.environ['RUNNER_TEMP']).resolve()/'ari-xctest-control-private'
    try:globals()[sys.argv[1]](task,run_id)
    except NativeFailure as error:
        logfile=task/(error.phase+'.private.log')
        categories=classify_log(logfile) if logfile.is_file() else ['NO_KNOWN_INFRASTRUCTURE_MARKER']
        if sys.argv[1]!='cleanup':publish(task,error.phase,'CONTROL_NOT_PASSED',categories=categories)
        raise
    except Stop:
        if sys.argv[1]!='cleanup' and task.exists():publish(task,'control','CONTROL_NOT_PASSED')
        raise

if __name__=='__main__':
    try:main()
    except Stop as error:
        print(json.dumps({'status':'STOP','reason':str(error)}));raise SystemExit(2)
    except Exception:
        print(json.dumps({'status':'STOP','reason':'control_internal_failure_private_only'}));raise SystemExit(1)
