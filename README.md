# Visual Appeal Potential

A workspace for exploring game visuals and prototyping visual improvements.

## Atmosphere Studio

A portrait-friendly visual prototype for comparing three color grades and subtle camera motion on one original generated environment. Pick a grade, play or pause the camera, and reopen the app to check that your grade persists.

- Android test build: [Atmosphere Studio](https://github.com/Ezz10099/visual-appeal-potential-/releases/tag/atmosphere-studio-v1)
- Browser build: serve the `web/` folder on localhost or HTTPS. For local development, use `python3 -m http.server 8000 --directory web` and open `http://localhost:8000`.
- **Updates → Check for updates → Download and restart** installs demo runtime v2. The title changes from “Light shift” to “Light study.” The shell verifies the P-256 signature, checks the object's SHA-256 and size, then activates the complete runtime for a trial boot. It restores the previous runtime and grade if the trial fails. Restore the bundled version from Updates or the recovery control if the runtime cannot render.
- `node scripts/build-runtime.mjs` compiles the template and WebP into a self-contained runtime. Use `node scripts/sign-release.mjs VERSION RUNTIME_HTML PRIVATE_KEY_PATH` with the matching key stored outside Git. Publish the generated content-addressed object and signed release together. Use increasing versions. A web-runtime update cannot change the Android wrapper.
- Android CI creates a development-signed APK. In-place upgrades of the APK require the same Android signing key. The separate runtime signing key authenticates in-app releases.
