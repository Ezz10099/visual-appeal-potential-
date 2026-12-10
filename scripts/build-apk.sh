#!/usr/bin/env bash
set -euo pipefail
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:?Android SDK required}}"
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
build="$(mktemp -d)"
trap 'rm -rf "$build"' EXIT
mkdir -p "$build"/{resources/drawable,classes,dex} dist
version="${ATMOSPHERE_VERSION_CODE:-2}"
[[ "$version" =~ ^[1-9][0-9]{0,8}$ ]]
sed -e "s/android:versionCode=\"2\"/android:versionCode=\"$version\"/" \
    -e "s/android:versionName=\"2.0\"/android:versionName=\"$version.0\"/" android/AndroidManifest.xml > "$build/AndroidManifest.xml"
cp web/icon.png "$build/resources/drawable/studio.png"
"$tools/aapt2" compile --dir "$build/resources" -o "$build/resources.zip"
"$tools/aapt2" link -I "$platform" --manifest "$build/AndroidManifest.xml" -A web -o "$build/unaligned.apk" "$build/resources.zip"
javac --release 8 -classpath "$platform" -d "$build/classes" android/src/studio/atmosphere/app/*.java
jar cf "$build/classes.jar" -C "$build/classes" .
"$tools/d8" --min-api 26 --lib "$platform" --output "$build/dex" "$build/classes.jar"
(cd "$build/dex" && zip -q "$build/unaligned.apk" classes.dex)
"$tools/zipalign" -f 4 "$build/unaligned.apk" "$build/aligned.apk"
keystore="${ATMOSPHERE_APK_KEYSTORE:?Path to the existing preview APK keystore required}"
test -f "$keystore"
"$tools/apksigner" sign --ks "$keystore" --ks-key-alias androiddebugkey --ks-pass pass:android --out dist/Atmosphere-Studio.apk "$build/aligned.apk"
"$tools/apksigner" verify --verbose dist/Atmosphere-Studio.apk
