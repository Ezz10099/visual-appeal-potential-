# Visual Appeal Potential

A workspace for exploring game visuals and prototyping visual improvements.

## Atmosphere Studio

A portrait-friendly visual prototype for comparing three color grades and subtle camera motion on one original generated environment. Pick a grade, play or pause the camera, and reopen the app to check that your grade persists.

- Android test build: [Atmosphere Studio](https://github.com/Ezz10099/visual-appeal-potential-/releases/tag/atmosphere-studio-v1)
- Browser build: serve the `web/` folder on localhost or HTTPS. For local development, use `python3 -m http.server 8000 --directory web` and open `http://localhost:8000`.
- **Updates → Check for updates → Download and restart** installs demo runtime v2. The title changes from “Light shift” to “Light study.” The shell verifies the P-256 signature, checks the object's SHA-256 and size, then activates the complete runtime for a trial boot. It restores the previous runtime and grade if the trial fails. Restore the bundled version from Updates or the recovery control if the runtime cannot render.
- `node scripts/build-runtime.mjs` compiles the template and WebP into a self-contained runtime. Use `node scripts/sign-release.mjs VERSION RUNTIME_HTML PRIVATE_KEY_PATH` with the matching key stored outside Git. Publish the generated content-addressed object and signed release together. Use increasing versions. A web-runtime update cannot change the Android wrapper.
- Android CI creates a development-signed APK. In-place upgrades of the APK require the same Android signing key. The separate runtime signing key authenticates in-app releases.

### Android APK updates

Install [Preview build 2](https://github.com/Ezz10099/visual-appeal-potential-/releases/download/atmosphere-studio-v2/Atmosphere-Studio-2.apk) once. It uses a separate Android package so the original preview can remain installed. Open **Updates → Android app updates → Check for APK updates** to try the build 3 update. If Android asks for installation permission, enable it for Atmosphere Studio Preview, return, and check again. Android shows its normal confirmation before replacing the preview. The signed web runtime has its own update controls.

APK releases use the same certificate, increasing Android version codes, and GitHub's SHA-256 asset digest. The app checks the embedded package ID, version, and signer before sharing the verified APK with Android's installer. APKs are small enough to download in full. Build only with the retained preview keystore outside Git and publish the signed artifact through the verified release workflow. The workflow reads a version, Git blob SHA, and APK SHA-256 from `release/android-artifacts.tsv`; the referenced blob holds the already-signed public package, without placing a binary in the source tree.

### Moonroot Crossing animation study

Signed runtime 3 adds a one-tap pixel-art duel with a half-speed timing control. **Light study** leads back to the observatory. The original characters and arena are rendered on a 240 × 158 logical pixel grid from `studio/moonroot.js`. The timing study separates wind-up, strike, impact, and recovery, and uses the existing signed web release feed.

For an OTA-only build, run `node scripts/build-runtime.mjs /tmp/atmosphere-runtime.html` and sign that output. This keeps the native APK's bundled fallback distinct from the downloadable runtime.

### Copperwood fox duelist proof

Build the standalone encounter with `node scripts/build-runtime.mjs /tmp/fox-duelist.html` and open the resulting HTML in a browser. After the entrance, tap the arena or **Tap to attack**. **Art** cycles between the fox duelist and the two earlier sprite treatments.

The fox-mask fighter uses original AI-assisted artwork created on 2026-12-11 from the Copperwood duelist concept. Two transparent sheets supplied ten poses. The runtime atlas uses a common palette, fixed foot pivots, and twenty breathing frames derived from the standing drawing. The sword lunge is registered to the existing encounter's hit point. The illustrated fighter renders on a double-resolution canvas over the existing portrait stage.

### Copperwood Test on Android

[Install Copperwood Test](https://raw.githubusercontent.com/Ezz10099/visual-appeal-potential-/3f6f6473b2afa4bc1dd21da70fd894dff9911092/downloads/Copperwood-Test.apk). This separate Android app includes the fox duelist in its offline v7 fallback and requests Internet access for optional runtime updates.

**Updates → Check for updates** reads the dedicated `test-feed/` path on this repository's `atmosphere-studio` branch over HTTPS. Publishing to that branch grants authority to publish Copperwood Test gameplay. The client checks the version, download size and SHA-256, runs the scene in a sandboxed frame and rolls back an unhealthy trial. The Atmosphere Studio Preview package uses its original signed feed.

For the next game update, run `node scripts/build-runtime.mjs /tmp/copperwood.html` and `node scripts/build-test-feed.mjs 8 /tmp/copperwood.html` (increment for later releases). Commit the generated manifest and content-addressed object together with the game changes to `atmosphere-studio`. Future gameplay updates use this GitHub path directly. To rebuild the native shell, use `ATMOSPHERE_CHANNEL=copperwood-test` with the Android SDK, the retained Copperwood APK keystore and its password file via `ATMOSPHERE_APK_KEYSTORE` and `COPPERWOOD_KEYSTORE_PASSWORD_FILE`.
