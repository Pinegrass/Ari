"""Existing artifact only. Genuine local macOS Simulator UI; no cloud tunnel."""
from datetime import datetime, timezone
from pathlib import Path
import gzip, hashlib, json, os, plistlib, re, shutil, struct, subprocess, sys, tarfile, time, zipfile

BUILD='2096ff67-8d95-4b55-9a0a-55796e647f21'
SOURCE='66d32b08253275bf3d11171bd9765bc671fe2ed6'
RUNTIME='5797e9cd168e88eea540d454ef8626ba4e3eab0e'
ARCHIVE_URL='https://expo.dev/artifacts/eas/Y_WX8Vp7K2mpeFnZAyMYp30KmVRKMEdKKFfAANQSPx4.tar.gz'
ARCHIVE_SHA='aaee81843b1a196b247810f1b13fb77c2f64e7cccedc310fb471a74cf2b69d4d'
ARCHIVE_BYTES=46931357
BUNDLE_SHA='48a6d1863021d6e301d6c857729934a8e012a52da2c94e0a6dda2fa71066b06f'
NATIVE_SHA='318716518e6ce700d089a83b2700d05dc3fe255138f85d609be55ba1c5d17b29'
MAESTRO_VERSION='2.13.0'
MAESTRO_URL='https://github.com/mobile-dev-inc/maestro/releases/download/cli-2.13.0/maestro.zip'
MAESTRO_SHA='ccc536679ed35e3a84b7e9e5c364f2371204c291fb331fec8c00e3e496dda5ff'
MAESTRO_BYTES=349613231
APP_ID='com.pinegrass.ari'
BASE=Path(__file__).resolve().parent
TASK=Path(os.environ.get('RUNNER_TEMP','/tmp'))/'ari-ios-66'
PUBLIC=TASK/'public'
STATE=TASK/'state.json'
FLOWS=BASE/'flows'

def sha(path):
    result=hashlib.sha256()
    with path.open('rb') as handle:
        for block in iter(lambda:handle.read(1024*1024),b''):result.update(block)
    return result.hexdigest()

def save(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,indent=2),encoding='utf-8')

def command(args,timeout=90,env=None):
    # Never stream tool output: Maestro diagnostics can include input values.
    # Raw output stays only in this ephemeral worker's process memory.
    result=subprocess.run([str(a) for a in args],capture_output=True,timeout=timeout,env=env)
    if result.returncode:raise RuntimeError('Command failed: '+Path(str(args[0])).name)
    return result.stdout.decode('utf-8',errors='replace')

def sim(*args,timeout=90):return command(['xcrun','simctl',*args],timeout=timeout)

def download(url,path,size,digest):
    assert not path.exists(),'Preserve previous attempt; no automatic full restart'
    command(['curl','--fail','--silent','--show-error','--location','--connect-timeout','20',
        '--max-time','300','--max-filesize',str(size),'--output',path,url],timeout=310)
    assert path.stat().st_size==size and sha(path)==digest,'Downloaded bytes differ from frozen artifact'

def prepare():
    assert sys.platform=='darwin','Hosted macOS is required'
    assert sys.version_info>=(3,12),'Python3.12+ is required for safe tar extraction'
    assert Path(os.environ['DEVELOPER_DIR']).is_dir(),'Pinned Xcode26.6 missing; do not select another silently'
    TASK.mkdir(parents=True,exist_ok=True);PUBLIC.mkdir(exist_ok=True)
    archive=TASK/'Ari-66-simulator.tar.gz';download(ARCHIVE_URL,archive,ARCHIVE_BYTES,ARCHIVE_SHA)
    with gzip.open(archive,'rb') as handle:
        for _ in iter(lambda:handle.read(1024*1024),b''):pass
    appdir=TASK/'app';appdir.mkdir()
    with tarfile.open(archive,'r:gz') as tar:
        names=tar.getnames();assert len(names)==len(set(names))
        assert all(not Path(n).is_absolute() and '..' not in Path(n).parts for n in names)
        tar.extractall(appdir,filter='data')
    app=appdir/'AriAcceptance.app';info=plistlib.loads((app/'Info.plist').read_bytes())
    assert info['CFBundleIdentifier']==APP_ID and info['CFBundleShortVersionString']=='1.3.0'
    assert info['CFBundleSupportedPlatforms']==['iPhoneSimulator'] and info['UIDeviceFamily']==[1]
    assert info['CFBundleLocalizations']==['en','hi','es','fr','pt-BR','ar']
    expo=plistlib.loads((app/'Expo.plist').read_bytes())
    assert expo['EXUpdatesEnabled'] is False and expo['EXUpdatesRuntimeVersion']=='file:fingerprint'
    assert (app/'EXUpdates.bundle/fingerprint').read_text().strip()==RUNTIME
    assert sha(app/'main.jsbundle')==BUNDLE_SHA and sha(app/info['CFBundleExecutable'])==NATIVE_SHA
    toolzip=TASK/'maestro.zip';download(MAESTRO_URL,toolzip,MAESTRO_BYTES,MAESTRO_SHA)
    with zipfile.ZipFile(toolzip) as z:
        assert z.testzip() is None
        assert all(not Path(n).is_absolute() and '..' not in Path(n).parts for n in z.namelist())
    tools=TASK/'tools';tools.mkdir()
    command(['unzip','-q',toolzip,'-d',tools],timeout=90)
    maestro=tools/'maestro/bin/maestro';assert maestro.is_file()
    java_home=command(['/usr/libexec/java_home','-v','21']).strip()
    env={**os.environ,'JAVA_HOME':java_home}
    version=command([maestro,'--version'],timeout=60,env=env).strip()
    assert MAESTRO_VERSION in version,'Installed Maestro version differs'
    prep={'ok':True,'buildId':BUILD,'nativeSource':SOURCE,'runtime':RUNTIME,'archiveSha256':ARCHIVE_SHA,
        'archiveBytes':ARCHIVE_BYTES,'fullGzipCRCVerified':True,'bundleSha256':BUNDLE_SHA,'nativeSha256':NATIVE_SHA,
        'bundleId':APP_ID,'version':info['CFBundleShortVersionString'],'build':info['CFBundleVersion'],
        'platform':'iPhoneSimulator','otaEnabled':False,'maestroVersion':MAESTRO_VERSION,'maestroZipSha256':MAESTRO_SHA,
        'harnessRevision':os.environ.get('GITHUB_SHA'),'newAppBinaryBuilt':False,'fixtureSecretsReadByPrepare':False,
        'staticEvidenceScope':'Archive byte-identical to independently inspected66 staging/free/Sentry-disabled artifact; no new HBC analysis claimed here.'}
    save(TASK/'prepared.json',{**prep,'appPath':str(app),'maestroPath':str(maestro),'javaHome':java_home})
    save(PUBLIC/'artifact-provenance.json',prep)
    print(json.dumps({'prepare':'PASS','buildId':BUILD,'archiveSha256':ARCHIVE_SHA,'maestroVersion':MAESTRO_VERSION}),flush=True)

def capture():
    prep=json.loads((TASK/'prepared.json').read_text());assert prep['ok'] and prep['archiveSha256']==ARCHIVE_SHA
    email=os.environ.get('MAESTRO_EMAIL','');password=os.environ.get('MAESTRO_PASSWORD','')
    assert re.fullmatch(r'ari-ios-[0-9a-f]{32}@qa\.pinegrass\.in',email) and len(password)>=24,'Isolated fixture credentials absent or outside approved namespace'
    env={**os.environ,'JAVA_HOME':prep['javaHome'],'MAESTRO_EMAIL_REGEX':'^'+re.escape(email)+'$'}
    types=json.loads(sim('list','devicetypes','--json'))['devicetypes']
    dtype=next(x['identifier'] for x in types if x['name']=='iPhone 17 Pro')
    runtimes=json.loads(sim('list','runtimes','--json'))['runtimes']
    runtime=next(x for x in runtimes if x.get('isAvailable') and x['version']=='26.5' and 'iOS' in x['name'])
    name='Ari acceptance '+os.environ.get('GITHUB_RUN_ID','reviewed-run')
    udid=sim('create',name,dtype,runtime['identifier']).strip()
    assert re.fullmatch(r'[0-9A-Fa-f-]{36}',udid)
    save(STATE,{'udid':udid,'name':name,'runtime':runtime['identifier'],'device':'iPhone 17 Pro','createdByThisJob':True})
    result={'ok':False,'buildId':BUILD,'nativeSource':SOURCE,'runtime':RUNTIME,'harnessRevision':os.environ.get('GITHUB_SHA'),
        'device':'iPhone 17 Pro','simulatorOsVersion':runtime['version'],'normalExistingEmailLogin':False,
        'checks':[],'screenshots':[],'providerAiConsentGiven':False,'providerCallsRequestedByHarness':0,
        'newAppBinaryBuilt':False,'appStorageOrTokenInjection':False,'financialWritesRequestedByHarness':False,
        'fullFinancialPreservation':'Root-owned before/after fixture hash receipts are required separately.',
        'privateDebugArtifactsUploaded':False,'failureScreenshotsUploaded':False,'screenshotVisualReview':'PENDING'}
    save(PUBLIC/'acceptance-result.json',result)
    try:
        sim('boot',udid);sim('bootstatus',udid,'-b',timeout=180)
        sim('status_bar',udid,'override','--time','9:41','--batteryState','charged','--batteryLevel','100')
        sim('install',udid,prep['appPath'],timeout=120)
        deadline=time.monotonic()+17*60
        def flow(name):
            assert time.monotonic()<deadline,'Bounded UI acceptance deadline'
            args=[prep['maestroPath'],'--device',udid,'test','--test-output-dir',str(TASK/'private-maestro'),str(FLOWS/(name+'.yaml'))]
            command(args,timeout=min(180,max(1,int(deadline-time.monotonic()))),env=env)
            result['checks'].append(name)
            if name=='login':result['normalExistingEmailLogin']=True;result['uniqueFixtureEmailVerifiedInNativeSettings']=True
            save(PUBLIC/'acceptance-result.json',result)
            print(json.dumps({'flow':name,'status':'PASS'}),flush=True)
        def screenshot(name):
            path=PUBLIC/(name+'.png');assert not path.exists()
            sim('io',udid,'screenshot','--type=png','--mask=black',path)
            header=path.read_bytes()[:24]
            assert header[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',header[16:24])==(1206,2622),'Required native screenshot dimensions differ; no resizing allowed'
            result['screenshots'].append({'file':path.name,'bytes':path.stat().st_size,'sha256':sha(path),'width':1206,'height':2622,
                'method':'xcrun simctl native screenshot after passed UI assertions','appData':'isolated fictional staging account',
                'resizedOrComposited':False,'aiGenerated':False,'statusBar':'native simctl override9:41/charged100; native black screen mask'})
            save(PUBLIC/'acceptance-result.json',result)
        for name,image in [('login','01-home-en'),('transactions','02-transactions-en'),('budgets','03-budgets-en'),('goals','04-goals-en'),('reports','05-reports-en')]:
            flow(name);screenshot(image)
        flow('logout');flow('relogin')
        result['ok']=True;result['finishedAtUtc']=datetime.now(timezone.utc).isoformat()
        result['limits']=['Six-language authenticated cold starts not exercised by these English flows.','Fresh Apple/Google provider login and real-device signing/push not exercised.','No App Store upload or release performed.','PNG visual review remains required; functional success is not a visual-quality approval.']
        save(PUBLIC/'acceptance-result.json',result)
        print(json.dumps({'acceptance':'PASS','screenshots':len(result['screenshots']),'normalUiLogin':True,'logoutAndReloginPassed':True}),flush=True)
    except Exception as exc:
        # Never capture a failure screen: it may contain a filled credential.
        result['failure']={'type':type(exc).__name__,'detail':'Acceptance step failed; private tool diagnostics deliberately omitted.'}
        save(PUBLIC/'acceptance-result.json',result)
        raise

def cleanup():
    result={'ownedSimulatorPresent':STATE.exists(),'shutdownAttempted':False,'deletedOwnedSimulator':False}
    if STATE.exists():
        state=json.loads(STATE.read_text());assert state['createdByThisJob'] is True and state['name'].startswith('Ari acceptance ')
        devices=json.loads(sim('list','devices','--json'))['devices']
        matches=[x for items in devices.values() for x in items if x['udid']==state['udid']]
        assert len(matches)<=1 and (not matches or matches[0]['name']==state['name']),'Simulator ownership mismatch'
        if matches:
            result['shutdownAttempted']=True
            try:sim('status_bar',state['udid'],'clear')
            except Exception:pass
            try:sim('shutdown',state['udid'])
            except Exception:pass
            sim('delete',state['udid']);result['deletedOwnedSimulator']=True
    save(PUBLIC/'simulator-cleanup.json',result)
    print(json.dumps({'cleanup':'PASS',**result}),flush=True)

if __name__=='__main__':
    try:
        assert sys.argv[1] in {'prepare','capture','cleanup'}
        globals()[sys.argv[1]]()
    except Exception as exc:
        print(json.dumps({'ok':False,'phase':sys.argv[1] if len(sys.argv)>1 else None,'errorType':type(exc).__name__,'privateDetailsWithheld':True}),flush=True)
        raise SystemExit(1)
