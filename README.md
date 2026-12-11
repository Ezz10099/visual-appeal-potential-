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

[Install Copperwood Test build 3](https://raw.githubusercontent.com/Ezz10099/visual-appeal-potential-/atmosphere-studio/test-feed/android/f4584e9155f41875f0e329cac4ac8ccbae5db890cf8258dafc03ecf295a646ee.apk). The Android installer and the game have separate version numbers. Install the latest Copperwood APK over an earlier Copperwood Test installation to keep its data. The Android 8+ package ID is `studio.atmosphere.copperwoodtest`. Both update controls live in **Updates**.

- **Check for updates** retrieves the game from `test-feed/release.json`. Build the runtime with `node scripts/build-runtime.mjs /tmp/copperwood.html`, then use `node scripts/build-test-feed.mjs VERSION /tmp/copperwood.html` and commit the manifest and its content-addressed HTML to `atmosphere-studio`. The client checks size and SHA-256, trial-boots the sandboxed scene, and restores the fallback on failure.
- **Android app updates → Check for APK updates** reads `test-feed/android/release.json` on the same branch. The client checks the version, APK size, SHA-256, package ID and pinned signing certificate. Android asks for confirmation before installation. The APK URL is the manifest directory followed by its SHA-256 and `.apk`.

#### Publishing native updates from a fresh session

The repository owner enrolls the Copperwood Test signer once in **Settings → Secrets and variables → Actions → New repository secret**, under `COPPERWOOD_ANDROID_SIGNER`. Its value is the private JSON enrollment file for the existing signer. Keep a backup in the owner's password manager. Only the encrypted GitHub Actions secret belongs on GitHub. The certificate SHA-256 is `9387b99e9c7593ee6f19e9db60f43e2d1aada0ea435f9ef5ad1b855f5ec36c09`.

Once enrolled, increment `release/copperwood-build` above the live Android version and push the native changes and build number to `atmosphere-studio`. The **Publish Copperwood Test APK** workflow builds, signs, verifies, and publishes the APK and its manifest together. A failed publication can be retried by rerunning the job. Verify the live manifest, hash and signing certificate before distributing its URL. GitHub Actions needs contents-write for the publication job. No login to a previous Codex session is involved.

For a local recovery build, load the same signer using `scripts/restore-copperwood-signer.mjs` into a private temporary directory. Set `ATMOSPHERE_CHANNEL=copperwood-test`, `ATMOSPHERE_VERSION_CODE`, the SDK path and the two signer file paths, then run `scripts/build-apk.sh` and `scripts/stage-copperwood-apk.sh VERSION dist/Copperwood-Test.apk`. Commit the staged APK and manifest in one push.
