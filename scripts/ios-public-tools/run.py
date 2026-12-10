"""Free public-repo CI: build current source, test only a new owned simulator.

No credentials, customer account, production jobs, paid cloud simulator, OTA,
signing, or store submission. Only synthetic public calculator inputs.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import platform
import re
import shutil
import subprocess
import tarfile
import time
import uuid

ROOT = Path(__file__).resolve().parents[2]
TEMP = Path(os.environ.get('RUNNER_TEMP', '.')).resolve() / 'ari-public-tools'
STATE = TEMP / 'owned-simulator.json'
PROOF = TEMP / 'proof'


def command(argv, timeout=60, env=None, cwd=ROOT):
    result = subprocess.run(argv, cwd=cwd, env=env, capture_output=True, text=True, timeout=timeout)
    if result.returncode:
        # This lane has no credentials and only synthetic guest values.
        print(result.stdout[-12000:], flush=True)
        print(result.stderr[-3000:], flush=True)
        raise RuntimeError(f'Command failed: {argv[0]}')
    return result.stdout.strip()


def logged(argv, name, timeout, env=None, cwd=ROOT):
    print(json.dumps({'phase': name, 'status': 'START'}), flush=True)
    started = time.monotonic()
    path = TEMP / f'{name}.log'
    with path.open('w') as log:
        process = subprocess.Popen(argv, cwd=cwd, env=env, stdout=log, stderr=subprocess.STDOUT,
                                   start_new_session=True)
        deadline = started + timeout
        while True:
            try:
                code = process.wait(timeout=max(0.1, min(60, deadline-time.monotonic())))
                break
            except subprocess.TimeoutExpired:
                log.flush()
                print(json.dumps({'phase': name, 'status': 'RUNNING',
                    'seconds': round(time.monotonic()-started, 2)}), flush=True)
                if time.monotonic() < deadline:
                    continue
                import signal
                try:
                    os.killpg(process.pid, signal.SIGTERM)
                    try:
                        process.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        os.killpg(process.pid, signal.SIGKILL)
                        process.wait(timeout=10)
                except ProcessLookupError:
                    pass
                tail = '\n'.join(path.read_text(errors='replace').splitlines()[-100:])
                (PROOF / f'{name}-timeout-tail.txt').write_text(tail)
                (PROOF / 'failure.json').write_text(json.dumps({'phase':name,'reason':'TIMEOUT','limitSeconds':timeout}))
                print(tail, flush=True)
                raise RuntimeError(f'{name} exceeded its {timeout}-second budget') from None
    print(json.dumps({'phase': name, 'exit': code, 'seconds': round(time.monotonic()-started, 2)}), flush=True)
    if code:
        tail = '\n'.join(path.read_text(errors='replace').splitlines()[-100:])
        (PROOF / f'{name}-failure-tail.txt').write_text(tail)
        (PROOF / 'failure.json').write_text(json.dumps({'phase':name,'reason':'NONZERO_EXIT','exit':code}))
        print(tail, flush=True)
        raise RuntimeError(f'{name} failed')


def owned_state():
    state = json.loads(STATE.read_text())
    assert state['run'] == os.environ['GITHUB_RUN_ID']
    assert re.fullmatch(r'[A-Fa-f0-9-]{36}', state['udid'])
    assert re.fullmatch(r'Ari Public ' + state['run'] + r' [0-9a-f]{8}', state['name'])
    inventory = json.loads(command(['xcrun', 'simctl', 'list', 'devices', '--json']))
    matches = [device for devices in inventory['devices'].values() for device in devices
               if device['udid'] == state['udid'] and device['name'] == state['name']]
    assert len(matches) == 1
    return state


def cleanup():
    if not STATE.exists():
        print('No owned simulator was created.')
        return
    state = owned_state()
    command(['xcrun', 'simctl', 'delete', state['udid']], timeout=90)
    PROOF.mkdir(parents=True, exist_ok=True)
    (PROOF / 'cleanup.json').write_text(json.dumps({'ownedSimulatorDeleted': True, 'run': state['run']}))
    STATE.unlink()


def check():
    assert os.uname().sysname == 'Darwin'
    assert os.environ['GITHUB_REPOSITORY'] == 'Pinegrass/Ari'
    assert os.environ['GITHUB_REF'] == 'refs/heads/codex/ari-public-guest-access'
    assert os.environ['GITHUB_RUN_ID'].isdigit()
    # Explicitly no credential input. Acceptance env contains only public app config.
    assert not any(os.environ.get(key) for key in ['ARI_QA_EMAIL', 'ARI_QA_PASSWORD',
        'EXPO_TOKEN', 'SENTRY_AUTH_TOKEN', 'ASC_API_KEY', 'GOOGLE_APPLICATION_CREDENTIALS'])
    TEMP.mkdir(parents=True, exist_ok=True)
    PROOF.mkdir(parents=True, exist_ok=True)
    assert not STATE.exists()
    source = command(['git', 'rev-parse', 'HEAD'])
    assert source == os.environ['GITHUB_SHA']
    env = os.environ.copy()
    env.update(json.loads((ROOT / 'eas.json').read_text())['build']['release-acceptance']['env'])
    env['CI'] = '1'
    env['SENTRY_DISABLE_AUTO_UPLOAD'] = 'true'
    logged(['npx', 'expo', 'prebuild', '--platform', 'ios', '--clean', '--no-install'],
           'prebuild', 240, env)
    logged(['pod', 'install'], 'pods', 600, env, ROOT / 'ios')
    # Same targeted RN fmt/Xcode workaround as the production build, if vendored.
    headers = list((ROOT / 'ios/Pods').glob('**/fmt/base.h')) or list((ROOT / 'ios/Pods').glob('**/fmt/core.h'))
    for header in headers:
        header.chmod(header.stat().st_mode | 0o200)
        header.write_text('#ifndef FMT_USE_CONSTEVAL\n#define FMT_USE_CONSTEVAL 0\n#endif\n' + header.read_text())
    workspaces = list((ROOT / 'ios').glob('*.xcworkspace'))
    assert len(workspaces) == 1
    workspace = workspaces[0]
    schemes = json.loads(command(['xcodebuild', '-list', '-json', '-workspace', str(workspace)], timeout=90))['workspace']['schemes']
    assert workspace.stem in schemes
    derived = TEMP / 'app-build'
    architecture = platform.machine()
    assert architecture in {'arm64', 'x86_64'}
    logged(['xcodebuild', '-workspace', str(workspace), '-scheme', workspace.stem,
            '-configuration', 'Release', '-sdk', 'iphonesimulator',
            '-destination', 'generic/platform=iOS Simulator', '-derivedDataPath', str(derived),
            'CODE_SIGNING_ALLOWED=NO', f'ARCHS={architecture}', 'ONLY_ACTIVE_ARCH=YES', 'build'],
           'source-build', 2100, env)
    apps = list((derived / 'Build/Products/Release-iphonesimulator').glob('*.app'))
    assert len(apps) == 1
    app = apps[0]
    info = plistlib.loads((app / 'Info.plist').read_bytes())
    assert info['CFBundleIdentifier'] == 'com.pinegrass.ari'
    expo = plistlib.loads((app / 'Expo.plist').read_bytes())
    assert expo.get('EXUpdatesEnabled') is False
    bundle = app / 'main.jsbundle'
    assert bundle.is_file()
    # Preserve this credential-free app before any simulator launch. Test-only
    # diagnostics can then reuse the exact built app instead of recompiling it.
    archive = TEMP / 'public-simulator-app.tgz'
    with tarfile.open(archive, 'w:gz') as output:
        output.add(app, arcname=app.name)
    (PROOF / 'source-build.json').write_text(json.dumps({'source':source,
        'bundleSha256':hashlib.sha256(bundle.read_bytes()).hexdigest(),
        'executableSha256':hashlib.sha256((app / info['CFBundleExecutable']).read_bytes()).hexdigest(),
        'archiveSha256':hashlib.sha256(archive.read_bytes()).hexdigest(),
        'architecture':architecture,'bundleIdentifier':info['CFBundleIdentifier'],
        'environment':'STAGING_ACCEPTANCE','otaEnabled':False,
        'status':'BUILD_COMPLETE_UI_NOT_YET_VERIFIED'},indent=2))
    inventory = json.loads(command(['xcrun', 'simctl', 'list', '--json'], timeout=110))
    runtimes = [runtime for runtime in inventory['runtimes']
                if runtime.get('isAvailable') and runtime.get('version') == '18.6']
    device_types = [device for device in inventory['devicetypes'] if device['name'] == 'iPhone 16 Pro']
    assert len(runtimes) == len(device_types) == 1
    name = f"Ari Public {os.environ['GITHUB_RUN_ID']} {uuid.uuid4().hex[:8]}"
    udid = command(['xcrun', 'simctl', 'create', name, device_types[0]['identifier'], runtimes[0]['identifier']])
    assert re.fullmatch(r'[A-Fa-f0-9-]{36}', udid)
    STATE.write_text(json.dumps({'run': os.environ['GITHUB_RUN_ID'], 'name': name, 'udid': udid}))
    owned_state()
    command(['xcrun', 'simctl', 'boot', udid])
    command(['xcrun', 'simctl', 'bootstatus', udid, '-b'], timeout=180)
    command(['xcrun', 'simctl', 'status_bar', udid, 'override', '--time', '9:41', '--batteryState', 'charged', '--batteryLevel', '100'])
    command(['xcrun', 'simctl', 'install', udid, str(app)], timeout=120)
    harness = ROOT / 'scripts/ios-public-tools/Harness/AriNativeHarness.xcodeproj'
    native = TEMP / 'harness-build'
    try:
        logged(['xcodebuild', '-project', str(harness), '-scheme', 'AriNativeHarness',
                '-destination', f'platform=iOS Simulator,id={udid}', '-derivedDataPath', str(native),
                'CODE_SIGNING_ALLOWED=NO', '-parallel-testing-enabled', 'NO',
                '-maximum-concurrent-test-simulator-destinations', '1', 'test'], 'public-ui', 480, env)
    finally:
        # Only our own guest runner's explicit allowlist, even after an assertion.
        # No customer app container, auth fixture, xcresult or OS log export.
        try:
            data = Path(command(['xcrun', 'simctl', 'get_app_container', udid,
                'com.pinegrass.ari.publictools.uitests.xctrunner', 'data']))
            original = data / 'Documents/AriPublicToolsProof'
            for filename in ['native-proof.json','result-diagnostic.json','01-public-budget.png',
                             'diagnostic-01.png','diagnostic-02.png','diagnostic-03.png','diagnostic-04.png']:
                source_file = original / filename
                if source_file.is_file() and not source_file.is_symlink():
                    shutil.copyfile(source_file, PROOF / filename)
        except (RuntimeError, OSError, subprocess.TimeoutExpired):
            print('Owned guest runner proof unavailable; original native result is retained.', flush=True)
    data = Path(command(['xcrun', 'simctl', 'get_app_container', udid,
                         'com.pinegrass.ari.publictools.uitests.xctrunner', 'data']))
    original = data / 'Documents/AriPublicToolsProof'
    proof = json.loads((original / 'native-proof.json').read_text())
    assert proof['status'] == 'PASS' and len(proof['cases']) == 6
    for filename in ['native-proof.json', '01-public-budget.png']:
        shutil.copyfile(original / filename, PROOF / filename)
    (PROOF / 'source.json').write_text(json.dumps({'source': source,
        'bundleSha256': hashlib.sha256(bundle.read_bytes()).hexdigest(),
        'environment': 'STAGING_ACCEPTANCE', 'otaEnabled': False, 'newSourceBuild': True,
        'exactProductionArchive': False, 'freshOAuth': 'NOT_EXERCISED',
        'device': 'iPhone 16 Pro', 'ios': '18.6', 'architecture':architecture}, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['check', 'cleanup'])
    args = parser.parse_args()
    check() if args.action == 'check' else cleanup()
