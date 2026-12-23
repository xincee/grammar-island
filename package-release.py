"""Package the private Android test release with its sources and offline guide."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
import hashlib
import json
import os
import tempfile

semver = json.loads(Path("package.json").read_text())["version"]
number = semver.rsplit(".", 1)[0]
version = Path("v" + number)
target = version / f"GrammarIsland-{number}-tested.zip"
guide = Path("先从这里开始.html")
files = [Path(x) for x in (
    "AndroidManifest.xml legacy-v04.sql schema.sql seed.json package.json package-lock.json "
    "Dockerfile compose.yaml verify-container.sh .dockerignore .gitignore .gitattributes README.md TESTS.md "
    "build.sh verify.py render-neural.py 角色动作预览.html 启动语法岛.command package-release.py"
).split()]
files.append(guide)
files.extend(version / filename for filename in
             ["GrammarIsland.apk", "使用说明.txt", "container.log", "build.log", "test.log", "clean.log"])
for pattern in ["*.java", "*.mjs", "*.cjs", "assets/*", "res/**/*", "docs/screens/*.png"]:
    files.extend(p for p in sorted(Path(".").glob(pattern)) if p.is_file() and not p.name.startswith("."))


def contents(path):
    if path != guide:
        return path.read_bytes()
    # Git checkouts point to Releases. The downloadable kit also works without a network.
    remote = "https://github.com/xincee/grammar-island/releases"
    page = guide.read_text(encoding="utf-8")
    page = page.replace(f"{remote}/download/v{semver}/GrammarIsland.apk", f"{version}/GrammarIsland.apk")
    page = page.replace(f"{remote}/tag/v{semver}", f"{version}/clean.log")
    page = page.replace("完整包与复测日志", "解压复测日志")
    return page.encode("utf-8")


with tempfile.TemporaryDirectory(dir=version) as work:
    staged = Path(work) / target.name
    with ZipFile(staged, "w", ZIP_DEFLATED) as archive:
        for path in files:
            if any(p.is_symlink() for p in [path, *path.parents]) or path.suffix.lower() in {
                ".db", ".jks", ".key", ".pem", ".env", ".keystore", ".p12", ".pfx"
            }:
                raise ValueError(path)
            if path == guide:
                archive.writestr(ZipInfo.from_file(path), contents(path), compress_type=ZIP_DEFLATED)
            else:
                archive.write(path)
    with ZipFile(staged) as archive, ZipFile(version / "GrammarIsland.apk") as apk:
        assert archive.testzip() is None
        assert archive.getinfo("启动语法岛.command").external_attr >> 16 & 0o100
        assert len(set(archive.namelist())) == len(files)
        for path in files:
            data = archive.read(str(path))
            assert data == contents(path), path
            if path.parts[0] == "assets":
                assert apk.read(str(path)) == data, path
    os.replace(staged, target)
(version / "SHA256SUMS").write_text("".join(
    hashlib.sha256(p.read_bytes()).hexdigest() + "  " + p.name + "\n"
    for p in (target, version / "GrammarIsland.apk")
))
print("PASS archive contents, UTF-8 names, executable bit and APK assets", len(files))
