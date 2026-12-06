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

HERE = Path(__file__).resolve().parent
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


def command(argv, *, env=None, timeout=30):
    # Never return diagnostic bodies to public output: XCUI diagnostics may
    # contain typed text, UI trees or automatic failure images.
    try:
        p = subprocess.run(argv, capture_output=True, timeout=timeout, env=env)
    except subprocess.TimeoutExpired:
        raise Stop('metadata_command_timeout') from None
    require(p.returncode == 0, 'metadata_command_failed')
    return p.stdout.decode('utf-8', 'replace').strip()


def private_xcode(argv, logfile, env, timeout):
    with logfile.open('wb') as log:
        os.chmod(logfile, 0o600)
        p = subprocess.Popen(argv, stdout=log, stderr=subprocess.STDOUT,
                             env=env, start_new_session=True)
        try:
            result = p.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            os.killpg(p.pid, signal.SIGTERM)
            try:
                p.wait(timeout=10)
            except subprocess.TimeoutExpired:
                os.killpg(p.pid, signal.SIGKILL)
                p.wait(timeout=5)
            raise Stop('xcode_stage_timeout') from None
    require(result == 0, 'xcode_stage_failed_private_diagnostics_retained_locally')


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
    require(os.environ.get('DEVELOPER_DIR') == spec['xcodeDeveloperDir'], 'Xcode_path_mismatch')
    require(command(['xcodebuild', '-version']).startswith(spec['expectedXcodeVersionPrefix']), 'Xcode_version_mismatch')

    # App-code container only. No account storage, defaults or keychain access.
    app = Path(command(['xcrun', 'simctl', 'get_app_container', args.owned_simulator_udid,
                        spec['bundleIdentifier'], 'app'])).resolve()
    info_path = inside(app, 'Info.plist')
    require(sha(info_path) == spec['infoPlistSha256'], 'installed_info_plist_mismatch')
    info = plistlib.loads(info_path.read_bytes())
    require(info.get('CFBundleIdentifier') == spec['bundleIdentifier'], 'installed_identity_mismatch')
    require(str(info.get('CFBundleShortVersionString')) == spec['version'], 'installed_version_mismatch')
    require(str(info.get('CFBundleVersion')) == spec['build'], 'installed_build_mismatch')
    executable = inside(app, info['CFBundleExecutable'])
    require(sha(executable) == spec['executableSha256'], 'installed_executable_mismatch')
    require(spec['expectedMachineArchitecture'] in command(['xcrun', 'lipo', '-archs', str(executable)]).split(), 'simulator_arch_missing')
    require(re.search(r'platform\s+IOSSIMULATOR', command(['xcrun', 'vtool', '-show-build', str(executable)])),
            'simulator_platform_not_verified')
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
    clean_env = {k: v for k, v in os.environ.items()
                 if k not in secret_names and not k.startswith('TEST_RUNNER_')}
    destination = 'platform=iOS Simulator,id=' + args.owned_simulator_udid
    private_xcode(['xcodebuild', '-quiet', 'build-for-testing', '-project', str(project),
                   '-scheme', 'AriNativeHarness', '-sdk', 'iphonesimulator',
                   '-destination', destination, '-derivedDataPath', str(derived),
                   'CODE_SIGNING_ALLOWED=NO'], private/'harness-build.log', clean_env, 300)
    plans = list((derived/'Build/Products').glob('*.xctestrun'))
    require(len(plans) == 1, 'unique_xctestrun_missing')
    # Apple documents TEST_RUNNER_ stripping for the test-runner process.
    test_env = dict(clean_env)
    for key in secret_names:
        test_env['TEST_RUNNER_' + key] = os.environ[key]
    test_env.update({'TEST_RUNNER_ARI_CANDIDATE_READY': 'true',
                     'TEST_RUNNER_ARI_PINNED_SOURCE': spec['sourceCommit'],
                     'TEST_RUNNER_ARI_ALLOW_PROVIDER_PROBE': 'true' if allow_provider else 'false'})
    private_xcode(['xcodebuild', '-quiet', 'test-without-building', '-xctestrun', str(plans[0]),
                   '-destination', destination, '-parallel-testing-enabled', 'NO',
                   '-resultBundlePath', str(private/'Private.xcresult')],
                  private/'harness-test.log', test_env, 600)
    # Infer the generated runner bundle ID from the official build output.
    runners = list((derived/'Build/Products').glob('*-iphonesimulator/AriNativeUITests-Runner.app'))
    require(len(runners) == 1, 'UITest_runner_product_missing')
    runner_info = plistlib.loads((runners[0]/'Info.plist').read_bytes())
    runner_bundle = runner_info['CFBundleIdentifier']
    require(runner_bundle.startswith('com.pinegrass.ari.qa.uitests'), 'unexpected_runner_identity')
    runner_data = Path(command(['xcrun', 'simctl', 'get_app_container', args.owned_simulator_udid,
                                runner_bundle, 'data'])).resolve()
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
