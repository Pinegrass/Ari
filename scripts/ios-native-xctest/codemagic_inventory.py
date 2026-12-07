"""Read-only Codemagic environment inventory; no app, simulator, account or build actions."""
import json
import os
from pathlib import Path
import platform
import re
import subprocess
import time

EXPECTED_BRANCH = 'codex/ari-ios-codemagic-acceptance'
EXPECTED_PROJECT = '6a508855952b7fd937e1b647'
COMMANDS = {
    'selected_developer_directory': (['xcode-select', '-p'], 15),
    'selected_xcode_version': (['xcodebuild', '-version'], 30),
    'effective_simctl_path': (['xcrun', '--find', 'simctl'], 15),
    'ios_runtime_inventory': (['xcrun', 'simctl', 'list', 'runtimes', '--json'], 60),
    'iphone_device_type_inventory': (['xcrun', 'simctl', 'list', 'devicetypes', '--json'], 30),
}


class Stop(Exception):
    pass


def require(value, code):
    if not value:
        raise Stop(code)


def developer_path(value):
    require(type(value) is str and re.fullmatch(
        r'/Applications/Xcode(?:[-_][0-9][0-9A-Za-z._-]*)?\.app/Contents/Developer', value),
        'selected_developer_path_unrecognized')
    return value


def inventory_command(phase):
    argv, budget = COMMANDS[phase]
    started = time.monotonic()
    print(json.dumps({'inventoryPhase': phase, 'outcome': 'STARTED', 'budgetSeconds': budget}), flush=True)
    try:
        result = subprocess.run(argv, capture_output=True, timeout=budget, check=False)
    except subprocess.TimeoutExpired:
        raise Stop(phase + '_timeout') from None
    except OSError:
        raise Stop(phase + '_start_failed') from None
    print(json.dumps({'inventoryPhase': phase, 'outcome': 'COMPLETED',
                      'elapsedSeconds': round(time.monotonic() - started, 3),
                      'exitStatus': result.returncode}), flush=True)
    require(result.returncode == 0, phase + '_failed')
    require(len(result.stdout) <= 1048576 and len(result.stderr) <= 65536,
            phase + '_output_limit')
    try:
        return result.stdout.decode('utf-8').strip()
    except UnicodeError:
        raise Stop(phase + '_invalid_encoding') from None


def project_runtimes(raw):
    require(type(raw) is dict and type(raw.get('runtimes')) is list, 'runtime_schema_invalid')
    values = []
    for item in raw['runtimes']:
        require(type(item) is dict, 'runtime_entry_invalid')
        name = item.get('name')
        if type(name) is not str or not name.startswith('iOS '):
            continue
        identifier, version, available = item.get('identifier'), item.get('version'), item.get('isAvailable')
        require(re.fullmatch(r'iOS [0-9.]+', name) and type(identifier) is str
                and re.fullmatch(r'com\.apple\.CoreSimulator\.SimRuntime\.iOS-[0-9-]+', identifier)
                and type(version) is str and re.fullmatch(r'[0-9.]+', version)
                and type(available) is bool, 'ios_runtime_entry_invalid')
        values.append({'name': name, 'identifier': identifier, 'version': version, 'isAvailable': available})
    require(0 < len(values) <= 100, 'ios_runtime_inventory_empty_or_excessive')
    return values


def project_iphone_types(raw):
    require(type(raw) is dict and type(raw.get('devicetypes')) is list, 'device_type_schema_invalid')
    candidates = {
        'iPhone 16 Pro': 'com.apple.CoreSimulator.SimDeviceType.iPhone-16-Pro',
        'iPhone 17 Pro': 'com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro',
    }
    values = []
    for item in raw['devicetypes']:
        # Only the two reviewed candidates are relevant. Do not validate or export
        # unrelated catalog entries, whose formatting is outside this lane's scope.
        if type(item) is not dict:
            continue
        name = item.get('name')
        if type(name) is not str or name not in candidates:
            continue
        identifier = item.get('identifier')
        require(type(identifier) is str and identifier == candidates[name],
                'iphone_device_type_entry_invalid')
        values.append({'name': name, 'identifier': identifier})
    require(0 < len(values) <= 100, 'iphone_device_type_inventory_empty_or_excessive')
    return values

def main():
    require(platform.system() == 'Darwin' and platform.machine() == 'arm64', 'arm64_macOS_host_required')
    # Read only these documented job-context variables and DEVELOPER_DIR.
    # No environment dump, credentials, user names, machine names or device inventory.
    run_id = os.environ.get('CM_BUILD_ID', '')
    commit = os.environ.get('CM_COMMIT', '')
    require(re.fullmatch(r'[0-9a-f]{24}|[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}', run_id),
            'codemagic_owned_job_missing')
    require(os.environ.get('CM_PROJECT_ID') == EXPECTED_PROJECT, 'codemagic_project_mismatch')
    require(os.environ.get('CM_BRANCH') == EXPECTED_BRANCH, 'codemagic_branch_mismatch')
    require(os.environ.get('CM_REPO_SLUG', '').lower() == 'pinegrass/ari', 'codemagic_repository_mismatch')
    require(re.fullmatch(r'[0-9a-f]{40}', commit), 'codemagic_source_identity_missing')
    checkout_value = os.environ.get('CM_BUILD_DIR', '')
    require(checkout_value and Path(checkout_value).is_absolute(), 'owned_checkout_missing')
    checkout = Path(checkout_value).resolve(strict=True)
    require(checkout.is_dir() and Path(__file__).resolve().is_relative_to(checkout), 'owned_checkout_mismatch')
    env_developer = os.environ.get('DEVELOPER_DIR')
    if env_developer is not None:
        env_developer = developer_path(env_developer.rstrip('/'))
    selected = developer_path(inventory_command('selected_developer_directory'))
    version_text = inventory_command('selected_xcode_version')
    version = re.fullmatch(r'Xcode ([0-9.]+)\nBuild version ([A-Za-z0-9]+)', version_text)
    require(version is not None, 'selected_xcode_version_unrecognized')
    simctl = inventory_command('effective_simctl_path')
    suffix = '/usr/bin/simctl'
    require(simctl.endswith(suffix), 'effective_simctl_path_unrecognized')
    effective = developer_path(simctl[:-len(suffix)])
    runtimes = project_runtimes(json.loads(inventory_command('ios_runtime_inventory')))
    types = project_iphone_types(json.loads(inventory_command('iphone_device_type_inventory')))
    payload = {
        'schema': 1, 'status': 'PASS_READ_ONLY_ENVIRONMENT_INVENTORY',
        'provider': 'codemagic', 'runId': run_id, 'workflowSourceCommit': commit,
        'projectId': EXPECTED_PROJECT, 'branch': EXPECTED_BRANCH,
        'hostArchitecture': platform.machine(),
        'developerDirEnvironment': env_developer,
        'xcodeSelectDeveloperDir': selected, 'effectiveSimctlDeveloperDir': effective,
        'xcodeVersion': version.group(1), 'xcodeBuildVersion': version.group(2),
        'iosRuntimes': runtimes, 'iphoneDeviceTypes': types,
        'simulatorCreated': False, 'appInstalled': False, 'appLaunched': False,
        'nativeHarnessBuilt': False, 'fixtureInputs': 0, 'providerRequests': 0,
        'nativeUIAcceptance': 'NOT_EXERCISED', 'screenshotResolution': 'NOT_OBSERVED',
        'runtimeDeviceCompatibility': 'NOT_TESTED',
    }
    output = checkout / 'build/ios-codemagic-inventory'
    require(not output.exists() and not output.is_symlink(), 'inventory_output_must_be_fresh')
    output.mkdir(parents=True, mode=0o700)
    data = json.dumps(payload, indent=2) + '\n'
    require(len(data.encode()) <= 65536, 'safe_inventory_size_limit')
    (output / 'inventory-safe.json').write_text(data, encoding='utf-8')
    print(json.dumps({'status': payload['status'], 'fixtureInputs': 0,
                      'appInstalled': False, 'nativeHarnessBuilt': False}), flush=True)


if __name__ == '__main__':
    try:
        main()
    except Stop as error:
        print(json.dumps({'status': 'STOP', 'reason': str(error)}), flush=True)
        raise SystemExit(2)
    except Exception:
        print(json.dumps({'status': 'STOP', 'reason': 'inventory_private_internal_failure'}), flush=True)
        raise SystemExit(2)
