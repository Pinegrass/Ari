"""Official-toolchain bootstrap proposal; no Maestro, Java, app build or auth injection."""
from datetime import datetime, timezone
import gzip
import json
import os
from pathlib import Path
import platform
import plistlib
import re
import subprocess
import sys
import tarfile
import time
from urllib.request import Request, urlopen
from urllib.parse import urlparse
from uuid import uuid4

from run_reviewed_harness import Stop, require, sha, inside
from safe_export import clean_native_environment

BASE = Path(__file__).resolve().parent


def save(path, data):
    path.write_text(json.dumps(data, indent=2)+'\n')


NATIVE_PHASES = frozenset({
    'xcode_version', 'simulator_device_types', 'simulator_runtimes',
    'simulator_create', 'simulator_boot', 'simulator_bootstatus', 'simulator_install',
    'boot_timeout_device_state', 'install_timeout_device_state', 'install_timeout_app_container',
    'cleanup_device_inventory', 'cleanup_shutdown', 'cleanup_delete',
})


class NativeCommandFailure(Stop):
    def __init__(self, phase, outcome):
        self.phase, self.outcome = phase, outcome
        super().__init__('native_'+phase+'_'+outcome)


def phase_command(phase, argv, *, timeout=30):
    # Only fixed phase names/budgets/counters. Never argv, device ID, paths,
    # stdout/stderr bodies, environment, UI hierarchy or credential values.
    require(phase in NATIVE_PHASES, 'unknown_native_phase')
    started = time.monotonic()
    def emit(outcome, **values):
        print(json.dumps({'nativePreparePhase': phase, 'outcome': outcome,
                          'timeoutSeconds': timeout,
                          'elapsedSeconds': round(time.monotonic()-started, 3),
                          'credentialInputStarted': False, **values}), flush=True)
    emit('start')
    try:
        result = subprocess.run(argv, capture_output=True, timeout=timeout, env=clean_native_environment(os.environ))
    except subprocess.TimeoutExpired as error:
        emit('timeout', exitStatus=None, stdoutBytes=len(error.output or b''),
             stderrBytes=len(error.stderr or b''))
        raise NativeCommandFailure(phase, 'timeout') from None
    except OSError as error:
        emit('start_failed', exitStatus=None, errorClass=type(error).__name__)
        raise NativeCommandFailure(phase, 'start_failed') from None
    counts = {'exitStatus': result.returncode, 'stdoutBytes': len(result.stdout or b''),
              'stderrBytes': len(result.stderr or b'')}
    if result.returncode != 0:
        emit('failed', **counts)
        raise NativeCommandFailure(phase, 'failed')
    emit('completed', **counts)
    return result.stdout.decode('utf-8', 'replace').strip()


def wait_boot_status(udid, task, run_id):
    try:
        phase_command('simulator_bootstatus', ['xcrun', 'simctl', 'bootstatus', udid, '-b'], timeout=180)
        return 'PASS_COMPLETED'
    except NativeCommandFailure as error:
        # Optional proposal, default OFF. No retry/reboot or deadline increase.
        # The typed failure proves which exact command exceeded its budget.
        if (error.phase != 'simulator_bootstatus' or error.outcome != 'timeout'
                or os.environ.get('ARI_NATIVE_BOOTSTATUS_RECOVERY') != 'true'):
            raise
        state = json.loads((task/'owned-state.json').read_text())
        require(state.get('createdByThisJob') is True and state.get('runId') == run_id
                and state.get('udid') == udid, 'boot_recovery_ownership_mismatch')
        listing = json.loads(phase_command('boot_timeout_device_state',
            ['xcrun', 'simctl', 'list', 'devices', '--json'], timeout=30))['devices']
        found = [device for device in listing.get(state['runtime'], []) if device['udid'] == udid]
        require(len(found) == 1 and found[0].get('name') == state['name']
                and found[0].get('state') == 'Booted', 'boot_timeout_owned_device_not_booted')
        # Booted is metadata only; installation and every native UI gate still
        # have to pass. Never mislabel this as a successful bootstatus command.
        print(json.dumps({'nativePrepareRecovery': 'TIMEOUT_BOOTED_STATE_ONLY',
                          'bootstatusPassed': False, 'nativeUiReadinessProven': False,
                          'nativeUiRequiredBeforeCredentialInput': True}), flush=True)
        return 'TIMEOUT_BOOTED_STATE_ONLY'


def verify_app_code(app, spec):
    # Exact code/config hashes inherit the independently inspected native slices
    # and simulator platform. No account/data container is read here.
    require(spec['status'] == 'READY' and spec['independentStaticInspection'] == 'PASS',
            'installed_candidate_not_ready')
    info_path = inside(app, 'Info.plist')
    require(sha(info_path) == spec['infoPlistSha256'], 'info_plist_mismatch')
    info = plistlib.loads(info_path.read_bytes())
    require(info.get('CFBundleIdentifier') == spec['bundleIdentifier'] == 'com.pinegrass.ari', 'bundle_identity_mismatch')
    require(info.get('CFBundleSupportedPlatforms') == ['iPhoneSimulator'], 'simulator_app_required')
    require(info.get('CFBundleShortVersionString') == spec['version'] and str(info.get('CFBundleVersion')) == spec['build'], 'version_mismatch')
    require(sha(inside(app, info['CFBundleExecutable'])) == spec['executableSha256'], 'executable_mismatch')
    require(sha(inside(app, spec['embeddedJsRelativePath'])) == spec['embeddedJsSha256'], 'JS_mismatch')
    expo_path = inside(app, spec['expoPlistRelativePath'])
    require(sha(expo_path) == spec['expoPlistSha256'], 'expo_config_mismatch')
    expo = plistlib.loads(expo_path.read_bytes())
    require(expo.get('EXUpdatesEnabled') is False and spec['otaEnabled'] is False, 'OTA_not_disabled')
    require(expo.get('EXUpdatesRuntimeVersion') == spec['runtimeMode'] == 'file:fingerprint', 'runtime_mode_mismatch')
    fingerprint = inside(app, spec['runtimeFingerprintRelativePath'])
    require(sha(fingerprint) == spec['runtimeFingerprintSha256'], 'runtime_resource_hash_mismatch')
    require(fingerprint.read_text().strip() == spec['runtimeVersion'], 'runtime_mismatch')


def install_exact_app(udid, app, spec, task, run_id, expected_state):
    try:
        phase_command('simulator_install', ['xcrun', 'simctl', 'install', udid, str(app)], timeout=90)
        return 'PASS_COMPLETED'
    except NativeCommandFailure as error:
        if (error.phase != 'simulator_install' or error.outcome != 'timeout'
                or os.environ.get('ARI_NATIVE_INSTALL_TIMEOUT_RECOVERY') != 'true'):
            raise
        # A timeout is not a successful install. Inspect only the app-code
        # container, once, on the exact simulator created by this invocation.
        state = json.loads((task/'owned-state.json').read_text())
        require(state == expected_state and state.get('createdByThisJob') is True
                and state.get('runId') == run_id and state.get('udid') == udid
                and state.get('name', '').startswith('Ari XCTest '+run_id+' ')
                and isinstance(state.get('runtime'), str) and state['runtime'],
                'install_recovery_ownership_mismatch')
        listing = json.loads(phase_command('install_timeout_device_state',
            ['xcrun', 'simctl', 'list', 'devices', '--json'], timeout=30))['devices']
        found = [device for device in listing.get(state['runtime'], []) if device.get('udid') == udid]
        require(len(found) == 1 and found[0].get('name') == state['name']
                and found[0].get('state') == 'Booted', 'install_recovery_device_mismatch')
        reply = phase_command('install_timeout_app_container',
            ['xcrun', 'simctl', 'get_app_container', udid, spec['bundleIdentifier'], 'app'], timeout=30)
        require(reply and '\n' not in reply and '\r' not in reply,
                'install_recovery_container_path_invalid')
        container = Path(reply)
        require(container.is_absolute(), 'install_recovery_container_path_invalid')
        container = container.resolve(strict=True)
        require(container.is_dir() and container.name == spec['appDirectory'],
                'install_recovery_container_path_invalid')
        # Bind the returned code path to the exact owned simulator, never the
        # app's data container or another simulator's similarly named app.
        parts = container.parts
        positions = [i for i, part in enumerate(parts) if part == udid]
        require(len(positions) == 1, 'install_recovery_container_owner_mismatch')
        i = positions[0]
        require(parts[i+1:i+5] == ('data', 'Containers', 'Bundle', 'Application')
                and len(parts[i+5:]) == 2, 'install_recovery_not_app_code_container')
        verify_app_code(container, spec)
        status = 'INSTALL_COMMAND_TIMEOUT_BUT_EXACT_INSTALLED_CONTAINER_VERIFIED'
        print(json.dumps({'nativePrepareRecovery': status, 'installCommandPassed': False,
                          'exactInstalledCodeVerified': True, 'nativeUiReadinessProven': False,
                          'nativeUiRequiredBeforeCredentialInput': True}), flush=True)
        return status


def prepare(spec, task, run_id):
    require(spec['status'] == 'READY', 'candidate_NOT_READY')
    require(spec['independentStaticInspection'] == 'PASS', 'static_inspection_pending')
    require(platform.system() == 'Darwin', 'macOS_runner_required')
    require(not task.exists(), 'native_prepare_output_must_be_fresh')
    require(re.fullmatch('[0-9a-f]{40}', spec['sourceCommit']), 'source_pin_missing')
    for key in ['archiveSha256', 'executableSha256', 'embeddedJsSha256', 'expoPlistSha256',
                'infoPlistSha256', 'runtimeFingerprintSha256']:
        require(re.fullmatch('[0-9a-f]{64}', spec[key]), 'artifact_hash_pin_missing')
    require(urlparse(spec['archiveUrl']).scheme == 'https'
            and urlparse(spec['archiveUrl']).hostname == 'expo.dev', 'official_artifact_URL_required')
    require(isinstance(spec['archiveBytes'], int) and 0 < spec['archiveBytes'] < 1024**3, 'archive_size_pin_missing')
    require(spec['appDirectory'] and Path(spec['appDirectory']).name == spec['appDirectory']
            and spec['appDirectory'].endswith('.app'), 'app_directory_pin_missing')
    require(os.environ.get('DEVELOPER_DIR') == spec['xcodeDeveloperDir'], 'Xcode_path_mismatch')
    require(phase_command('xcode_version', ['xcodebuild', '-version']) == spec['expectedXcodeVersionPrefix']+'\nBuild version '+spec['expectedXcodeBuildVersion'], 'Xcode_version_mismatch')
    task.mkdir(mode=0o700)
    archive = task/'candidate.tar.gz'
    started = time.monotonic()
    total = 0
    # The artifact CDN rejects the default urllib user agent. Explicit public
    # headers need no credential; a full byte range also avoids prefix caches.
    request = Request(spec['archiveUrl'], headers={
        'User-Agent': 'ari-native-acceptance/1.0',
        'Accept-Encoding': 'identity',
        'Range': f"bytes=0-{spec['archiveBytes']-1}",
    })
    with urlopen(request, timeout=30) as response, archive.open('wb') as output:
        require(response.status in (200, 206), 'unexpected_artifact_http_status')
        if response.status == 206:
            require(response.headers.get('Content-Range') ==
                    f"bytes 0-{spec['archiveBytes']-1}/{spec['archiveBytes']}", 'incomplete_artifact_range')
        for block in iter(lambda: response.read(1024*1024), b''):
            total += len(block)
            require(total <= spec['archiveBytes'] and time.monotonic()-started < 240, 'download_bound_exceeded')
            output.write(block)
    require(total == spec['archiveBytes'] and sha(archive) == spec['archiveSha256'], 'archive_bytes_or_hash_mismatch')
    with gzip.open(archive, 'rb') as stream:
        for _ in iter(lambda: stream.read(1024*1024), b''):
            pass  # Verify full gzip CRC, not a prefix-only archive read.
    app_root = task/'app'
    app_root.mkdir()
    with tarfile.open(archive, 'r:gz') as tar:
        members = tar.getmembers()
        require(len({x.name for x in members}) == len(members), 'duplicate_archive_member')
        require(all(not Path(x.name).is_absolute() and '..' not in Path(x.name).parts
                    and (x.isfile() or x.isdir()) for x in members), 'unsafe_archive_member')
        tar.extractall(app_root, filter='data')
    app = (app_root/spec['appDirectory']).resolve()
    verify_app_code(app, spec)
    devices = json.loads(phase_command('simulator_device_types', ['xcrun', 'simctl', 'list', 'devicetypes', '--json']))['devicetypes']
    types = [x for x in devices if x['name'] == spec['simulatorDeviceName']
             and x['identifier'] == spec['simulatorDeviceTypeIdentifier']]
    runtimes = json.loads(phase_command('simulator_runtimes', ['xcrun', 'simctl', 'list', 'runtimes', '--json'], timeout=60))['runtimes']
    runtimes = [x for x in runtimes if x.get('isAvailable') and x.get('version') == spec['simulatorRuntimeVersion']
                and x.get('identifier') == spec['simulatorRuntimeIdentifier'] and x['name'].startswith('iOS')]
    require(len(types) == len(runtimes) == 1, 'pinned_simulator_runtime_unavailable')
    name = 'Ari XCTest '+run_id+' '+uuid4().hex[:8]
    udid = phase_command('simulator_create', ['xcrun', 'simctl', 'create', name, types[0]['identifier'], runtimes[0]['identifier']])
    require(re.fullmatch('[0-9A-Fa-f-]{36}', udid), 'simulator_creation_failed')
    owned_state = {'runId': run_id, 'udid': udid, 'name': name,
                   'runtime': runtimes[0]['identifier'], 'createdByThisJob': True}
    save(task/'owned-state.json', owned_state)
    phase_command('simulator_boot', ['xcrun', 'simctl', 'boot', udid])
    boot_readiness = wait_boot_status(udid, task, run_id)
    install_readiness = install_exact_app(udid, app, spec, task, run_id, owned_state)
    save(task/'prepared.json', {'sourceCommit': spec['sourceCommit'], 'archiveSha256': spec['archiveSha256'],
                               'archive': str(archive), 'udid': udid, 'newAriBuild': False,
                               'fixtureSecretsRead': False, 'bootReadiness': boot_readiness,
                               'installReadiness': install_readiness,
                               'installCommandPassed': install_readiness == 'PASS_COMPLETED',
                               'bootstatusPassed': boot_readiness == 'PASS_COMPLETED',
                               'nativeUiReadinessProven': False, 'preparedAtUtc': datetime.now(timezone.utc).isoformat()})
    with open(os.environ['GITHUB_ENV'], 'a') as env:
        env.write('ARI_OWNED_SIMULATOR_UDID='+udid+'\n')
        env.write('ARI_REVIEWED_SIM_ARCHIVE='+str(archive)+'\n')
    print(json.dumps({'prepare': 'PASS_EXACT_ARCHIVE_OWNED_SIMULATOR', 'sourceCommit': spec['sourceCommit'],
                      'nativeAutomation': 'XCTest_ONLY', 'fixtureSecretsRead': False,
                      'bootReadiness': boot_readiness, 'bootstatusPassed': boot_readiness == 'PASS_COMPLETED',
                      'installReadiness': install_readiness,
                      'installCommandPassed': install_readiness == 'PASS_COMPLETED',
                      'nativeUiReadinessProven': False}))


def cleanup(task, run_id):
    path = task/'owned-state.json'
    if not path.exists():
        print(json.dumps({'cleanup': 'NO_OWNED_SIMULATOR_CREATED'}))
        return
    state = json.loads(path.read_text())
    require(state.get('createdByThisJob') is True and state.get('runId') == run_id, 'cleanup_ownership_mismatch')
    listing = json.loads(phase_command('cleanup_device_inventory', ['xcrun', 'simctl', 'list', 'devices', '--json']))['devices']
    found = [d for d in listing.get(state['runtime'], []) if d['udid'] == state['udid']]
    require(len(found) == 1 and found[0]['name'] == state['name'], 'cleanup_simulator_mismatch')
    if found[0]['state'] != 'Shutdown':
        phase_command('cleanup_shutdown', ['xcrun', 'simctl', 'shutdown', state['udid']], timeout=30)
    phase_command('cleanup_delete', ['xcrun', 'simctl', 'delete', state['udid']], timeout=30)
    print(json.dumps({'cleanup': 'DELETED_ONLY_THIS_JOB_SIMULATOR'}))


if __name__ == '__main__':
    try:
        require(len(sys.argv) == 2 and sys.argv[1] in ('prepare', 'cleanup'), 'invalid_stage')
        run_id = os.environ.get('GITHUB_RUN_ID', '')
        require(run_id.isdigit(), 'GitHub_owned_runner_required')
        task = Path(os.environ['RUNNER_TEMP']).resolve()/'ari-native-xctest-prepared'
        if sys.argv[1] == 'cleanup':
            cleanup(task, run_id)
        else:
            prepare(json.loads((BASE/'candidate-spec.json').read_text()), task, run_id)
    except Stop as error:
        print(json.dumps({'status': 'STOP', 'reason': str(error)})); raise SystemExit(2)
    except Exception:
        print(json.dumps({'status': 'STOP', 'reason': 'native_prepare_private_failure'})); raise SystemExit(1)

