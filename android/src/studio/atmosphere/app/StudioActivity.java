package studio.atmosphere.app;

import android.app.Activity;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class StudioActivity extends Activity {
    private static final String FEED_HOST = "raw.githubusercontent.com";
    private static final String REPO_PATH = "/Ezz10099/visual-appeal-potential-/atmosphere-studio/";

    @Override public void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        final boolean testChannel = "studio.atmosphere.copperwoodtest".equals(getPackageName());
        final String localHost = testChannel ? "copperwood.test.local" : "studio.atmosphere.local";
        final String feedPath = REPO_PATH + (testChannel ? "test-feed/" : "feed/");
        WebView view = new WebView(this);
        view.setBackgroundColor(0xff121211);
        setContentView(view);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.setWebChromeClient(new WebChromeClient());
        ApkUpdates apkUpdates = testChannel ? null : new ApkUpdates(this);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (apkUpdates != null && request.isForMainFrame() && request.hasGesture() &&
                    ("https://" + localHost + "/android-updates").equals(url.toString()) &&
                    ("https://" + localHost + "/index.html").equals(web.getUrl())) {
                    apkUpdates.open();
                    return true;
                }
                if (!request.isForMainFrame() && "about:srcdoc".equals(url.toString())) return false;
                return !localHost.equals(url.getHost());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest request) {
                Uri url = request.getUrl();
                String host = url.getHost();
                String path = url.getPath();
                if (!"https".equals(url.getScheme())) return unavailable();
                if (FEED_HOST.equals(host) && path != null && path.startsWith(feedPath)) return null;
                if (!localHost.equals(host) || path == null) return unavailable();
                String name = path.substring(1);
                String mime;
                switch (name) {
                    case "index.html":
                    case "runtime.html": mime = "text/html"; break;
                    case "shell.js": mime = "text/javascript"; break;
                    case "app.webmanifest": mime = "application/manifest+json"; break;
                    case "icon.png": mime = "image/png"; break;
                    default: return unavailable();
                }
                try {
                    return new WebResourceResponse(mime, "UTF-8", 200, "OK",
                        Collections.singletonMap("Cache-Control", "no-store"), getAssets().open(name));
                } catch (IOException error) {
                    return unavailable();
                }
            }
        });
        view.loadUrl("https://" + localHost + "/index.html");
    }

    private static WebResourceResponse unavailable() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Unavailable",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
}
