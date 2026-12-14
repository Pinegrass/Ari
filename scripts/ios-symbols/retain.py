"""Keep matching DWARF bundles from the signed iOS build as a CI artifact."""

import plistlib
import re
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, BadZipFile, ZipFile


def uuids(binary):
    result = subprocess.run(
        ["xcrun", "dwarfdump", "--uuid", str(binary)], capture_output=True, text=True
    )
    if result.returncode:
        return set()
    return set(re.findall(r"^UUID: ([0-9A-Fa-f-]{36}) ", result.stdout.upper(), re.M))


def ipa_images(ipa):
    # Read only the app, extensions and frameworks. Never unpack the whole IPA.
    with ZipFile(ipa) as archive, TemporaryDirectory() as tmp:
        names = archive.namelist()
        apps = [n for n in names if re.fullmatch(r"Payload/[^/]+\.app/Info\.plist", n)]
        if len(apps) != 1:
            raise ValueError("Expected one top-level app in the exported IPA.")
        app = apps[0].rsplit("/", 1)[0]
        images = {}
        for name in names:
            if name != apps[0] and not (
                name.startswith(app + "/") and name.endswith((".framework/Info.plist", ".appex/Info.plist"))
            ):
                continue
            bundle = name.rsplit("/", 1)[0]
            info = plistlib.loads(archive.read(name))
            if bundle == app and info.get("CFBundleIdentifier") != "com.pinegrass.ari":
                raise ValueError("Expected the signed production Ari IPA.")
            executable = info.get("CFBundleExecutable")
            if not executable or "/" in executable or f"{bundle}/{executable}" not in names:
                continue
            binary = Path(tmp) / "image"
            with archive.open(f"{bundle}/{executable}") as src, binary.open("wb") as dest:
                shutil.copyfileobj(src, dest)
            images[Path(bundle).name + ".dSYM"] = (executable, uuids(binary))
        main = Path(app).name + ".dSYM"
        if main not in images or not images[main][1]:
            raise ValueError("Cannot read the IPA app UUID. Check the exported executable and Xcode tools.")
        return main, images


def retain(build):
    ipas = list((build / "ipa").glob("*.ipa"))
    if len(ipas) != 1:
        raise ValueError("Expected exactly one signed IPA in build/ios/ipa.")
    main, images = ipa_images(ipas[0])

    def matching_files(folder, name):
        executable, expected = images[name]
        contents = folder / name / "Contents"
        dwarf = contents / "Resources" / "DWARF" / executable
        info = contents / "Info.plist"
        if expected and dwarf.is_file() and info.is_file() and expected <= uuids(dwarf):
            return info, dwarf
        return ()

    matches = []
    executable, expected = images[main]
    for archive in build.rglob("*.xcarchive"):
        app = archive / "Products/Applications" / main.removesuffix(".dSYM") / executable
        if app.is_file() and expected <= uuids(app):
            files = matching_files(archive / "dSYMs", main)
            if files:
                matches.append((archive / "dSYMs", files))
    if len(matches) != 1:
        raise ValueError(
            "Expected exactly one archive with a main dSYM matching every IPA UUID. "
            "Check build/ios/**/*.xcarchive/dSYMs and Release DEBUG_INFORMATION_FORMAT=dwarf-with-dsym."
        )

    # Allowlist symbol files only. No archive metadata, signing files or logs.
    folder, main_files = matches[0]
    output = build / "symbols" / "Ari.dSYMs.zip"
    output.parent.mkdir(exist_ok=True)
    retained = 0
    with TemporaryDirectory(dir=output.parent) as tmp:
        pending = Path(tmp) / output.name
        with ZipFile(pending, "w", ZIP_DEFLATED) as symbols:
            for name in images:
                files = main_files if name == main else matching_files(folder, name)
                if files:
                    for file in files:
                        symbols.write(file, file.relative_to(folder))
                    retained += 1
        pending.replace(output)
    print(f"Retained {retained}/{len(images)} matching native dSYMs including the main app.")


if __name__ == "__main__":
    try:
        retain(Path("build/ios"))
    except (ValueError, BadZipFile, plistlib.InvalidFileException) as exc:
        raise SystemExit(f"Native symbol verification failed. {exc}") from None
    except OSError:
        raise SystemExit("Check Xcode command line tools, archive permissions and free space.") from None
