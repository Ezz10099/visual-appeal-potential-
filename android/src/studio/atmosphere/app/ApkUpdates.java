package studio.atmosphere.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;

final class ApkUpdates {
    private static final String REPOSITORY = "Ezz10099/visual-appeal-potential-";
    private static final String RELEASES = "https://api.github.com/repos/" + REPOSITORY + "/releases?per_page=30";
    private static final String TAG_PREFIX = "atmosphere-studio-v";
    private static final int MAX_APK_BYTES = 25 * 1024 * 1024;
    private static final String SIGNER = "804652c9157d908211caad8bba3aa439790db6740f6dfc9ab3a61dfa550e4c13";
    private static final String TEST_FEED = "https://raw.githubusercontent.com/" + REPOSITORY + "/atmosphere-studio/test-feed/android/";
    private static final String TEST_SIGNER = "9387b99e9c7593ee6f19e9db60f43e2d1aada0ea435f9ef5ad1b855f5ec36c09";
    private final boolean testChannel;
    private final Activity activity;
    private boolean working;

    ApkUpdates(Activity activity, boolean testChannel) {
        this.activity = activity;
        this.testChannel = testChannel;
    }

    void open() {
        if (working) return;
        long installed = installedVersion();
        new AlertDialog.Builder(activity)
            .setTitle("Android app updates")
            .setMessage("Installed Android build " + installed + ". Android will ask before installing a new build.")
            .setNegativeButton("Close", null)
            .setPositiveButton("Check for APK updates", (dialog, button) -> check(installed))
            .show();
    }

    private void check(long installed) {
        run("Checking for an Android update…", () -> {
            Release release = latest(installed);
            show(() -> {
                if (release == null) {
                    notice("Up to date", "Android build " + installed + " is current.");
                    return;
                }
                long kilobytes = (release.size + 1023L) / 1024L;
                new AlertDialog.Builder(activity)
                    .setTitle("Android build " + release.version + " is available")
                    .setMessage("Download " + kilobytes + " KB. Your saved color grade and web runtime will stay on this device.")
                    .setNegativeButton("Later", null)
                    .setPositiveButton("Download APK", (dialog, button) -> download(release))
                    .show();
            });
        });
    }

    private void download(Release release) {
        if (!activity.getPackageManager().canRequestPackageInstalls()) {
            new AlertDialog.Builder(activity)
                .setTitle("Allow Android installation")
                .setMessage("Android requires permission to install updates from this app. After allowing it, return to the app and check for updates again.")
                .setNegativeButton("Cancel", null)
                .setPositiveButton("Open Android settings", (dialog, button) -> {
                    try {
                        activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + activity.getPackageName())));
                    } catch (ActivityNotFoundException error) {
                        notice("Installation access unavailable", "Use Android Settings to allow installs from Atmosphere Studio Preview.");
                    }
                }).show();
            return;
        }
        run("Downloading and verifying the APK…", () -> {
            File folder = new File(activity.getCacheDir(), "verified-apks");
            if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("Could not create update storage.");
            File destination = new File(folder, release.version + ".apk");
            File staged = File.createTempFile("download-", ".apk", folder);
            try {
                MessageDigest hash = MessageDigest.getInstance("SHA-256");
                HttpsURLConnection connection = connect(release.url);
                try (InputStream input = connection.getInputStream();
                     FileOutputStream output = new FileOutputStream(staged)) {
                    byte[] buffer = new byte[16384];
                    int size = 0;
                    int count;
                    while ((count = input.read(buffer)) != -1) {
                        size += count;
                        if (size > release.size) throw new IOException("APK exceeds its published size.");
                        hash.update(buffer, 0, count);
                        output.write(buffer, 0, count);
                    }
                    if (size != release.size || !release.digest.equals(hex(hash.digest()))) {
                        throw new IOException("APK failed its SHA-256 check.");
                    }
                    output.getFD().sync();
                } finally {
                    connection.disconnect();
                }
                verifyPackage(staged, release.version);
                android.system.Os.rename(staged.getPath(), destination.getPath());
                show(() -> confirmInstall(release.version));
            } finally {
                staged.delete();
            }
        });
    }

    private void confirmInstall(int version) {
        Uri apk = Uri.parse("content://" + activity.getPackageName() + ".verifiedapk/" + version + ".apk");
        Intent install = new Intent(Intent.ACTION_INSTALL_PACKAGE);
        install.setData(apk);
        install.setClipData(ClipData.newRawUri("Verified APK", apk));
        install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try {
            activity.startActivity(install);
        } catch (ActivityNotFoundException | SecurityException error) {
            notice("Android installer unavailable", "Check Android’s installation settings and try again.");
        }
    }

    private void verifyPackage(File apk, int expectedVersion) throws Exception {
        PackageManager manager = activity.getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo candidate = manager.getPackageArchiveInfo(apk.getPath(), flags);
        PackageInfo installed = manager.getPackageInfo(activity.getPackageName(), flags);
        if (candidate == null || !activity.getPackageName().equals(candidate.packageName) ||
            version(candidate) != expectedVersion || version(candidate) <= version(installed)) {
            throw new IOException("The APK does not match this app or its published version.");
        }
        String expectedSigner = testChannel ? TEST_SIGNER : SIGNER;
        if (!expectedSigner.equals(signer(candidate)) || !expectedSigner.equals(signer(installed))) {
            throw new IOException("The APK signer does not match this installation.");
        }
    }

    private static String signer(PackageInfo info) throws Exception {
        Signature[] signatures = Build.VERSION.SDK_INT >= 28
            ? (info.signingInfo == null ? null : info.signingInfo.getApkContentsSigners()) : info.signatures;
        return signatures != null && signatures.length == 1
            ? hex(MessageDigest.getInstance("SHA-256").digest(signatures[0].toByteArray())) : "";
    }

    private long installedVersion() {
        try {
            return version(activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0));
        } catch (PackageManager.NameNotFoundException error) {
            throw new IllegalStateException(error);
        }
    }

    private static long version(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    static Release selectRelease(JSONArray releases, long installed) throws Exception {
        Release result = null;
        for (int i = 0; i < releases.length(); i++) {
            JSONObject release = releases.getJSONObject(i);
            String tag = release.optString("tag_name");
            if (release.optBoolean("draft") || !tag.matches(TAG_PREFIX + "[1-9][0-9]{0,8}")) continue;
            int version = Integer.parseInt(tag.substring(TAG_PREFIX.length()));
            if (version <= installed || (result != null && version <= result.version)) continue;
            String filename = "Atmosphere-Studio-" + version + ".apk";
            String url = "https://github.com/" + REPOSITORY + "/releases/download/" + tag + "/" + filename;
            JSONArray assets = release.optJSONArray("assets");
            if (assets == null) continue;
            for (int j = 0; j < assets.length(); j++) {
                JSONObject asset = assets.getJSONObject(j);
                long size = asset.optLong("size");
                String digest = asset.optString("digest");
                if (filename.equals(asset.optString("name")) && url.equals(asset.optString("browser_download_url")) &&
                    "uploaded".equals(asset.optString("state")) && size > 0 && size <= MAX_APK_BYTES &&
                    digest.matches("sha256:[a-f0-9]{64}")) {
                    result = new Release(version, (int) size, digest.substring(7), url);
                    break;
                }
            }
        }
        return result;
    }

    private Release latest(long installed) throws Exception {
        HttpsURLConnection connection = connect(testChannel ? TEST_FEED + "release.json" : RELEASES);
        try (InputStream input = connection.getInputStream()) {
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] buffer = new byte[4096];
            int count;
            while ((count = input.read(buffer)) != -1) {
                if (output.size() + count > 1024 * 1024) throw new IOException("Release listing is too large.");
                output.write(buffer, 0, count);
            }
            String json = new String(output.toByteArray(), StandardCharsets.UTF_8);
            return testChannel ? testRelease(new JSONObject(json), installed) : selectRelease(new JSONArray(json), installed);
        } finally {
            connection.disconnect();
        }
    }

    static Release testRelease(JSONObject manifest, long installed) throws Exception {
        long version = manifest.getLong("version");
        long size = manifest.getLong("size");
        String digest = manifest.getString("sha256");
        if (version < 1 || version > 999999999 || size <= 0 || size > MAX_APK_BYTES ||
            !digest.matches("[0-9a-f]{64}")) throw new IOException("Invalid Copperwood APK manifest.");
        return version <= installed ? null : new Release((int) version, (int) size, digest, TEST_FEED + digest + ".apk");
    }

    private static HttpsURLConnection connect(String address) throws IOException {
        URL url = new URL(address);
        for (int redirect = 0; redirect <= 4; redirect++) {
            String host = url.getHost();
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null || url.getPort() != -1 ||
                !((host.equals("raw.githubusercontent.com") && url.toString().startsWith(TEST_FEED)) || host.equals("api.github.com") || host.equals("github.com") ||
                  host.equals("release-assets.githubusercontent.com") || host.equals("objects.githubusercontent.com"))) {
                throw new IOException("Unrecognized APK download host.");
            }
            HttpsURLConnection connection = (HttpsURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(10000);
            connection.setReadTimeout(15000);
            connection.setRequestProperty("User-Agent", "Atmosphere-Studio-Android");
            int code = connection.getResponseCode();
            if (code == 200) return connection;
            String next = connection.getHeaderField("Location");
            connection.disconnect();
            if (code < 300 || code >= 400 || next == null) throw new IOException("GitHub returned HTTP " + code + ".");
            url = new URL(url, next);
        }
        throw new IOException("Too many APK download redirects.");
    }

    private void run(String message, Work work) {
        if (working) return;
        working = true;
        AlertDialog progress = new AlertDialog.Builder(activity)
            .setMessage(message)
            .setCancelable(false)
            .show();
        new Thread(() -> {
            try {
                work.execute();
            } catch (Exception error) {
                show(() -> notice("Android update unavailable", error.getMessage() == null ? "Please try again." : error.getMessage()));
            } finally {
                activity.runOnUiThread(() -> {
                    working = false;
                    if (!activity.isDestroyed()) progress.dismiss();
                });
            }
        }, "atmosphere-apk-update").start();
    }

    private void show(Runnable action) {
        activity.runOnUiThread(() -> { if (!activity.isFinishing() && !activity.isDestroyed()) action.run(); });
    }

    private void notice(String title, String message) {
        new AlertDialog.Builder(activity).setTitle(title).setMessage(message).setPositiveButton("OK", null).show();
    }

    private static String hex(byte[] bytes) {
        StringBuilder result = new StringBuilder();
        for (byte value : bytes) result.append(String.format(Locale.ROOT, "%02x", value & 0xff));
        return result.toString();
    }

    interface Work { void execute() throws Exception; }

    static final class Release {
        final int version, size;
        final String digest, url;
        Release(int version, int size, String digest, String url) {
            this.version = version;
            this.size = size;
            this.digest = digest;
            this.url = url;
        }
    }
}
