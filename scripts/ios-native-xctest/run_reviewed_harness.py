"""macOS CI proposal only; default NOT_READY, no install/download/credential provisioning.

Root's existing isolated-simulator preparation owns archive download, static
inspection, nonce-owned simulator boot and exact unmodified Ari installation.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import plistlib
import re
import signal
import struct
import subprocess
import tempfile
import time

HERE = Path(__file__).resolve().parent
ALLOWED_CAPTURES = {'01-home.png', '02-weekly.png', '03-monthly.png'}
PINNED_SOURCE='e48d5d8c8c65a1d7fed1f3719b01f949753f62ac'
PINNED_ARCHIVE='593b66a0f9f682f7b2ab43fca6b72e7839de500f0ca9bdffa8d445c542e30078'
STATIC_RECEIPT='460b4b3d69f8a7e7541ecc5c37fee67b4e655f8b363b1ab4ff13c0de02d654fd'
NATIVE_EXECUTABLE='91287336cb0d594a7af30db7b6b26ec3b0c140ba87219e0a5cb4dd9ee36c683a'
STATIC_BINDING_SHA256='7225d275ee4b7dc2e3171c7b8ac0e6e7aeb7952b00ae0896393552f353b0d125'



class Stop(Exception):
    pass


def require(value, code):
    if not value:
        raise Stop(code)


def sha(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


METADATA_PHASES = frozenset({
    'metadata_xcode_version', 'metadata_app_code_container',
    'metadata_executable_architectures', 'metadata_executable_platform',
    'metadata_harness_data_container', 'metadata_failure_harness_data_container',
})
XCODE_PHASES = frozenset({'harness_build', 'harness_test'})
SUMMARY_PHASES = frozenset({'failure_test_summary'})
SAFE_SWIFT_STAGES = frozenset(['setup', 'launch', 'initial_login', 'home_capture', 'reports', 'ai_entry', 'cold_retained', 'logout', 'cold_signed_out', 'relogin', 'final_proof', 'initial_onboarding', 'initial_provider_screen', 'initial_email_fields', 'initial_submit', 'initial_home_wait', 'relogin_onboarding', 'relogin_provider_screen', 'relogin_email_fields', 'relogin_submit', 'relogin_home_wait', 'reports_weekly', 'reports_monthly', 'reports_return', 'ai_editor', 'ai_decline', 'ai_allow', 'ai_response', 'ai_manual_exit', 'initial_email_query', 'initial_password_query', 'initial_email_wait', 'initial_password_wait', 'initial_password_count', 'initial_email_readiness', 'initial_email_tap', 'initial_email_type', 'initial_password_readiness', 'initial_password_tap', 'initial_password_type', 'relogin_email_query', 'relogin_password_query', 'relogin_email_wait', 'relogin_password_wait', 'relogin_password_count', 'relogin_email_readiness', 'relogin_email_tap', 'relogin_email_type', 'relogin_password_readiness', 'relogin_password_tap', 'relogin_password_type'])
SAFE_SWIFT_STEPS = frozenset(['AI_action_did_not_become_usable', 'AI_entry_did_not_return_control', 'capture_privacy_guard', 'credential_fields_missing', 'entry_editor_missing', 'expected_action_not_hittable', 'expected_screen_missing', 'fictional_fixture_namespace_mismatch', 'home_not_authenticated', 'low_confidence_edit_exit_failed', 'manual_draft_amount_not_preserved', 'permission_did_not_close', 'runner_configuration_missing', 'unexpected_native_AI_alert', 'unexpected_preexisting_session', 'non_step_error', 'native_xctest_issue', 'app_not_stopped_before_activation', 'app_did_not_reach_foreground_after_activation', 'auth_scroll_view_not_unique', 'auth_scroll_view_not_hittable', 'auth_field_not_hittable'])
OWNED_RUNNER_BUNDLE = 'com.pinegrass.ari.qa.uitests.xctrunner'


class HarnessCommandFailure(Stop):
    def __init__(self, phase, outcome):
        require(phase in METADATA_PHASES | XCODE_PHASES | SUMMARY_PHASES, 'unknown_harness_phase')
        require(outcome in {'timeout', 'failed', 'start_failed'}, 'unknown_harness_outcome')
        self.phase, self.outcome = phase, outcome
        super().__init__('native_'+phase+'_'+outcome)


def emit_phase(phase, outcome, started, timeout, **counts):
    require(phase in METADATA_PHASES | XCODE_PHASES | SUMMARY_PHASES, 'unknown_harness_phase')
    require(outcome in {'start', 'completed', 'timeout', 'failed', 'start_failed'}, 'unknown_harness_outcome')
    require(set(counts) <= {'exitStatus', 'stdoutBytes', 'stderrBytes', 'privateLogBytes'},
            'unsafe_harness_telemetry_key')
    require(all(value is None or type(value) is int for value in counts.values()),
            'unsafe_harness_telemetry_value')
    print(json.dumps({'nativeHarnessPhase': phase, 'outcome': outcome,
                      'timeoutSeconds': timeout,
                      'elapsedSeconds': round(time.monotonic()-started, 3), **counts}), flush=True)


def command(argv, *, phase, env=None, timeout=30):
    require(phase in METADATA_PHASES, 'unknown_metadata_phase')
    started = time.monotonic()
    emit_phase(phase, 'start', started, timeout)
    try:
        p = subprocess.run(argv, capture_output=True, timeout=timeout, env=env)
    except subprocess.TimeoutExpired as error:
        emit_phase(phase, 'timeout', started, timeout, exitStatus=None,
                   stdoutBytes=len(error.output or b''), stderrBytes=len(error.stderr or b''))
        raise HarnessCommandFailure(phase, 'timeout') from None
    except OSError:
        emit_phase(phase, 'start_failed', started, timeout, exitStatus=None)
        raise HarnessCommandFailure(phase, 'start_failed') from None
    outcome = 'completed' if p.returncode == 0 else 'failed'
    emit_phase(phase, outcome, started, timeout, exitStatus=p.returncode,
               stdoutBytes=len(p.stdout or b''), stderrBytes=len(p.stderr or b''))
    if p.returncode != 0:
        raise HarnessCommandFailure(phase, 'failed')
    return p.stdout.decode('utf-8', 'replace').strip()


def private_xcode(argv, logfile, env, timeout, *, phase):
    require(phase in XCODE_PHASES | SUMMARY_PHASES, 'unknown_xcode_phase')
    started = time.monotonic()
    emit_phase(phase, 'start', started, timeout)
    with logfile.open('wb') as log:
        os.chmod(logfile, 0o600)
        try:
            p = subprocess.Popen(argv, stdout=log, stderr=subprocess.STDOUT,
                                 env=env, start_new_session=True)
        except OSError:
            emit_phase(phase, 'start_failed', started, timeout, exitStatus=None, privateLogBytes=0)
            raise HarnessCommandFailure(phase, 'start_failed') from None
        try:
            result = p.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(p.pid, signal.SIGTERM)
                try:
                    p.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    os.killpg(p.pid, signal.SIGKILL)
                    p.wait(timeout=5)
            except (ProcessLookupError, subprocess.TimeoutExpired):
                pass
            log.flush()
            emit_phase(phase, 'timeout', started, timeout, exitStatus=None,
                       privateLogBytes=logfile.stat().st_size)
            raise HarnessCommandFailure(phase, 'timeout') from None
    emit_phase(phase, 'completed' if result == 0 else 'failed', started, timeout,
               exitStatus=result, privateLogBytes=logfile.stat().st_size)
    if result != 0:
        raise HarnessCommandFailure(phase, 'failed')


FIELDS = ('totalTestCount', 'failedTests', 'passedTests', 'skippedTests')


def safe_summary_projection(raw):
    unavailable = {'schema': 1, 'testCountState': 'UNAVAILABLE'}
    if type(raw) is not dict:
        return unavailable
    projected = {}
    for key in FIELDS:
        value = raw.get(key)
        if type(value) is not int or not 0 <= value <= 100:
            return unavailable
        projected[key] = value
    total = projected['totalTestCount']
    parts = sum(projected[key] for key in FIELDS[1:])
    if any(projected[key] > total for key in FIELDS[1:]) or parts > total:
        return unavailable
    return {
        'schema': 1,
        'testCountState': 'ZERO_REPORTED_TESTS' if total == 0 else 'REPORTED_TESTS_PRESENT',
        **projected,
    }



def failed_test_summary(private, clean_env, failure):
    unavailable = {'schema': 1, 'testCountState': 'UNAVAILABLE'}
    # Nonzero wait completion proves the test command terminated. For timeout
    # or start failure do not infer completion/counts from a partial bundle.
    if failure.phase != 'harness_test' or failure.outcome != 'failed':
        return unavailable
    try:
        private = private.resolve(strict=True)
        bundle = private/'Private.xcresult'
        require(not bundle.is_symlink() and bundle.is_dir()
                and bundle.resolve(strict=True).is_relative_to(private), 'private_result_bundle_invalid')
        summary = private/'failure-count-summary.private.json'
        require(not summary.exists(), 'private_summary_output_must_be_fresh')
        private_xcode(['xcrun', 'xcresulttool', 'get', 'test-results', 'summary', '--path', str(bundle)],
                      summary, clean_env, 15, phase='failure_test_summary')
        require(not summary.is_symlink() and summary.resolve(strict=True).is_relative_to(private)
                and 0 < summary.stat().st_size <= 65536, 'private_summary_size_invalid')
        with summary.open('rb') as stream:
            raw = stream.read(65537)
        require(len(raw) <= 65536, 'private_summary_size_invalid')
        return safe_summary_projection(json.loads(raw))
    except Exception:
        return unavailable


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
            and value['sourceCommit']==spec['sourceCommit']==PINNED_SOURCE
            and value['archiveSha256']==spec['archiveSha256']==PINNED_ARCHIVE,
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


def validate_swift_diagnostic(data):
    require(type(data) is dict and set(data) == {'schema', 'stage', 'step'},
            'safe_diagnostic_invalid_keys')
    require(type(data['schema']) is int and data['schema'] == 1
            and type(data['stage']) is str and data['stage'] in SAFE_SWIFT_STAGES
            and type(data['step']) is str and data['step'] in SAFE_SWIFT_STEPS,
            'safe_diagnostic_invalid_value')
    return {'schema': 1, 'stage': data['stage'], 'step': data['step']}


def load_owned_simulator_state(udid):
    run_id = os.environ.get('GITHUB_RUN_ID', '')
    require(run_id.isdigit(), 'safe_diagnostic_owned_job_missing')
    state = json.loads((Path(os.environ['RUNNER_TEMP']).resolve()
                        /'ari-native-xctest-prepared/owned-state.json').read_text())
    require(state.get('createdByThisJob') is True and state.get('runId') == run_id
            and state.get('udid') == udid
            and isinstance(state.get('name'), str)
            and re.fullmatch('Ari XCTest '+run_id+' [0-9a-f]{8}', state['name'])
            and isinstance(state.get('runtime'), str)
            and state['runtime'].startswith('com.apple.CoreSimulator.SimRuntime.iOS-'),
            'safe_diagnostic_owned_simulator_mismatch')
    return state


def read_owned_runner_diagnostic(udid, runner_bundle, expected_state):
    require(re.fullmatch('[A-Fa-f0-9-]{36}', udid), 'safe_diagnostic_invalid_simulator')
    require(runner_bundle == OWNED_RUNNER_BUNDLE, 'safe_diagnostic_not_owned_runner')
    require(load_owned_simulator_state(udid) == expected_state, 'safe_diagnostic_owned_state_changed')
    reply = command(['xcrun', 'simctl', 'get_app_container', udid, runner_bundle, 'data'],
                    phase='metadata_failure_harness_data_container')
    require(reply and '\n' not in reply and '\r' not in reply,
            'safe_diagnostic_container_invalid')
    root = Path(reply)
    require(root.is_absolute(), 'safe_diagnostic_container_invalid')
    root = root.resolve(strict=True)
    parts = root.parts
    positions = [i for i, value in enumerate(parts) if value == udid]
    require(len(positions) == 1, 'safe_diagnostic_simulator_mismatch')
    i = positions[0]
    require(parts[i+1:i+5] == ('data', 'Containers', 'Data', 'Application')
            and len(parts[i+5:]) == 1 and root.is_dir(), 'safe_diagnostic_container_invalid')
    # Read one fixed file of our freshly built runner; never the Ari sandbox.
    path = root/'Documents/AriSafeDiagnostic/failure.json'
    require(not path.is_symlink(), 'safe_diagnostic_symlink_rejected')
    path = path.resolve(strict=True)
    require(path.is_relative_to(root) and path.is_file()
            and 0 < path.stat().st_size <= 1024, 'safe_diagnostic_file_invalid')
    with path.open('rb') as stream:
        raw = stream.read(1025)
    require(len(raw) <= 1024, 'safe_diagnostic_file_invalid')
    return validate_swift_diagnostic(json.loads(raw))


def publish_failure_diagnostic(error, temp_root, udid, runner_bundle=None, owned_state=None, test_counts=None):
    # Failure diagnostics never create or populate the passed-PNG directory.
    require(type(error) is HarnessCommandFailure and error.phase in XCODE_PHASES,
            'safe_diagnostic_wrong_failure_phase')
    payload = {'schema': 1, 'phase': error.phase, 'outcome': error.outcome,
               'nativeDiagnosticState': 'NOT_REQUESTED'}
    if error.phase == 'harness_test':
        payload['reportedTestCounts'] = safe_summary_projection(test_counts)
        try:
            safe = read_owned_runner_diagnostic(udid, runner_bundle, owned_state)
            payload.update({'nativeDiagnosticState': 'VALID',
                            'uiStage': safe['stage'], 'uiStep': safe['step']})
        except (Stop, OSError, ValueError, TypeError, KeyError):
            # Preserve the original typed test failure even if this bounded
            # diagnostic command/file is missing, malformed or times out.
            payload['nativeDiagnosticState'] = 'UNAVAILABLE_OR_REJECTED'
    destination = temp_root/'ari-native-xctest-diagnostics'
    try:
        require(not destination.exists(), 'safe_diagnostic_output_must_be_fresh')
        destination.mkdir(mode=0o700)
        (destination/'diagnostic.json').write_text(json.dumps(payload, indent=2)+'\n')
    except (Stop, OSError):
        print(json.dumps({'safeNativeFailurePublication': 'UNAVAILABLE'}), flush=True)
    print(json.dumps({'safeNativeFailure': payload}), flush=True)


def inside(root, relative):
    require(isinstance(relative, str) and relative, 'candidate_relative_path_missing')
    result = (root / relative).resolve()
    require(result.is_relative_to(root.resolve()), 'candidate_path_outside_app')
    require(result.is_file(), 'candidate_file_missing')
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--spec', type=Path, default=HERE / 'candidate-spec.json')
    parser.add_argument('--archive', type=Path, required=True)
    parser.add_argument('--owned-simulator-udid', required=True)
    args = parser.parse_args()
    spec = json.loads(args.spec.read_text())
    require(spec.get('status') == 'READY', 'candidate_NOT_READY')
    require(spec.get('independentStaticInspection') == 'PASS', 'static_inspection_pending')
    require(spec.get('fixtureIsolationApproved') is True, 'fictional_fixture_scope_missing')
    require(spec.get('selectorContractReviewedAgainstExactSource') is True, 'postfix_selectors_unreviewed')
    require(platform.system() == 'Darwin', 'macOS_runner_required')
    require(platform.machine() == spec['expectedMachineArchitecture'], 'runner_architecture_mismatch')
    require(re.fullmatch('[0-9a-f]{40}', spec.get('sourceCommit', '')), 'source_pin_missing')
    for key in ['archiveSha256', 'executableSha256', 'embeddedJsSha256', 'expoPlistSha256',
                'infoPlistSha256', 'runtimeFingerprintSha256']:
        require(re.fullmatch('[0-9a-f]{64}', spec.get(key, '')), 'candidate_hash_pin_missing')
    require(args.archive.is_file() and sha(args.archive) == spec['archiveSha256'], 'archive_hash_mismatch')
    require(spec.get('bundleIdentifier') == 'com.pinegrass.ari', 'unexpected_bundle_identifier')
    require(re.fullmatch('[A-Fa-f0-9-]{36}', args.owned_simulator_udid), 'simulator_id_invalid')
    owned_state = load_owned_simulator_state(args.owned_simulator_udid)
    require(os.environ.get('DEVELOPER_DIR') == spec['xcodeDeveloperDir'], 'Xcode_path_mismatch')
    require(command(['xcodebuild', '-version'], phase='metadata_xcode_version').startswith(spec['expectedXcodeVersionPrefix']), 'Xcode_version_mismatch')

    # App-code container only. No account storage, defaults or keychain access.
    app = Path(command(['xcrun', 'simctl', 'get_app_container', args.owned_simulator_udid,
                        spec['bundleIdentifier'], 'app'], phase='metadata_app_code_container')).resolve()
    info_path = inside(app, 'Info.plist')
    require(sha(info_path) == spec['infoPlistSha256'], 'installed_info_plist_mismatch')
    info = plistlib.loads(info_path.read_bytes())
    require(info.get('CFBundleIdentifier') == spec['bundleIdentifier'], 'installed_identity_mismatch')
    require(str(info.get('CFBundleShortVersionString')) == spec['version'], 'installed_version_mismatch')
    require(str(info.get('CFBundleVersion')) == spec['build'], 'installed_build_mismatch')
    executable = inside(app, info['CFBundleExecutable'])
    require(sha(executable) == spec['executableSha256'], 'installed_executable_mismatch')
    require(sha(inside(app, spec['embeddedJsRelativePath'])) == spec['embeddedJsSha256'], 'installed_JS_mismatch')
    expo_path = inside(app, spec['expoPlistRelativePath'])
    require(sha(expo_path) == spec['expoPlistSha256'], 'installed_expo_config_mismatch')
    expo = plistlib.loads(expo_path.read_bytes())
    require(spec['otaEnabled'] is False and expo.get('EXUpdatesEnabled') is False, 'OTA_not_disabled')
    require(expo.get('EXUpdatesRuntimeVersion') == spec['runtimeMode'], 'installed_runtime_mode_mismatch')
    require(spec['runtimeMode'] == 'file:fingerprint', 'unsupported_runtime_mode')
    fingerprint = inside(app, spec['runtimeFingerprintRelativePath'])
    require(sha(fingerprint) == spec['runtimeFingerprintSha256'], 'installed_runtime_resource_hash_mismatch')
    require(fingerprint.read_text().strip() == spec['runtimeVersion'], 'installed_runtime_mismatch')
    verify_static_native_binding(executable, spec)
    print(json.dumps({'nativeVerificationMethod': 'EXACT_HASH_BOUND_TO_PRIOR_INDEPENDENT_MACHO_INSPECTION',
                      'staticReceiptSha256': STATIC_RECEIPT, 'staticNativeBindingSha256': STATIC_BINDING_SHA256,
                      'freshLipoOrVtoolProbePerformed': False}), flush=True)

    secret_names = ('ARI_QA_EMAIL', 'ARI_QA_PASSWORD')
    require(all(os.environ.get(k) for k in secret_names), 'root_managed_fixture_secrets_missing')
    require(re.fullmatch(r'ari-ios-[0-9a-f]{32}@qa\.pinegrass\.in', os.environ['ARI_QA_EMAIL'])
            and len(os.environ['ARI_QA_PASSWORD']) >= 24, 'fictional_fixture_namespace_mismatch')
    allow_provider = spec.get('allowProviderProbe') is True
    require(not allow_provider or spec.get('providerProbeAuthorization') == 'root-approved-one-fictional-request',
            'provider_probe_not_authorized')
    temp_root = Path(os.environ['RUNNER_TEMP']).resolve()
    private = Path(tempfile.mkdtemp(prefix='ari-native-xctest-private-', dir=temp_root))
    os.chmod(private, 0o700)
    derived = private / 'DerivedData'
    project = HERE / 'Harness/AriNativeHarness.xcodeproj'
    # Build environment excludes fixture secrets and all TEST_RUNNER_ variables.
    clean_env = {k: v for k, v in os.environ.items()
                 if k not in secret_names and not k.startswith('TEST_RUNNER_')}
    destination = 'platform=iOS Simulator,id=' + args.owned_simulator_udid
    try:
        private_xcode(['xcodebuild', '-quiet', 'build-for-testing', '-project', str(project),
                       '-scheme', 'AriNativeHarness', '-sdk', 'iphonesimulator',
                       '-destination', destination, '-derivedDataPath', str(derived),
                       'CODE_SIGNING_ALLOWED=NO'], private/'harness-build.log', clean_env, 300, phase='harness_build')
    except HarnessCommandFailure as error:
        publish_failure_diagnostic(error, temp_root, args.owned_simulator_udid)
        raise
    plans = list((derived/'Build/Products').glob('*.xctestrun'))
    require(len(plans) == 1, 'unique_xctestrun_missing')
    # Infer the generated runner bundle ID from the official build output.
    runners = list((derived/'Build/Products').glob('*-iphonesimulator/AriNativeUITests-Runner.app'))
    require(len(runners) == 1, 'UITest_runner_product_missing')
    runner_info = plistlib.loads((runners[0]/'Info.plist').read_bytes())
    runner_bundle = runner_info['CFBundleIdentifier']
    require(runner_bundle == OWNED_RUNNER_BUNDLE, 'unexpected_runner_identity')
    # Apple documents TEST_RUNNER_ stripping for the test-runner process.
    test_env = dict(clean_env)
    for key in secret_names:
        test_env['TEST_RUNNER_' + key] = os.environ[key]
    test_env.update({'TEST_RUNNER_ARI_CANDIDATE_READY': 'true',
                     'TEST_RUNNER_ARI_PINNED_SOURCE': spec['sourceCommit'],
                     'TEST_RUNNER_ARI_ALLOW_PROVIDER_PROBE': 'true' if allow_provider else 'false'})
    try:
        private_xcode(['xcodebuild', '-quiet', 'test-without-building', '-xctestrun', str(plans[0]),
                       '-destination', destination, '-parallel-testing-enabled', 'NO',
                       '-resultBundlePath', str(private/'Private.xcresult')],
                      private/'harness-test.log', test_env, 600, phase='harness_test')
    except HarnessCommandFailure as error:
        counts = failed_test_summary(private, clean_env, error)
        publish_failure_diagnostic(error, temp_root, args.owned_simulator_udid, runner_bundle, owned_state, counts)
        raise
    runner_data = Path(command(['xcrun', 'simctl', 'get_app_container', args.owned_simulator_udid,
                                runner_bundle, 'data'], phase='metadata_harness_data_container')).resolve()
    captures = runner_data / 'Documents/AriPassedCaptures'
    proof = json.loads((captures/'proof.json').read_text())
    require(proof.get('status') == 'PASS_NORMAL_UI_BOUNDED_CORE', 'UI_proof_not_final_pass')
    require(proof.get('sourceCommit') == spec['sourceCommit'], 'UI_proof_source_mismatch')
    require(set(proof.get('captures', [])) == ALLOWED_CAPTURES, 'capture_allowlist_mismatch')
    public = temp_root / 'ari-native-xctest-public'
    require(not public.exists(), 'public_output_must_be_fresh')
    public.mkdir(mode=0o700)
    exported = []
    for name in sorted(ALLOWED_CAPTURES):
        data = (captures/name).read_bytes()
        require(data[:8] == b'\x89PNG\r\n\x1a\n', 'non_PNG_capture')
        require(list(struct.unpack('>II', data[16:24])) == spec['expectedPngSize'], 'capture_size_mismatch')
        (public/name).write_bytes(data)
        exported.append({'file': name, 'sha256': hashlib.sha256(data).hexdigest()})
    (public/'proof.json').write_text(json.dumps(proof, indent=2)+'\n')
    provenance = {'sourceCommit': spec['sourceCommit'], 'archiveSha256': spec['archiveSha256'],
                  'runtimeVersion': spec['runtimeVersion'], 'captures': exported,
                  'rawXcresultAndLogsUploaded': False, 'harnessBuildDoesNotRebuildAri': True}
    (public/'provenance.json').write_text(json.dumps(provenance, indent=2)+'\n')
    print(json.dumps({'status': 'PASS_BOUNDED_NATIVE_XCTEST', 'publicOutput': str(public),
                      'sourceCommit': spec['sourceCommit'], 'captureCount': len(exported),
                      'lowConfidence': proof.get('nativeLowConfidence')}))


if __name__ == '__main__':
    try:
        main()
    except Stop as error:
        print(json.dumps({'status': 'STOP', 'reason': str(error)}))
        raise SystemExit(2)
    except Exception:
        # Do not emit exception values/tracebacks or raw test diagnostics.
        print(json.dumps({'status': 'STOP', 'reason': 'harness_internal_failure_private_diagnostics_only'}))
        raise SystemExit(1)
