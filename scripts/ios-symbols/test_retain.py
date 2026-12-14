import plistlib
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch
from zipfile import ZipFile

from retain import retain


def fake_dwarfdump(command, **kwargs):
    # Each byte represents a separate architecture in the fixture.
    ids = Path(command[-1]).read_bytes()
    lines = [f"UUID: {i:08x}-0000-0000-0000-000000000000 (arm64) image" for i in ids]
    return SimpleNamespace(returncode=0, stdout="\n".join(lines))


@patch("retain.subprocess.run", fake_dwarfdump)
class SymbolsTest(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.build = Path(tmp.name)
        self.output = self.build / "symbols/Ari.dSYMs.zip"
        (self.build / "ipa").mkdir()
        with ZipFile(self.build / "ipa/Ari.ipa", "w") as ipa:
            for suffix, name, ids in [("", "Ari", b"ab"), ("/Frameworks/Test.framework", "Test", b"c")]:
                bundle = "Payload/Ari.app" + suffix
                info = {"CFBundleExecutable": name, "CFBundleIdentifier": "com.pinegrass.ari"}
                ipa.writestr(bundle + "/Info.plist", plistlib.dumps(info, fmt=plistlib.FMT_BINARY))
                ipa.writestr(bundle + "/" + name, ids)

    def symbols(self, archive, bundle, ids, app_ids=b"ab"):
        base = self.build / "xcarchive" / (archive + ".xcarchive") / "dSYMs"
        if bundle == "Ari.app":
            app = base.parent / "Products/Applications/Ari.app"
            app.mkdir(parents=True)
            (app / "Ari").write_bytes(app_ids)
        contents = base / (bundle + ".dSYM") / "Contents"
        dwarf = contents / "Resources/DWARF"
        dwarf.mkdir(parents=True)
        (contents / "Info.plist").write_bytes(plistlib.dumps({}))
        (dwarf / bundle.split(".")[0]).write_bytes(ids)
        (contents / "unrelated.txt").write_bytes(b"unrelated")

    def test_exact_archive_only(self):
        self.symbols("old", "Ari.app", b"a")
        self.symbols("new", "Ari.app", b"ab")
        self.symbols("new", "Test.framework", b"c")
        retain(self.build)
        with ZipFile(self.output) as result:
            self.assertEqual(len(result.namelist()), 4)
            self.assertEqual(result.read("Ari.app.dSYM/Contents/Resources/DWARF/Ari"), b"ab")
            self.assertEqual(result.read("Test.framework.dSYM/Contents/Resources/DWARF/Test"), b"c")

    def test_omit_mismatched_framework(self):
        self.symbols("new", "Ari.app", b"ab")
        self.symbols("new", "Test.framework", b"d")
        retain(self.build)
        with ZipFile(self.output) as result:
            self.assertEqual(len(result.namelist()), 2)

    def assert_rejected(self):
        with self.assertRaisesRegex(ValueError, "main dSYM"):
            retain(self.build)
        self.assertFalse(self.output.exists())

    def test_missing_or_partial_main_fails(self):
        self.assert_rejected()
        self.symbols("partial", "Ari.app", b"a")
        self.assert_rejected()

    def test_wrong_archive_app_fails_even_with_matching_symbols(self):
        self.symbols("wrong", "Ari.app", b"ab", app_ids=b"z")
        self.assert_rejected()

    def test_ambiguous_archive_fails(self):
        self.symbols("first", "Ari.app", b"ab")
        self.symbols("second", "Ari.app", b"ab")
        self.assert_rejected()
