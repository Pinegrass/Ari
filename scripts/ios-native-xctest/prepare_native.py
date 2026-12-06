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

from run_reviewed_harness import Stop, require, command, sha, inside

BASE = Path(__file__).resolve().parent


def save(path, data):
    path.write_text(json.dumps(data, indent=2)+'\n')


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
    require(command(['xcodebuild', '-version']).startswith(spec['expectedXcodeVersionPrefix']), 'Xcode_version_mismatch')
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
    info_path = inside(app, 'Info.plist')
    require(sha(info_path) == spec['infoPlistSha256'], 'info_plist_mismatch')
    info = plistlib.loads(info_path.read_bytes())
    require(info.get('CFBundleIdentifier') == 'com.pinegrass.ari', 'bundle_identity_mismatch')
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
    devices = json.loads(command(['xcrun', 'simctl', 'list', 'devicetypes', '--json']))['devicetypes']
    types = [x for x in devices if x['name'] == spec['simulatorDeviceName']]
    runtimes = json.loads(command(['xcrun', 'simctl', 'list', 'runtimes', '--json']))['runtimes']
    runtimes = [x for x in runtimes if x.get('isAvailable') and x.get('version') == spec['simulatorRuntimeVersion'] and x['name'].startswith('iOS')]
    require(len(types) == len(runtimes) == 1, 'pinned_simulator_runtime_unavailable')
    name = 'Ari XCTest '+run_id+' '+uuid4().hex[:8]
    udid = command(['xcrun', 'simctl', 'create', name, types[0]['identifier'], runtimes[0]['identifier']])
    require(re.fullmatch('[0-9A-Fa-f-]{36}', udid), 'simulator_creation_failed')
    save(task/'owned-state.json', {'runId': run_id, 'udid': udid, 'name': name,
                                 'runtime': runtimes[0]['identifier'], 'createdByThisJob': True})
    command(['xcrun', 'simctl', 'boot', udid])
    command(['xcrun', 'simctl', 'bootstatus', udid, '-b'], timeout=180)
    command(['xcrun', 'simctl', 'install', udid, str(app)], timeout=90)
    save(task/'prepared.json', {'sourceCommit': spec['sourceCommit'], 'archiveSha256': spec['archiveSha256'],
                               'archive': str(archive), 'udid': udid, 'newAriBuild': False,
                               'fixtureSecretsRead': False, 'preparedAtUtc': datetime.now(timezone.utc).isoformat()})
    with open(os.environ['GITHUB_ENV'], 'a') as env:
        env.write('ARI_OWNED_SIMULATOR_UDID='+udid+'\n')
        env.write('ARI_REVIEWED_SIM_ARCHIVE='+str(archive)+'\n')
    print(json.dumps({'prepare': 'PASS_EXACT_ARCHIVE_OWNED_SIMULATOR', 'sourceCommit': spec['sourceCommit'],
                      'nativeAutomation': 'XCTest_ONLY', 'fixtureSecretsRead': False}))


def cleanup(task, run_id):
    path = task/'owned-state.json'
    if not path.exists():
        print(json.dumps({'cleanup': 'NO_OWNED_SIMULATOR_CREATED'}))
        return
    state = json.loads(path.read_text())
    require(state.get('createdByThisJob') is True and state.get('runId') == run_id, 'cleanup_ownership_mismatch')
    listing = json.loads(command(['xcrun', 'simctl', 'list', 'devices', '--json']))['devices']
    found = [d for d in listing.get(state['runtime'], []) if d['udid'] == state['udid']]
    require(len(found) == 1 and found[0]['name'] == state['name'], 'cleanup_simulator_mismatch')
    if found[0]['state'] != 'Shutdown':
        command(['xcrun', 'simctl', 'shutdown', state['udid']], timeout=30)
    command(['xcrun', 'simctl', 'delete', state['udid']], timeout=30)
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
