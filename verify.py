"""Compare current release assets and signing certificate to every available predecessor."""
from pathlib import Path
from zipfile import ZipFile
import json
import os
import subprocess

release = int(json.loads(Path("package.json").read_text())["version"].split(".")[1])
apk = Path(f"v0.{release}/GrammarIsland.apk")
with ZipFile(apk) as z:
    assert z.testzip() is None and "classes.dex" in z.namelist()
    for f in Path("assets").iterdir():
        if f.is_file() and not f.name.startswith("."):
            assert z.read(str(f)) == f.read_bytes(), f
    print("PASS all app assets in signed package", flush=True)

def signature(package):
    java = Path(os.getenv("JAVA_HOME", "tools/amazon-corretto-17.jdk/Contents/Home")) / "bin/java"
    signer = Path(os.getenv("BUILD_TOOLS", "tools/android-15")) / "lib/apksigner.jar"
    lines = subprocess.check_output([str(java), "-jar", str(signer), "verify", "--print-certs", str(package)], text=True)
    digests = [line for line in lines.splitlines() if "certificate SHA-256 digest:" in line]
    assert len(digests) == 1, package
    return digests[0]

reference = None
older = [Path("../android/v0.2/GrammarIsland.apk")] + [Path(f"v0.{i}/GrammarIsland.apk") for i in range(3,release)]
for old in older:
    if not old.exists():
        print("SKIP unavailable signer comparison",old)
        continue
    if reference is None:
        reference = signature(apk)
    assert signature(old) == reference, old
    print("PASS",old,"and",apk.parent,"signer match", flush=True)
