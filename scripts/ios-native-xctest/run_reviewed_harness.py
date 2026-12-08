"""macOS CI proposal only; default NOT_READY, no install/download/credential provisioning.

Root's existing isolated-simulator preparation owns archive download, static
inspection, nonce-owned simulator boot and exact unmodified Ari installation.
"""
from datetime import datetime, timezone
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
import shutil
import time

HERE = Path(__file__).resolve().parent
from safe_export import ExportError, clean_native_environment, sanitize_proof, validate_native_png
from installed_macho import InstalledMachOError, inspect_installed_macho
from partial_failure_export import export_partial, fixed_read, validate_report_diagnostic, validate_ai_editor_progress, validate_password_guard_diagnostic, validate_signed_out_diagnostic, validate_xct_issue_diagnostic, validate_capture_boundary_diagnostic
ALLOWED_CAPTURES = {'01-home.png', '02-weekly.png', '03-monthly.png'}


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
SAFE_SWIFT_STAGES = frozenset(['setup', 'launch', 'initial_login', 'home_capture', 'reports', 'ai_entry', 'cold_retained', 'logout', 'cold_signed_out', 'relogin', 'final_proof', 'initial_onboarding', 'initial_provider_screen', 'initial_email_fields', 'initial_submit', 'initial_home_wait', 'relogin_onboarding', 'relogin_provider_screen', 'relogin_email_fields', 'relogin_submit', 'relogin_home_wait', 'reports_weekly', 'reports_monthly', 'reports_return', 'ai_editor', 'ai_decline', 'ai_allow', 'ai_response', 'ai_manual_exit'])
SAFE_SWIFT_STEPS = frozenset(['signed_out_root_not_settled','quickpath_context_rejected','quickpath_tutorial_limit','quickpath_tutorial_still_present','unknown_system_prompt','password_prompt_still_present','password_decline_limit','keyboard_not_ready','AI_action_did_not_become_usable', 'AI_entry_did_not_return_control', 'capture_privacy_guard', 'credential_fields_missing', 'entry_editor_missing', 'expected_action_not_hittable', 'expected_screen_missing', 'fictional_fixture_namespace_mismatch', 'home_not_authenticated', 'low_confidence_edit_exit_failed', 'manual_draft_amount_not_preserved', 'permission_did_not_close', 'runner_configuration_missing', 'unexpected_native_AI_alert', 'unexpected_preexisting_session', 'credential_field_not_hittable', 'credential_fields_not_empty', 'email_value_mismatch', 'password_mask_mismatch', 'login_scroll_container_missing', 'report_anchor_changed', 'report_period_not_settled', 'logout_confirmation_missing', 'AI_description_mismatch', 'AI_category_type_missing', 'non_step_error'])
OWNED_RUNNER_BUNDLE = 'com.pinegrass.ari.qa.uitests.xctrunner'


class HarnessCommandFailure(Stop):
    def __init__(self, phase, outcome):
        require(phase in METADATA_PHASES | XCODE_PHASES, 'unknown_harness_phase')
        require(outcome in {'timeout', 'failed', 'start_failed'}, 'unknown_harness_outcome')
        self.phase, self.outcome = phase, outcome
        super().__init__('native_'+phase+'_'+outcome)


def emit_phase(phase, outcome, started, timeout, **counts):
    require(phase in METADATA_PHASES | XCODE_PHASES, 'unknown_harness_phase')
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
    require(phase in XCODE_PHASES, 'unknown_xcode_phase')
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


def owned_runner_root(udid, runner_bundle, expected_state):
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
    return root


def read_owned_runner_diagnostic(udid, runner_bundle, expected_state):
    root = owned_runner_root(udid, runner_bundle, expected_state)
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


CREDENTIAL_INTS = {'phase','emailExpectedLength','emailActualLength','emailPrefixLength','passwordExpectedLength','passwordActualLength','passwordPrefixLength'}
CREDENTIAL_BOOLS = {'emailPrefixMatches','emailExactMatches','retryUsed','passwordStarted'}

def validate_credential_progress(value):
    require(type(value)is dict and set(value)=={'schema'}|CREDENTIAL_INTS|CREDENTIAL_BOOLS,'credential_diagnostic_keys')
    require(type(value['schema'])is int and value['schema']==1,'credential_diagnostic_schema')
    require(all(type(value[k])is int and 0<=value[k]<=256 for k in CREDENTIAL_INTS) and value['phase']<=8,'credential_diagnostic_bounds')
    require(all(type(value[k])is bool for k in CREDENTIAL_BOOLS),'credential_diagnostic_booleans')
    return {k:value[k]for k in sorted(value)}


def safe_read_failure_reason(error):
    if isinstance(error,FileNotFoundError):return 'FILE_MISSING'
    if isinstance(error,json.JSONDecodeError):return 'JSON_MALFORMED'
    if isinstance(error,HarnessCommandFailure):return 'METADATA_COMMAND_FAILED'
    if isinstance(error,Stop):return 'SOURCE_VALIDATION_REJECTED'
    if isinstance(error,OSError):return 'READ_OS_ERROR'
    if isinstance(error,KeyError):return 'STRUCTURE_KEY_ERROR'
    if isinstance(error,TypeError):return 'STRUCTURE_TYPE_ERROR'
    return 'VALUE_REJECTED'


def validate_stage_progress(value):
    require(type(value)is dict and set(value)=={'schema','stage','testBodyEntered','ownThrowRecorded','launchReturned'},'stage_progress_keys')
    require(type(value['schema'])is int and value['schema']==1 and type(value['stage'])is str and value['stage']in SAFE_SWIFT_STAGES,'stage_progress_enum')
    require(type(value['testBodyEntered'])is bool and type(value['ownThrowRecorded'])is bool and type(value['launchReturned'])is bool,'stage_progress_booleans')
    return {k:value[k]for k in sorted(value)}


def classify_private_test_log(path):
    # Never return raw log bytes, lines, paths, exception messages or captures.
    try:
        require(path is not None and path.is_file()and not path.is_symlink()and path.stat().st_size<=4*1024*1024,'private_log_bound')
        with path.open('rb')as stream:raw=stream.read(4*1024*1024+1)
        require(len(raw)<=4*1024*1024,'private_log_bound')
        text=raw.decode('utf8','replace')
        flags={
          'ownedMethodStarted':bool(re.search(r"Test Case[^\n]{0,200}ExistingAriUITests[^\n]{0,100}testExistingAppNormalUI[^\n]{0,20}started",text)),
          'ownedMethodFailed':bool(re.search(r"Test Case[^\n]{0,200}ExistingAriUITests[^\n]{0,100}testExistingAppNormalUI[^\n]{0,20}failed",text)),
          'ownedMethodPassed':bool(re.search(r"Test Case[^\n]{0,200}ExistingAriUITests[^\n]{0,100}testExistingAppNormalUI[^\n]{0,20}passed",text)),
          'runnerLaunchFailureText':any(x in text for x in ('Failed to establish communication with the test runner','The test runner failed to initialize','Early unexpected exit, operation never finished bootstrapping','Failed to launch test runner')),
          'testProcessCrashText':'Test runner crashed'in text or 'test runner process exited'in text,
          'testingCancelledText':'Testing cancelled'in text,
          'testSummaryFailedText':'Testing failed:'in text or '** TEST EXECUTE FAILED **'in text}
        return {'classification':('RUNNER_LAUNCH_FAILURE_TEXT'if flags['runnerLaunchFailureText']else 'OWNED_METHOD_FAILED_TEXT'if flags['ownedMethodFailed']else 'OWNED_METHOD_PASSED_TEXT'if flags['ownedMethodPassed']else 'OWNED_METHOD_STARTED_TEXT'if flags['ownedMethodStarted']else 'NO_MATCHED_SESSION_EVIDENCE'),**flags}
    except (Stop,OSError,ValueError,TypeError):return {'classification':'PRIVATE_LOG_UNAVAILABLE_OR_REJECTED'}


def publish_failure_diagnostic(error, temp_root, udid, runner_bundle=None, owned_state=None, spec=None, private_test_log=None, capture_anchor=None):
    # Failure diagnostics never create or populate the passed-PNG directory.
    require(type(error) is HarnessCommandFailure and error.phase in XCODE_PHASES,
            'safe_diagnostic_wrong_failure_phase')
    payload = {'schema': 1, 'phase': error.phase, 'outcome': error.outcome,
               'nativeDiagnosticState': 'NOT_REQUESTED'}
    if error.phase == 'harness_test':
        try:
            safe = read_owned_runner_diagnostic(udid, runner_bundle, owned_state)
            payload.update({'nativeDiagnosticState': 'VALID',
                            'uiStage': safe['stage'], 'uiStep': safe['step']})
        except (Stop, OSError, ValueError, TypeError, KeyError) as diagnostic_error:
            payload['nativeDiagnosticUnavailableReason'] = safe_read_failure_reason(diagnostic_error)
            # Preserve the original typed test failure even if this bounded
            # diagnostic command/file is missing, malformed or times out.
            payload['nativeDiagnosticState'] = 'UNAVAILABLE_OR_REJECTED'
    if error.phase == 'harness_test' and spec is not None:
        try:
            root = owned_runner_root(udid, runner_bundle, owned_state)
            export_partial(root,temp_root/'ari-native-xctest-partial',spec,expected_anchor=capture_anchor)
        except (Stop, ExportError, OSError, ValueError, TypeError, KeyError):
            pass # No raw data or failed privacy artifact is published.
    if error.phase == 'harness_test':
        try:
            root = owned_runner_root(udid, runner_bundle, owned_state)
            payload['credentialProgress'] = validate_credential_progress(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/credential-progress.json',2048)))
        except (Stop, OSError, ValueError, TypeError, KeyError) as credential_error:
            payload['credentialProgressUnavailableReason'] = safe_read_failure_reason(credential_error)
    if error.phase == 'harness_test':
        payload['privateTestSession'] = classify_private_test_log(private_test_log)
        try:
            root = owned_runner_root(udid, runner_bundle, owned_state)
            payload['stageProgress'] = validate_stage_progress(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/stage-progress.json',2048)))
        except (Stop,OSError,ValueError,TypeError,KeyError) as progress_error:
            payload['stageProgressState'] = 'NO_VALID_STAGE_RECEIPT'
            payload['stageProgressUnavailableReason'] = safe_read_failure_reason(progress_error)
    if error.phase == 'harness_test':
        try:
            root = owned_runner_root(udid, runner_bundle, owned_state)
            payload['reportDiagnostic'] = validate_report_diagnostic(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/report-diagnostic.json',4096)))
        except (Stop,OSError,ValueError,TypeError,KeyError) as report_error:
            payload['reportDiagnosticUnavailableReason'] = safe_read_failure_reason(report_error)
    if error.phase == 'harness_test':
        try:
            root = owned_runner_root(udid, runner_bundle, owned_state)
            payload['aiEditorProgress'] = validate_ai_editor_progress(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/ai-editor-progress.json',2048)))
        except (Stop,OSError,ValueError,TypeError,KeyError) as editor_error:
            payload['aiEditorProgressUnavailableReason'] = safe_read_failure_reason(editor_error)
    if error.phase == 'harness_test':
        try:
            root = owned_runner_root(udid, runner_bundle, owned_state)
            payload['passwordGuardDiagnostic'] = validate_password_guard_diagnostic(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/password-guard-diagnostic.json',4096)))
        except (Stop,OSError,ValueError,TypeError,KeyError) as password_error:
            payload['passwordGuardDiagnosticUnavailableReason'] = safe_read_failure_reason(password_error)
    if error.phase == 'harness_test':
        try:
            root = owned_runner_root(udid, runner_bundle, owned_state)
            payload['signedOutDiagnostic'] = validate_signed_out_diagnostic(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/signed-out-diagnostic.json',4096)))
        except (Stop,OSError,ValueError,TypeError,KeyError) as signed_out_error:
            payload['signedOutDiagnosticUnavailableReason'] = safe_read_failure_reason(signed_out_error)
    if error.phase == 'harness_test':
        try:
            root = owned_runner_root(udid, runner_bundle, owned_state)
            payload['xctIssueDiagnostic'] = validate_xct_issue_diagnostic(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/xct-issue-diagnostic.json',2048)))
        except (Stop,OSError,ValueError,TypeError,KeyError) as issue_error:
            payload['xctIssueDiagnosticUnavailableReason'] = safe_read_failure_reason(issue_error)
    if error.phase == 'harness_test':
        try:
            root = owned_runner_root(udid, runner_bundle, owned_state)
            payload['captureBoundaryDiagnostic'] = validate_capture_boundary_diagnostic(json.loads(fixed_read(root,'Documents/AriSafeDiagnostic/capture-boundary-diagnostic.json',2048)))
        except (Stop,OSError,ValueError,TypeError,KeyError) as boundary_error:
            payload['captureBoundaryDiagnosticUnavailableReason'] = safe_read_failure_reason(boundary_error)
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
    require(command(['xcodebuild', '-version'], phase='metadata_xcode_version') == spec['expectedXcodeVersionPrefix']+'\nBuild version '+spec['expectedXcodeBuildVersion'], 'Xcode_version_mismatch')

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
    # Exact SHA pin is checked on the SAME read-only file mapping parsed here.
    native = inspect_installed_macho(executable,spec['expectedMachineArchitecture'],spec['executableSha256'])
    print(json.dumps({'installedNativeMetadata':'PASS_PURE_PYTHON_MACHO',**native}),flush=True)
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
    clean_env = clean_native_environment(os.environ)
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
    report_anchor = datetime.now(timezone.utc).date().isoformat()
    test_env.update({'TEST_RUNNER_ARI_CAPTURE_ANCHOR':report_anchor,
                     'TEST_RUNNER_ARI_CANDIDATE_READY': 'true',
                     'TEST_RUNNER_ARI_PINNED_SOURCE': spec['sourceCommit'],
                     'TEST_RUNNER_ARI_ALLOW_PROVIDER_PROBE': 'true' if allow_provider else 'false'})
    try:
        private_xcode(['xcodebuild', '-quiet', 'test-without-building', '-xctestrun', str(plans[0]),
                       '-destination', destination, '-parallel-testing-enabled', 'NO',
                       '-resultBundlePath', str(private/'Private.xcresult')],
                      private/'harness-test.log', test_env, 1200, phase='harness_test')
    except HarnessCommandFailure as error:
        publish_failure_diagnostic(error, temp_root, args.owned_simulator_udid, runner_bundle, owned_state, spec, private/'harness-test.log', report_anchor)
        raise
    runner_data = Path(command(['xcrun', 'simctl', 'get_app_container', args.owned_simulator_udid,
                                runner_bundle, 'data'], phase='metadata_harness_data_container')).resolve()
    captures = runner_data / 'Documents/AriPassedCaptures'
    proof = sanitize_proof(json.loads((captures/'proof.json').read_text()),spec['sourceCommit'],report_anchor)
    require(proof.get('status') == 'PASS_NORMAL_UI_BOUNDED_CORE', 'UI_proof_not_final_pass')
    require(proof.get('sourceCommit') == spec['sourceCommit'], 'UI_proof_source_mismatch')
    require(set(proof.get('captures', [])) == ALLOWED_CAPTURES, 'capture_allowlist_mismatch')
    public = temp_root / 'ari-native-xctest-public'
    require(not public.exists(), 'public_output_must_be_fresh')
    export_staging = private/'PassedExportStaging'
    export_staging.mkdir(mode=0o700)
    exported = []
    for name in sorted(ALLOWED_CAPTURES):
        data = (captures/name).read_bytes()
        validate_native_png(data,spec['expectedPngSize'])
        (export_staging/name).write_bytes(data)
        exported.append({'file': name, 'sha256': hashlib.sha256(data).hexdigest()})
    (export_staging/'proof.json').write_text(json.dumps(proof, indent=2)+'\n')
    provenance = {'sourceCommit': spec['sourceCommit'], 'archiveSha256': spec['archiveSha256'],
                  'runtimeVersion': spec['runtimeVersion'], 'captures': exported,
                  'workflowSourceCommit': os.environ.get('GITHUB_SHA'),
                  'toolchainInventorySha256': spec.get('toolchainInventorySha256'),
                  'runnerLabel': spec.get('runnerLabel'),
                  'rawXcresultAndLogsUploaded': False, 'harnessBuildDoesNotRebuildAri': True}
    (export_staging/'provenance.json').write_text(json.dumps(provenance, indent=2)+'\n')
    os.replace(export_staging,public) # Atomic publish only after ALL three native PNG validations.
    require(proof.get('aiSuggestionPassed') is True, 'positive_AI_required_for_full_acceptance')
    print(json.dumps({'status': 'PASS_BOUNDED_NATIVE_XCTEST', 'publicOutput': str(public),
                      'sourceCommit': spec['sourceCommit'], 'captureCount': len(exported),
                      'lowConfidence': proof.get('nativeLowConfidence')}))


if __name__ == '__main__':
    try:
        main()
    except (Stop, ExportError, InstalledMachOError) as error:
        print(json.dumps({'status': 'STOP', 'reason': str(error)}))
        raise SystemExit(2)
    except Exception:
        # Do not emit exception values/tracebacks or raw test diagnostics.
        print(json.dumps({'status': 'STOP', 'reason': 'harness_internal_failure_private_diagnostics_only'}))
        raise SystemExit(1)
