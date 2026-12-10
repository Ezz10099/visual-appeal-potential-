#!/usr/bin/env bash
set -euo pipefail
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:?Android SDK required}}"
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
build="$(mktemp -d)"
trap 'rm -rf "$build"' EXIT
mkdir -p "$build"/{resources/drawable,classes,dex} dist
cp web/icon.png "$build/resources/drawable/studio.png"
"$tools/aapt2" compile --dir "$build/resources" -o "$build/resources.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml -A web -o "$build/unaligned.apk" "$build/resources.zip"
javac -source 8 -target 8 -bootclasspath "$platform" -d "$build/classes" android/src/studio/atmosphere/app/StudioActivity.java
jar cf "$build/classes.jar" -C "$build/classes" .
"$tools/d8" --min-api 26 --lib "$platform" --output "$build/dex" "$build/classes.jar"
(cd "$build/dex" && zip -q "$build/unaligned.apk" classes.dex)
"$tools/zipalign" -f 4 "$build/unaligned.apk" "$build/aligned.apk"
keystore="${ATMOSPHERE_APK_KEYSTORE:-$HOME/.android/debug.keystore}"
if [[ ! -f "$keystore" ]]; then
  mkdir -p "$(dirname "$keystore")"
  keytool -genkeypair -keystore "$keystore" -storepass android -keypass android -alias androiddebugkey -dname 'CN=Atmosphere Studio Test, O=Android, C=US' -keyalg RSA -validity 10000
fi
"$tools/apksigner" sign --ks "$keystore" --ks-key-alias androiddebugkey --ks-pass pass:android --out dist/Atmosphere-Studio.apk "$build/aligned.apk"
"$tools/apksigner" verify --verbose dist/Atmosphere-Studio.apk
