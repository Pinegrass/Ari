"""Credential-free standard GitHub macOS inventory only; never boot/build/install."""
from pathlib import Path
import json
import os
import platform
import re
import signal
import subprocess
import time

BRANCH = 'refs/heads/codex/ari-ios-free-native-arm-inventory-v1'
RUNNER = 'macos-26'
TOTAL_SECONDS = 240
COMMANDS = {
    'uname': (['uname', '-srm'], 10),
    'arch': (['arch'], 10),
    'xcode_select': (['xcode-select', '-p'], 10),
    'xcode_version': (['xcodebuild', '-version'], 20),
    'simctl_path': (['xcrun', '--find', 'simctl'], 15),
    'ios_runtimes': (['xcrun', 'simctl', 'list', 'runtimes', '--json'], 90),
    'iphone_device_types': (['xcrun', 'simctl', 'list', 'devicetypes', '--json'], 45),
}
CANDIDATES = {
    'iPhone 16 Pro': 'com.apple.CoreSimulator.SimDeviceType.iPhone-16-Pro',
    'iPhone 17 Pro': 'com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro',
}


class Stop(Exception):
    pass


def require(value, code):
    if not value:
        raise Stop(code)


def developer_path(value):
    require(type(value) is str and re.fullmatch(
        r'/Applications/Xcode(?:[-_][0-9][0-9A-Za-z._-]*)?\.app/Contents/Developer', value),
        'developer_path_unrecognized')
    return value


def project_runtimes(raw):
    require(type(raw) is dict and type(raw.get('runtimes')) is list, 'runtime_schema_invalid')
    result = []
    for item in raw['runtimes']:
        if type(item) is not dict or type(item.get('name')) is not str or not item['name'].startswith('iOS '):
            continue
        name, identifier, version, available = (item.get(k) for k in ('name', 'identifier', 'version', 'isAvailable'))
        require(re.fullmatch(r'iOS [0-9.]+', name) and type(identifier) is str
                and re.fullmatch(r'com\.apple\.CoreSimulator\.SimRuntime\.iOS-[0-9-]+', identifier)
                and type(version) is str and re.fullmatch(r'[0-9.]+', version)
                and type(available) is bool, 'ios_runtime_entry_invalid')
        result.append({'name': name, 'identifier': identifier, 'version': version, 'isAvailable': available})
    require(0 < len(result) <= 100, 'ios_runtime_inventory_empty_or_excessive')
    return result


def project_candidates(raw):
    require(type(raw) is dict and type(raw.get('devicetypes')) is list, 'device_type_schema_invalid')
    result, seen = [], set()
    for item in raw['devicetypes']:
        if type(item) is not dict or type(item.get('name')) is not str or item['name'] not in CANDIDATES:
            continue
        name = item['name']
        require(item.get('identifier') == CANDIDATES[name] and name not in seen,
                'reviewed_device_identifier_invalid_or_duplicate')
        seen.add(name)
        result.append({'name': name, 'identifier': item['identifier']})
    require(result, 'no_reviewed_iphone_type_present')
    return result


def command(phase, deadline, phases):
    argv, cap = COMMANDS[phase]
    remaining = deadline - time.monotonic() - 3
    require(remaining > 0, 'total_inventory_budget_exhausted')
    timeout = min(cap, remaining)
    started = time.monotonic()
    print(json.dumps({'inventoryPhase': phase, 'outcome': 'STARTED', 'timeoutSeconds': round(timeout, 3)}), flush=True)
    process = subprocess.Popen(argv, stdout=subprocess.PIPE, stderr=subprocess.PIPE, start_new_session=True)
    try:
        stdout, stderr = process.communicate(timeout=timeout)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(process.pid, signal.SIGKILL)  # Only this owned read command group.
        except ProcessLookupError:
            pass
        try:
            process.wait(timeout=2)
        except subprocess.TimeoutExpired:
            pass
        raise Stop(phase + '_timeout') from None
    finally:
        if process.stdout: process.stdout.close()
        if process.stderr: process.stderr.close()
    safe = {'phase': phase, 'elapsedSeconds': round(time.monotonic() - started, 3),
            'exitStatus': process.returncode, 'stdoutBytes': len(stdout), 'stderrBytes': len(stderr)}
    phases.append(safe)
    print(json.dumps(safe), flush=True)
    require(process.returncode == 0 and len(stdout) <= 1048576 and len(stderr) <= 65536,
            phase + '_failed_or_output_limit')
    return stdout.decode('utf-8').strip()


def main():
    started = time.monotonic()
    require(os.environ.get('GITHUB_REPOSITORY') == 'Pinegrass/Ari'
            and os.environ.get('GITHUB_EVENT_NAME') in ('push', 'workflow_dispatch')
            and os.environ.get('GITHUB_REF') == BRANCH
            and os.environ.get('PROBE_REPOSITORY_PRIVATE') == 'false', 'public_owned_dispatch_context_required')
    require(platform.system() == 'Darwin' and platform.machine() == 'arm64', 'standard_arm_mac_required')
    run_id, source = os.environ.get('GITHUB_RUN_ID', ''), os.environ.get('GITHUB_SHA', '')
    require(run_id.isdigit() and re.fullmatch(r'[0-9a-f]{40}', source), 'owned_job_source_identity_missing')
    output = Path(os.environ['RUNNER_TEMP']).resolve() / 'ari-ios-free-gha-inventory'
    require(not output.exists() and not output.is_symlink(), 'inventory_output_must_be_fresh')
    output.mkdir(mode=0o700)
    report = {'schema': 1, 'status': 'INCOMPLETE', 'runnerLabel': RUNNER,
              'runId': run_id, 'workflowSourceCommit': source,
              'architecture': platform.machine(), 'totalBudgetSeconds': TOTAL_SECONDS,
              'phases': [], 'simulatorCreatedOrBooted': False, 'appDownloadedInstalledBuiltOrLaunched': False,
              'fixtureInputs': 0, 'providerRequests': 0, 'nativeUiAcceptance': 'NOT_EXERCISED'}
    try:
        deadline, phases = started + TOTAL_SECONDS, report['phases']
        uname = command('uname', deadline, phases)
        arch = command('arch', deadline, phases)
        require(re.fullmatch(r'Darwin [0-9.]+ arm64', uname) and arch == 'arm64', 'host_output_unrecognized')
        report.update(uname=uname, archCommand=arch)
        env_path = os.environ.get('DEVELOPER_DIR')
        report['developerDirEnvironment'] = developer_path(env_path.rstrip('/')) if env_path else None
        report['selectedDeveloperDirectory'] = developer_path(command('xcode_select', deadline, phases))
        version = re.fullmatch(r'Xcode ([0-9.]+)\nBuild version ([A-Za-z0-9]+)', command('xcode_version', deadline, phases))
        require(version is not None, 'xcode_version_unrecognized')
        report.update(xcodeVersion=version.group(1), xcodeBuildVersion=version.group(2))
        simctl = command('simctl_path', deadline, phases)
        require(simctl.endswith('/usr/bin/simctl'), 'simctl_path_unrecognized')
        report['effectiveSimctlDeveloperDirectory'] = developer_path(simctl[:-len('/usr/bin/simctl')])
        report['iosRuntimes'] = project_runtimes(json.loads(command('ios_runtimes', deadline, phases)))
        report['reviewedIphoneDeviceTypes'] = project_candidates(json.loads(command('iphone_device_types', deadline, phases)))
        report['runtimeDeviceCompatibility'] = 'NOT_TESTED'
        report['screenshotResolution'] = 'NOT_OBSERVED'
        report['status'] = 'PASS_READ_ONLY_STANDARD_PUBLIC_RUNNER_INVENTORY'
    except Stop as error:
        report.update(status='STOP', reason=str(error))
    except Exception:
        report.update(status='STOP', reason='inventory_private_internal_failure')
    finally:
        report['elapsedSeconds'] = round(time.monotonic() - started, 3)
        data = json.dumps(report, indent=2) + '\n'
        require(len(data.encode()) <= 65536, 'safe_inventory_size_limit')
        (output / 'inventory-safe.json').write_text(data, encoding='utf-8')
    print(json.dumps({'status': report['status'], 'fixtureInputs': 0, 'simulatorCreatedOrBooted': False}), flush=True)
    return 0 if report['status'].startswith('PASS_') else 2


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except Stop as error:
        print(json.dumps({'status': 'STOP', 'reason': str(error)}), flush=True)
        raise SystemExit(2)
    except Exception:
        print(json.dumps({'status': 'STOP', 'reason': 'inventory_context_failure'}), flush=True)
        raise SystemExit(2)
