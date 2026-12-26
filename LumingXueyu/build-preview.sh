#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
tools="${LOCAL_ANDROID_TOOLS:-$PWD/../grammar-island/commercial/tools}"
export JAVA_HOME="${JAVA_HOME:-$tools/amazon-corretto-17.jdk/Contents/Home}"
export PATH="$JAVA_HOME/bin:$PATH"
bt="${BUILD_TOOLS:-$tools/android-15}"
jar="${ANDROID_JAR:-$tools/sdk/android-35/android.jar}"
version="$(node -pe 'require("./package.json").version')"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+-preview$ ]]
grep -Fq "versionName=\"$version\"" android/AndroidManifest.xml
out="$(mktemp -d)"
trap 'rm -rf -- "$out"' EXIT
dest="${RELEASE_OUT:-$PWD/releases}"
mkdir -p "$out/classes" "$out/tests" "$dest" .private
manifest=android/AndroidManifest.xml
sources=(android/{IslandActivity,DictationBridge,StudyReminder,ReminderTime,ShadowBridge,ShadowPcm,PortfolioBridge,PortfolioFile,GuestInput}.java)
assetdirs=(-A assets)
name="LumingXueyu-$version"
keyPrefix=".private/preview"
passfile=".private/password"
case "${1:-preview}" in
  check)
    # Isolate the device checks from both the learner app ID and its signing key.
    sources+=(android-qa/ProbeActivity.java)
    manifest=android-qa/AndroidManifest.xml
    mkdir "$out/probe"
    cp android-qa/probe.js "$out/probe/"
    assetdirs+=(-A "$out/probe")
    name="LumingXueyu-${version%-preview}-device-check"
    keyPrefix=".private/device-check"
    passfile=".private/device-check.password"
    ;;
  preview)
    javac --release 8 -d "$out/tests" android/{ReminderTime,ShadowPcm,PortfolioFile,GuestInput}{,Test}.java
    for test in ReminderTime ShadowPcm PortfolioFile GuestInput; do java -cp "$out/tests" cn.lumingxueyu.preview.${test}Test; done
    ;;
  *) echo 'Use preview or check' >&2; exit 2;;
esac
"$bt/aapt2" compile --dir android/res -o "$out/res.zip"
"$bt/aapt2" link -I "$jar" --manifest "$manifest" "${assetdirs[@]}" -0 mp4 -0 m4a -o "$out/base.apk" "$out/res.zip"
javac --release 8 -encoding UTF-8 -classpath "$jar" -d "$out/classes" "${sources[@]}"
java -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$jar" --output "$out" "$out"/classes/cn/lumingxueyu/preview/*.class
(cd "$out"; zip -q base.apk classes.dex)
"$bt/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
if [[ ! -e "$keyPrefix.p12" ]]; then
  if [[ -e "$passfile" ]] || { [[ "$keyPrefix" == .private/preview ]] && compgen -G 'releases/*-preview.apk' >/dev/null; }; then
    echo '原签名文件不完整。请先恢复本机预览签名，已停止构建。' >&2
    exit 1
  fi
  openssl rand -hex 24 >"$passfile"
  keytool -genkeypair -keystore "$keyPrefix.p12" -storepass:file "$passfile" -alias preview -dname CN=LumingPreview -keyalg RSA -validity 3650
fi
java -jar "$bt/lib/apksigner.jar" sign --ks "$keyPrefix.p12" --ks-pass "file:$passfile" --out "$out/app.apk" "$out/aligned.apk"
java -jar "$bt/lib/apksigner.jar" verify --verbose "$out/app.apk"
"$bt/zipalign" -c -P 16 4 "$out/app.apk"
"$bt/aapt2" dump badging "$out/app.apk" |grep -E "^package:|^application-label:"
cp "$out/app.apk" "$dest/$name.apk"
