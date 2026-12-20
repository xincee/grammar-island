#!/bin/bash
set -eu
cd "$(dirname "$0")"
node animate.cjs --check
node voice-track.cjs --check
node director-audio.cjs --check
export JAVA_HOME=${JAVA_HOME:-$(echo "$PWD"/tools/*/Contents/Home)}
export PATH="$JAVA_HOME/bin:$PWD/tools/android-15:$PATH"
jarfile=${ANDROID_JAR:-$(find -L tools -name android.jar | head -1)}
bt=${BUILD_TOOLS:-$(dirname "$(find -L tools -name aapt2 | head -1)")}
mkdir -p out/classes out/reminder-tests v0.36 tools
javac --release 8 -d out/reminder-tests ReminderTime.java ReminderTimeTest.java ShadowPcm.java ShadowPcmTest.java PortfolioFile.java PortfolioFileTest.java
java -cp out/reminder-tests cn.yufadao.study.ReminderTimeTest
java -cp out/reminder-tests cn.yufadao.study.ShadowPcmTest
java -cp out/reminder-tests cn.yufadao.study.PortfolioFileTest
"$bt/aapt2" compile --dir res -o out/res.zip
"$bt/aapt2" link -I "$jarfile" --manifest AndroidManifest.xml -A assets -0 mp4 -0 m4a -o out/base.apk out/res.zip
javac --release 8 -classpath "$jarfile" -d out/classes IslandActivity.java StudyReminder.java ReminderTime.java ShadowBridge.java ShadowPcm.java PortfolioBridge.java PortfolioFile.java
java -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$jarfile" --output out out/classes/cn/yufadao/study/*.class
(cd out; zip -q base.apk classes.dex)
"$bt/zipalign" -f 4 out/base.apk out/ready.apk
if [ ! -f tools/test.jks ]; then keytool -genkeypair -keystore tools/test.jks -storepass android -keypass android -alias island -dname CN=IslandTest -keyalg RSA -validity 3650; fi
java -jar "$bt/lib/apksigner.jar" sign --ks tools/test.jks --ks-pass pass:android --out v0.36/GrammarIsland.apk out/ready.apk
java -jar "$bt/lib/apksigner.jar" verify --verbose v0.36/GrammarIsland.apk
