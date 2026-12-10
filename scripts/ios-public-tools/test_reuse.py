"""Local safety checks; no network, simulator, native build, or real credentials."""
import importlib.util
import io
import os
from pathlib import Path
import plistlib
import tarfile
import tempfile
import unittest
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location('public_tools_run', Path(__file__).with_name('run.py'))
RUN = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(RUN)


class ArchiveSafetyTests(unittest.TestCase):
    def setUp(self):
        self.workspace = tempfile.TemporaryDirectory(prefix='ari-public-reuse-',
            dir=os.environ.get('ARI_TEST_TEMP_DIR'))
        self.base = Path(self.workspace.name)
        self.owned = self.base / 'owned'
        self.owned.mkdir()
        self.temp_patch = patch.object(RUN, 'TEMP', self.owned)
        self.temp_patch.start()

    def tearDown(self):
        self.temp_patch.stop()
        self.workspace.cleanup()

    def archive(self, members):
        path = self.base / 'fixture.tgz'
        with tarfile.open(path, 'w:gz') as archive:
            for name, link in members:
                member = tarfile.TarInfo(name)
                if link is not None:
                    member.type = tarfile.SYMTYPE
                    member.linkname = link
                    archive.addfile(member)
                else:
                    member.size = 4
                    archive.addfile(member, io.BytesIO(b'test'))
        return path

    def test_regular_app_extracts_only_inside_owned_directory(self):
        app = RUN.extract_app_archive(self.archive([('Ari.app/main.jsbundle', None)]),
            self.owned / 'reused-app')
        self.assertEqual((app / 'main.jsbundle').read_bytes(), b'test')
        self.assertTrue(app.resolve().is_relative_to(self.owned.resolve()))

    def test_rejects_parent_traversal_and_absolute_paths(self):
        for name in ['Ari.app/../../escaped', '/Ari.app/escaped']:
            with self.subTest(name=name), self.assertRaises(AssertionError):
                RUN.extract_app_archive(self.archive([(name, None)]),
                    self.owned / f'rejected-{len(list(self.owned.iterdir()))}')
        self.assertFalse((self.base / 'escaped').exists())

    def test_rejects_escaping_symlink_before_writing_outside(self):
        archive = self.archive([('Ari.app/outside', '../../escaped'),
            ('Ari.app/outside/file', None)])
        with self.assertRaises(tarfile.FilterError):
            RUN.extract_app_archive(archive, self.owned / 'reused-app')
        self.assertFalse((self.base / 'escaped').exists())

    def test_rejects_multiple_apps_and_foreign_destination(self):
        archive = self.archive([('Ari.app/one', None), ('Other.app/two', None)])
        with self.assertRaises(AssertionError):
            RUN.extract_app_archive(archive, self.owned / 'reused-app')
        with self.assertRaises(AssertionError):
            RUN.extract_app_archive(archive, self.base / 'not-owned')

    def test_rejects_existing_destination(self):
        destination = self.owned / 'reused-app'
        destination.mkdir()
        (destination / 'keep').write_text('owned evidence')
        with self.assertRaises(AssertionError):
            RUN.extract_app_archive(self.archive([('Ari.app/file', None)]), destination)
        self.assertEqual((destination / 'keep').read_text(), 'owned evidence')


class AppIdentityTests(unittest.TestCase):
    def setUp(self):
        self.workspace = tempfile.TemporaryDirectory(prefix='ari-public-identity-',
            dir=os.environ.get('ARI_TEST_TEMP_DIR'))
        self.app = Path(self.workspace.name) / 'Ari.app'
        self.app.mkdir()
        self.info = {'CFBundleIdentifier': 'com.pinegrass.ari', 'CFBundleExecutable': 'Ari',
            'DTPlatformName': 'iphonesimulator', 'CFBundleSupportedPlatforms': ['iPhoneSimulator']}
        self.write_plists()
        (self.app / 'main.jsbundle').write_bytes(b'synthetic-bundle')
        (self.app / 'Ari').write_bytes(b'synthetic-executable')
        self.manifest = {**RUN.REUSE_MANIFEST,
            'bundleSha256': RUN.sha256(self.app / 'main.jsbundle'),
            'executableSha256': RUN.sha256(self.app / 'Ari')}

    def tearDown(self):
        self.workspace.cleanup()

    def write_plists(self, updates=False):
        (self.app / 'Info.plist').write_bytes(plistlib.dumps(self.info))
        (self.app / 'Expo.plist').write_bytes(plistlib.dumps({'EXUpdatesEnabled': updates}))

    def verify(self, architecture='arm64', platform='IOSSIMULATOR'):
        with patch.object(RUN, 'command', side_effect=[architecture, f' platform {platform}\n']):
            RUN.verify_reused_app(self.app, self.manifest)

    def test_accepts_only_matching_simulator_identity(self):
        self.verify()

    def test_rejects_bundle_or_executable_hash_change(self):
        for name in ['main.jsbundle', 'Ari']:
            with self.subTest(name=name):
                original = (self.app / name).read_bytes()
                (self.app / name).write_bytes(b'changed')
                with self.assertRaises(AssertionError):
                    self.verify()
                (self.app / name).write_bytes(original)

    def test_rejects_device_platform_or_wrong_architecture(self):
        for architecture, platform in [('arm64', 'IOS'), ('x86_64', 'IOSSIMULATOR'),
            ('arm64 x86_64', 'IOSSIMULATOR')]:
            with self.subTest(architecture=architecture, platform=platform), self.assertRaises(AssertionError):
                self.verify(architecture, platform)

    def test_rejects_updates_enabled_or_device_plist(self):
        self.write_plists(updates=True)
        with self.assertRaises(AssertionError):
            self.verify()
        self.info['DTPlatformName'] = 'iphoneos'
        self.write_plists()
        with self.assertRaises(AssertionError):
            self.verify()


class ProvenanceTests(unittest.TestCase):
    def test_read_only_git_guard_covers_actual_product_inputs(self):
        # This inspects the real index; no fixture Git commits or changes.
        guarded = RUN.command(['git', 'ls-files', '--cached',
            '--', *RUN.PRODUCT_PATHS]).splitlines()
        for name in ['App.tsx', 'index.ts', 'app.config.js', 'app.json', 'eas.json',
            'package.json', 'package-lock.json', 'babel.config.js', 'google-services.json']:
            self.assertIn(name, guarded)
        for prefix in ['src/', 'assets/', 'scripts/']:
            self.assertTrue(any(name.startswith(prefix) for name in guarded), prefix)
        self.assertFalse(any(name.startswith(('docs/', '.ai/', '.github/',
            'scripts/ios-public-tools/')) for name in guarded))

    def test_product_delta_fails_before_reuse_download(self):
        with patch.object(RUN, 'command', side_effect=[RUN.REUSE_SOURCE, 'app.config.js']):
            with self.assertRaisesRegex(AssertionError, 'rebuild required'):
                RUN.require_unchanged_product()

    def test_default_child_environment_excludes_actions_tokens(self):
        with patch.dict(os.environ, {'GH_TOKEN': 'synthetic', 'GITHUB_TOKEN': 'synthetic'}):
            with patch.object(RUN.subprocess, 'run') as child:
                child.return_value.returncode = 0
                child.return_value.stdout = ''
                RUN.command(['synthetic-no-execution'])
                self.assertNotIn('GH_TOKEN', child.call_args.kwargs['env'])
                self.assertNotIn('GITHUB_TOKEN', child.call_args.kwargs['env'])


if __name__ == '__main__':
    unittest.main()
