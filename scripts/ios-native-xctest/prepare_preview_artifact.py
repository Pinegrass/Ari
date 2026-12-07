"""Verify/copy one frozen existing simulator app; never build, sign or execute it."""
import base64
import gzip
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import platform
import plistlib
import re
import shutil
import struct
import tarfile
import tempfile
import time
from urllib.request import Request, urlopen

BRANCH = 'codex/ari-ios-codemagic-acceptance'
PROJECT = '6a508855952b7fd937e1b647'
SOURCE = 'e48d5d8c8c65a1d7fed1f3719b01f949753f62ac'
FIX = 'da2dd090fa1b1df2f93f1f2f0b3e251ea3c0ef12'
BUILD = '5060eeba-985c-4cf8-ba86-71818b1d89c0'
URL = 'https://expo.dev/artifacts/eas/7r4QS5DYwGuKOPJFbdYH1Y4TMRGkpKh_5Kr2UeCBTQ0.tar.gz'
ARCHIVE_BYTES = 46934592
ARCHIVE_SHA = '593b66a0f9f682f7b2ab43fca6b72e7839de500f0ca9bdffa8d445c542e30078'
STATIC_RECEIPT = '460b4b3d69f8a7e7541ecc5c37fee67b4e655f8b363b1ab4ff13c0de02d654fd'
APP = 'AriAcceptance.app'
NATIVE_SHA = '91287336cb0d594a7af30db7b6b26ec3b0c140ba87219e0a5cb4dd9ee36c683a'
JS_SHA = 'cc21bd0af09221b588e99351a3af887b2e888863a89e906a208c5083c79f569c'
INFO_SHA = 'c01d30eb07999bb2262c8bf811362d05264fe38ab4d6c59ed0f868cd5e59d1da'
EXPO_SHA = 'b373761ff15e7e7f4410690eaa6cc81cb2ae1278bf73092dcbf268215d358d19'
FINGERPRINT_SHA = '1ba9a74c9d8f2163a132a8561aa377a6c6b7030762af5fdfd51ccba990340f23'
RUNTIME = '5797e9cd168e88eea540d454ef8626ba4e3eab0e'
STAGE_API = 'https://ari-release-api-ari-release-staging-2026-11-28.up.railway.app/api'
STAGE_AUTH = 'https://fzrlbodokgisxcyblmhm.supabase.co'
MAX_EXPANDED = 512 * 1024 * 1024
SLICES = (
    ('x86_64', 16384, 47096752, '4fb3dd86ad40b57f63fbf07455dab60ac632b31e9fe2f3c8fc925a636f723933'),
    ('arm64', 47120384, 46003856, 'd7c7a1392501a3df40b00cce74a7d1609ca0826e7ae0dd3826fa4ae7424e4178'),
)
# Literal offsets, function hashes and LoadConstString operands are inherited
# from the exact full-HBC98 independent inspection, not inferred from prefixes.
BINDINGS = (
    (3166557, 290, 'e11097478b5bd90ec2ce2a332abeca3ba87f0c619bf07ea26cf2d04fe24eee50', 3166791, '9005dd10', 907786, 73, STAGE_API),
    (4203593, 175, 'd7582ab295fd80b9428f25ba97efd57f98e683c2351597e8795bfed7fde5d5da', 4203605, '900aef0f', 901731, 40, STAGE_AUTH),
    (4205468, 422, 'cc2880fc82488c1b609061ab6677239b8d62c7a64dce246fde07c02a4863085a', 4205675, '9008ef0f', 901731, 40, STAGE_AUTH),
    (4205911, 92, '5d1dcaf657f4015804ed906b94e0d957f788b1269fa2dfd742933b98d79783a0', 4205990, '9001ef0f', 901731, 40, STAGE_AUTH),
    (4206003, 49, '112d43ddc05fbf63d4f390a5b2b83c6d8fff29ff3ade6ecf539f453c8a1e25c1', 4206013, '9004ef0f', 901731, 40, STAGE_AUTH),
)


class Stop(Exception):
    pass


def require(value, code):
    if not value:
        raise Stop(code)


def require_sha(data, expected, code):
    require(hashlib.sha256(data).hexdigest() == expected, code)


def sha_file(path):
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def safe_members(members):
    require(0 < len(members) <= 20000, 'archive_member_count_invalid')
    names, total = set(), 0
    for member in members:
        name = member.name
        require(type(name) is str and '\\' not in name and '\x00' not in name,
                'unsafe_archive_member')
        path = PurePosixPath(name)
        require(not path.is_absolute() and '..' not in path.parts and path.parts
                and path.parts[0] == APP and (member.isfile() or member.isdir()),
                'unsafe_archive_member')
        canonical = str(path)
        require(canonical not in names, 'duplicate_archive_member')
        require(type(member.size) is int and 0 <= member.size <= MAX_EXPANDED,
                'archive_member_size_invalid')
        names.add(canonical)
        total += member.size
    require(total <= MAX_EXPANDED, 'archive_expanded_size_invalid')
    return members


def read_pinned(app, relative, digest):
    path = app / relative
    require(not path.is_symlink() and path.is_file()
            and path.resolve().is_relative_to(app.resolve()), 'pinned_app_file_invalid')
    data = path.read_bytes()
    require_sha(data, digest, 'pinned_app_file_hash_mismatch')
    return data


def verify_app(app):
    info = plistlib.loads(read_pinned(app, 'Info.plist', INFO_SHA))
    require(info.get('CFBundleIdentifier') == 'com.pinegrass.ari'
            and info.get('CFBundleSupportedPlatforms') == ['iPhoneSimulator']
            and info.get('CFBundleShortVersionString') == '1.3.0'
            and str(info.get('CFBundleVersion')) == '1', 'app_identity_mismatch')
    executable_name = info.get('CFBundleExecutable')
    require(type(executable_name) is str and Path(executable_name).name == executable_name,
            'app_executable_name_invalid')
    native = read_pinned(app, executable_name, NATIVE_SHA)
    for cpu, offset, size, digest in SLICES:
        require(offset + size <= len(native), 'native_slice_bounds_invalid')
        require_sha(native[offset:offset + size], digest, 'native_slice_hash_mismatch')
    # Whole executable + both slice hashes preserve the independent platform-7
    # simulator proof. This script does not claim a fresh MachO disassembly.
    expo = plistlib.loads(read_pinned(app, 'Expo.plist', EXPO_SHA))
    require(expo.get('EXUpdatesEnabled') is False
            and expo.get('EXUpdatesRuntimeVersion') == 'file:fingerprint', 'OTA_configuration_mismatch')
    fingerprint = read_pinned(app, 'EXUpdates.bundle/fingerprint', FINGERPRINT_SHA)
    require(fingerprint.decode().strip() == RUNTIME, 'runtime_fingerprint_mismatch')
    bundle = read_pinned(app, 'main.jsbundle', JS_SHA)
    require(len(bundle) >= 36 and struct.unpack_from('<I', bundle, 8)[0] == 98
            and struct.unpack_from('<I', bundle, 32)[0] == len(bundle), 'HBC98_header_mismatch')
    for offset, size, digest, load, raw_hex, string_offset, string_size, value in BINDINGS:
        require_sha(bundle[offset:offset + size], digest, 'stage_binding_function_hash_mismatch')
        raw = bytes.fromhex(raw_hex)
        require(bundle[load:load + len(raw)] == raw
                and bundle[string_offset:string_offset + string_size] == value.encode(),
                'stage_constant_binding_mismatch')
    claims = set()
    for token in re.findall(rb'eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+', bundle):
        part = token.split(b'.')[1]
        try:
            value = json.loads(base64.urlsafe_b64decode(part + b'=' * (-len(part) % 4)))
        except (ValueError, TypeError):
            continue
        if type(value) is dict and value.get('ref'):
            claims.add((value.get('ref'), value.get('role')))
    require(claims == {('fzrlbodokgisxcyblmhm', 'anon')}, 'unexpected_auth_project_or_role')
    require(all(host not in bundle for host in (
        b'https://web-production-7c65f.up.railway.app',
        b'http://web-production-7c65f.up.railway.app',
        b'https://cazigdaoqeoqnqwajibf.supabase.co',
        b'http://cazigdaoqeoqnqwajibf.supabase.co')), 'production_URL_present')


def download_exact(path):
    started = time.monotonic()
    request = Request(URL, headers={'User-Agent': 'eas-cli/23.2.0',
                                  'Accept-Encoding': 'identity',
                                  'Range': f'bytes=0-{ARCHIVE_BYTES - 1}'})
    total = 0
    with urlopen(request, timeout=30) as response, path.open('xb') as output:
        require(response.status in (200, 206), 'artifact_HTTP_status_invalid')
        require(response.headers.get('Content-Encoding', 'identity') in ('identity', ''),
                'artifact_encoding_invalid')
        if response.status == 206:
            require(response.headers.get('Content-Range') == f'bytes 0-{ARCHIVE_BYTES - 1}/{ARCHIVE_BYTES}',
                    'artifact_range_invalid')
        for block in iter(lambda: response.read(1024 * 1024), b''):
            total += len(block)
            require(total <= ARCHIVE_BYTES and time.monotonic() - started <= 180,
                    'artifact_download_bound_exceeded')
            output.write(block)
    require(total == ARCHIVE_BYTES and sha_file(path) == ARCHIVE_SHA,
            'artifact_bytes_or_full_hash_mismatch')
    expanded = 0
    with gzip.open(path, 'rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            expanded += len(block)
            require(expanded <= MAX_EXPANDED, 'gzip_expanded_bound_exceeded')
    # Reading through EOF checks full gzip CRC before any extraction/export.


def main():
    require(platform.system() == 'Darwin' and platform.machine() == 'arm64', 'arm64_macOS_host_required')
    require(os.environ.get('CM_PROJECT_ID') == PROJECT and os.environ.get('CM_BRANCH') == BRANCH
            and os.environ.get('CM_REPO_SLUG', '').lower() == 'pinegrass/ari', 'owned_Codemagic_context_mismatch')
    run_id, commit = os.environ.get('CM_BUILD_ID', ''), os.environ.get('CM_COMMIT', '')
    require(re.fullmatch(r'[0-9a-f]{24}|[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}', run_id)
            and re.fullmatch(r'[0-9a-f]{40}', commit), 'owned_job_identity_missing')
    checkout_value = os.environ.get('CM_BUILD_DIR', '')
    require(checkout_value and Path(checkout_value).is_absolute(), 'owned_checkout_missing')
    checkout = Path(checkout_value).resolve(strict=True)
    require(checkout.is_dir() and Path(__file__).resolve().is_relative_to(checkout), 'owned_checkout_mismatch')
    output = checkout / 'build/ios-preview-artifact'
    require(not output.exists() and not output.is_symlink(), 'output_must_be_fresh')
    # A fresh local scratch directory is not exported. No prior cache is deleted.
    scratch = Path(tempfile.mkdtemp(prefix='ari-preview-artifact-'))
    archive = scratch / 'exact.tar.gz'
    print(json.dumps({'phase': 'retrieve_exact_archive', 'status': 'STARTED', 'appExecuted': False}), flush=True)
    download_exact(archive)
    extracted = scratch / 'extracted'
    extracted.mkdir(mode=0o700)
    with tarfile.open(archive, 'r:gz') as tar:
        members = safe_members(tar.getmembers())
        tar.extractall(extracted, members=members, filter='data')
    app = extracted / APP
    require(app.is_dir() and not app.is_symlink(), 'single_expected_app_required')
    verify_app(app)
    manifest = []
    for path in sorted(app.rglob('*'), key=lambda item: item.relative_to(app).as_posix()):
        require(not path.is_symlink() and (path.is_file() or path.is_dir()), 'export_app_entry_invalid')
        if path.is_file():
            manifest.append({'path': path.relative_to(app).as_posix(), 'bytes': path.stat().st_size,
                             'mode': path.stat().st_mode & 0o777, 'sha256': sha_file(path)})
    require(manifest, 'export_app_files_missing')
    tree_hash = hashlib.sha256(json.dumps(manifest, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
    # Export starts only after all static checks pass. A filesystem move preserves
    # the extracted app bytes/modes; no resigning, plist edit or recompile occurs.
    publish = scratch / 'verified-export'
    publish.mkdir(mode=0o700)
    shutil.move(str(app), str(publish / APP))
    verify_app(publish / APP)
    receipt = {
        'schema': 1, 'status': 'PASS_EXACT_EXISTING_SIMULATOR_ARTIFACT_ONLY',
        'codemagicRunId': run_id, 'workflowSourceCommit': commit,
        'applicationSourceCommit': SOURCE, 'runtimeFixCommit': FIX, 'easBuildId': BUILD,
        'archiveBytes': ARCHIVE_BYTES, 'archiveSha256': ARCHIVE_SHA,
        'independentStaticReceiptSha256': STATIC_RECEIPT,
        'nativeSha256': NATIVE_SHA, 'nativeSliceArchitectures': ['x86_64', 'arm64'],
        'nativePlatformProof': 'EXACT_HASH_BOUND_TO_PRIOR_INDEPENDENT_SIMULATOR_PLATFORM_7_INSPECTION',
        'embeddedHbcSha256': JS_SHA, 'hermesBytecodeVersion': 98,
        'infoPlistSha256': INFO_SHA, 'expoPlistSha256': EXPO_SHA,
        'fingerprintFileSha256': FINGERPRINT_SHA, 'runtimeVersion': RUNTIME,
        'stageApiAuthBoundBytesMatch': True, 'embeddedSupabaseClaims': 'fzrl_ANON_ONLY',
        'productionApiAuthUrlsAbsent': True, 'otaEnabled': False,
        'sentryNoopAndFreeModeProof': 'EXACT_FULL_HBC_HASH_TO_INDEPENDENT_STATIC_RECEIPT',
        'appDirectory': APP, 'bundleIdentifier': 'com.pinegrass.ari', 'version': '1.3.0', 'build': '1',
        'treeManifestEncoding': 'sorted_path_records_json_sort_keys_compact_UTF8',
        'treeManifestSha256': tree_hash, 'fileCount': len(manifest),
        'totalFileBytes': sum(item['bytes'] for item in manifest),
        'applicationRebuiltOrSigned': False, 'applicationExecuted': False,
        'simulatorCreated': False, 'fixtureInputs': 0, 'providerRequests': 0,
        'appPreviewActivated': False, 'functionalAcceptance': 'NOT_EXERCISED',
        'storeScreenshots': 'NOT_CAPTURED',
    }
    (publish / 'verified-artifact-safe.json').write_text(json.dumps(receipt, indent=2) + '\n', encoding='utf-8')
    output.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(publish), str(output))
    print(json.dumps({'status': receipt['status'], 'applicationExecuted': False,
                      'fixtureInputs': 0, 'appPreviewActivated': False}), flush=True)


if __name__ == '__main__':
    try:
        main()
    except Stop as error:
        print(json.dumps({'status': 'STOP', 'reason': str(error)}), flush=True)
        raise SystemExit(2)
    except Exception:
        # Never export URL-bearing network exceptions, token values or paths.
        print(json.dumps({'status': 'STOP', 'reason': 'preview_artifact_private_internal_failure'}), flush=True)
        raise SystemExit(2)
