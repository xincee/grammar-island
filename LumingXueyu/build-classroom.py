"""Build an isolated, signed classroom preview on Windows, without Gradle.

Set JAVA_HOME, BUILD_TOOLS and ANDROID_JAR. The original preview application
ID, signing files, source manifest and user data are never changed.
"""
import argparse
from hashlib import sha256
from pathlib import Path
import json
import os
import re
import runpy
import secrets
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
ANDROID = '{http://schemas.android.com/apk/res/android}'
PACKAGE = 'cn.lumingxueyu.classroom'
ORIGINAL = 'cn.lumingxueyu.preview'
LABEL = '鹿鸣学语·情境课堂'
PRIVATE = ROOT / '.private'
TOOLS = ('aapt2', 'zipalign')
TESTS = ('ReminderTime', 'ShadowPcm', 'PortfolioFile', 'GuestInput')
SOURCES = ('IslandActivity', 'DictationBridge', 'StudyReminder', 'ReminderTime',
           'ShadowBridge', 'ShadowPcm', 'PortfolioBridge', 'PortfolioFile', 'GuestInput')


def command(*args, capture=False):
    proc = subprocess.run([str(a) for a in args], cwd=ROOT, check=True,
                          stdout=subprocess.PIPE if capture else None)
    return proc.stdout.decode('utf-8', errors='replace') if capture else None


def require(path):
    if not path.is_file():
        raise FileNotFoundError(path)
    return path


def prepare_manifest(target):
    path = ROOT / 'android' / 'AndroidManifest.xml'
    ET.register_namespace('android', ANDROID[1:-1])
    doc = ET.parse(path)
    root = doc.getroot()
    original = root.get('package')
    version = json.loads((ROOT / 'package.json').read_text('utf-8'))['version']
    if (original != ORIGINAL or root.get(ANDROID + 'versionName') != version
            or not re.fullmatch(r'\d+\.\d+\.\d+-preview', version)):
        raise ValueError('Unexpected preview source or version')
    # The new ID controls app storage. The Java namespace remains the same.
    root.set('package', PACKAGE)
    app = root.find('application')
    app.set(ANDROID + 'label', LABEL)
    for tag in ('activity', 'receiver', 'service', 'provider', 'activity-alias'):
        for child in app.findall(tag):
            name = child.get(ANDROID + 'name', '')
            if name.startswith('.'):
                child.set(ANDROID + 'name', original + name)
    doc.write(target, encoding='utf-8', xml_declaration=True)
    return version


def signing_files(keytool):
    if PRIVATE.resolve() != PRIVATE or (ROOT / 'releases').resolve() != ROOT / 'releases':
        raise RuntimeError('Refusing a linked signing or release directory')
    key = PRIVATE / 'classroom.p12'
    password = PRIVATE / 'classroom.password'
    if key.resolve() != key or password.resolve() != password:
        raise RuntimeError('Refusing linked signing files')
    if key.exists() or password.exists():
        return require(key), require(password)
    if any((ROOT / 'releases').glob('*-classroom.apk')):
        raise RuntimeError('Restore the previous classroom signing key before rebuilding')
    PRIVATE.mkdir(exist_ok=True, mode=0o700)
    with password.open('x', encoding='ascii') as file:
        file.write(secrets.token_hex(24))
    command(keytool, '-genkeypair', '-storetype', 'PKCS12', '-keystore', key,
            '-storepass:file', password, '-alias', 'classroom', '-dname', 'CN=LumingClassroom',
            '-keyalg', 'RSA', '-keysize', '3072', '-validity', '3650')
    return require(key), require(password)


def client_files():
    inputs = runpy.run_path(str(ROOT / 'pack-web.py'))['inputs']
    return {name: sha256(data).digest() for name, data in inputs() if name.startswith('assets/')}


def validate(apk, expected, version, java, signer, align, aapt):
    command(java, '-jar', signer, 'verify', '--verbose', apk)
    command(align, '-c', '-P', '16', '4', apk)
    info = command(aapt, 'dump', 'badging', apk, capture=True)
    if ("package: name='" + PACKAGE + "'" not in info or "versionName='" + version + "'" not in info
            or "application-label:'" + LABEL + "'" not in info
            or "launchable-activity: name='" + ORIGINAL + ".IslandActivity'" not in info):
        raise RuntimeError('Bad APK metadata: ' + info[:1200])
    with ZipFile(apk) as archive:
        entries = archive.namelist()
        names = {k for k in entries if k.startswith('assets/')}
        if (names != expected.keys() or len(entries) != len(set(entries))
                or not {'classes.dex', 'AndroidManifest.xml'} <= set(entries)):
            raise RuntimeError('Unexpected APK contents')
        for name, digest in expected.items():
            if sha256(archive.read(name)).digest() != digest:
                raise RuntimeError('Embedded resource differs: ' + name)
            if name.endswith(('.mp4', '.m4a')) and archive.getinfo(name).compress_type != ZIP_STORED:
                raise RuntimeError('Media must remain uncompressed: ' + name)
    print('Verified', PACKAGE, version, LABEL, len(expected), 'client files', flush=True)


def build(dest):
    if os.name != 'nt':
        raise RuntimeError('This script uses Windows Android Build Tools')
    bins = Path(os.environ['JAVA_HOME']) / 'bin'
    tools = Path(os.environ['BUILD_TOOLS'])
    jar = require(Path(os.environ['ANDROID_JAR']))
    java, javac, keytool = (require(bins / (name + '.exe')) for name in ('java', 'javac', 'keytool'))
    aapt, align = (require(tools / (name + '.exe')) for name in TOOLS)
    d8, signer = (require(tools / 'lib' / (name + '.jar')) for name in ('d8', 'apksigner'))
    expected = client_files()
    with tempfile.TemporaryDirectory(prefix='luming-class-') as tmp:
        out = Path(tmp)
        manifest = out / 'AndroidManifest.xml'
        version = prepare_manifest(manifest)
        dest = dest.absolute()
        path = dest / ('LumingXueyu-' + version.removesuffix('-preview') + '-classroom.apk')
        if dest.resolve() != dest or path.resolve() != path or dest.is_relative_to(ROOT / 'assets'):
            raise RuntimeError('Unexpected output path')
        if path.exists():
            validate(path, expected, version, java, signer, align, aapt)
            print('Existing verified build:', path)
            return
        classes, tests = out / 'classes', out / 'tests'
        classes.mkdir()
        tests.mkdir()
        options = ('--release', '8', '-encoding', 'UTF-8')
        sources = ['android/' + name + suffix + '.java' for name in TESTS for suffix in ('', 'Test')]
        command(javac, *options, '-d', tests, *sources)
        for name in TESTS:
            command(java, '-cp', tests, ORIGINAL + '.' + name + 'Test')
        resources = out / 'res.zip'
        command(aapt, 'compile', '--dir', 'android/res', '-o', resources)
        base = out / 'base.apk'
        command(aapt, 'link', '-I', jar, '--manifest', manifest, '-A', 'assets',
                '-0', 'mp4', '-0', 'm4a', '-o', base, resources)
        command(javac, *options, '-classpath', jar, '-d', classes,
                *['android/' + n + '.java' for n in SOURCES])
        command(java, '-cp', d8, 'com.android.tools.r8.D8', '--min-api', '26', '--lib', jar,
                '--output', out, *sorted(classes.rglob('*.class')))
        with ZipFile(base, 'a') as archive:
            archive.write(out / 'classes.dex', 'classes.dex', compress_type=ZIP_DEFLATED)
        aligned = out / 'aligned.apk'
        command(align, '-P', '16', '4', base, aligned)
        key, password = signing_files(keytool)
        signed = out / 'classroom.apk'
        command(java, '-jar', signer, 'sign', '--ks', key, '--ks-pass', 'file:' + str(password),
                '--out', signed, aligned)
        validate(signed, expected, version, java, signer, align, aapt)
        dest.mkdir(parents=True, exist_ok=True)
        with signed.open('rb') as src, path.open('xb') as target:
            shutil.copyfileobj(src, target)
        if path.stat().st_size != signed.stat().st_size:
            raise RuntimeError('Incomplete copy')
        print('Created', path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dest', type=Path, default=ROOT / 'releases')
    build(parser.parse_args().dest)
