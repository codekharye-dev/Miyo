package io.github.codekharye_dev.miyo;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.*;
import android.widget.FrameLayout;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.*;
import androidx.webkit.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Miyo-nun pəncərəsi. Səhifə öz ünvanından açılır və internetsiz işləyir, telefonun imkanlarını isə bu sinif verir. */
public class Main extends Activity {
    static final String HOST = "codekharye-dev.github.io", BASE = "https://" + HOST + "/Miyo/", ORIGIN = "https://" + HOST;
    private static final int PICK = 1, CAMERA = 2, NOTIFY = 3;
    private WebView web;
    private FrameLayout root;
    private View cover;
    private ValueCallback<Uri[]> picker;
    private PermissionRequest cameraAsk;
    private JavaScriptReplyProxy page;
    private volatile boolean offline;
    private final List<String> waiting = new ArrayList<>();
    private final Map<String, File> incoming = new ConcurrentHashMap<>();
    private final Map<String, FileOutputStream> writing = new HashMap<>();
    private final ExecutorService work = Executors.newSingleThreadExecutor();

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.bg));
        setContentView(root);
        // Mətn sahələri klaviaturanın altında qalmasın, yuxarı hissə saatın altına girməsin.
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, in) -> {
            Insets b = in.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        // Səhifə hazır olana qədər boş ekran yox, Miyo görünür.
        android.widget.ImageView cat = new android.widget.ImageView(this);
        cat.setImageResource(R.mipmap.ic_front);
        cat.setBackgroundColor(getColor(R.color.bg));
        cat.setScaleType(android.widget.ImageView.ScaleType.CENTER);
        cover = cat;
        root.addView(cover, new FrameLayout.LayoutParams(-1, -1));
        cover.postDelayed(this::uncover, 8000);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(Math.round(getResources().getConfiguration().fontScale * 100));
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
            WebViewCompat.addWebMessageListener(web, "MiyoNative", Collections.singleton(ORIGIN), (v, m, from, main, reply) -> { if (main && m.getData() != null) heard(m.getData(), reply); });
        if (WebViewFeature.isFeatureSupported(WebViewFeature.SERVICE_WORKER_SHOULD_INTERCEPT_REQUEST))
            ServiceWorkerControllerCompat.getInstance().setServiceWorkerClient(new ServiceWorkerClientCompat() { @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) { return local(r); } });
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return local(r); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost()) && "https".equals(u.getScheme()) && String.valueOf(u.getPath()).startsWith("/Miyo/")) return false;
                open(u);
                return true;
            }
            // Şəbəkə var kimi görünür, amma səhifə gəlmir: içəridəki nüsxə açılır.
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame() && !offline) { offline = true; v.loadUrl(BASE); } }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                if (picker != null) picker.onReceiveValue(null);
                picker = done;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(i, PICK); } catch (ActivityNotFoundException e) { picker = null; return false; }
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest r) {
                runOnUiThread(() -> {
                    if (!ORIGIN.equals(r.getOrigin().toString().replaceAll("/$", "")) || !Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) { r.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE });
                    else { cameraAsk = r; requestPermissions(new String[] { Manifest.permission.CAMERA }, CAMERA); }
                });
            }
            @Override public boolean onCreateWindow(WebView v, boolean dialog, boolean user, android.os.Message m) { return false; }
        });
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        Alerts.channel(this);
        clean(new File(getCacheDir(), "in")); clean(new File(getCacheDir(), "out"));
        if (saved == null) came(getIntent());
        web.loadUrl(BASE);
    }

    // ---- Səhifənin faylları
    /** İnternet yoxdursa, APK-nın içindəki nüsxə verilir. Paylaşılan fayllar da buradan oxunur. */
    private WebResourceResponse local(WebResourceRequest r) {
        Uri u = r.getUrl();
        String p = u.getPath();
        if (!HOST.equals(u.getHost()) || p == null || !p.startsWith("/Miyo/")) return null;
        String name = p.substring(6);
        try {
            if (name.startsWith("__in/")) { File f = incoming.get(name.substring(5)); return f == null ? missing() : new WebResourceResponse("application/octet-stream", null, 200, "OK", headers(), new FileInputStream(f)); }
            if (!BuildConfig.DEBUG && !offline && online()) return null;
            if (name.isEmpty()) name = "index.html";
            return new WebResourceResponse(type(name), name.endsWith("woff2") || name.endsWith("png") ? null : "utf-8", 200, "OK", headers(), getAssets().open("www/" + name));
        } catch (IOException e) { return missing(); }
    }
    private static Map<String, String> headers() { Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-store"); return h; }
    private static WebResourceResponse missing() { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers(), new ByteArrayInputStream(new byte[0])); }
    private static String type(String n) { return n.endsWith(".html") ? "text/html" : n.endsWith(".js") ? "text/javascript" : n.endsWith(".css") ? "text/css" : n.endsWith(".svg") ? "image/svg+xml" : n.endsWith(".png") ? "image/png" : n.endsWith(".woff2") ? "font/woff2" : n.endsWith("json") || n.endsWith("webmanifest") ? "application/json" : "text/plain"; }
    private boolean online() {
        ConnectivityManager c = getSystemService(ConnectivityManager.class);
        NetworkCapabilities n = c == null ? null : c.getNetworkCapabilities(c.getActiveNetwork());
        return n != null && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
    }

    // ---- Səhifə ilə danışıq: {id, do, ...} gəlir, {id, ok} və ya {on, ...} gedir
    private void heard(String text, JavaScriptReplyProxy from) {
        try {
            JSONObject m = new JSONObject(text);
            String id = m.optString("id");
            Object ok = true;
            switch (m.optString("do")) {
                case "shown": uncover(); break;
                case "ready": page = from; for (String w : waiting) from.postMessage(w); waiting.clear(); ok = new JSONObject().put("version", BuildConfig.VERSION_NAME).put("code", BuildConfig.VERSION_CODE).put("notify", canNotify()); break;
                case "clip": ok = clip(); break;
                case "share": send(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, m.optString("text")).putExtra(Intent.EXTRA_SUBJECT, m.optString("title")), null); break;
                case "open": open(Uri.parse(m.optString("url"))); break;
                case "buzz": Vibrator v = getSystemService(Vibrator.class); if (v != null) v.vibrate(VibrationEffect.createOneShot(18, 90)); break;
                case "paint": paint(m.optString("bg"), m.optBoolean("dark")); break;
                case "alerts": Alerts.plan(this, m.optJSONArray("list")); break;
                case "notify": if (canNotify()) break; if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, NOTIFY); else ok = false; break;
                case "file-start": { File f = new File(new File(getCacheDir(), "out"), m.getString("file")); f = new File(f, safe(m.optString("name"))); f.getParentFile().mkdirs(); writing.put(m.getString("file"), new FileOutputStream(f)); incoming.put("out:" + m.getString("file"), f); break; }
                case "file-part": writing.get(m.getString("file")).write(Base64.decode(m.getString("data"), Base64.DEFAULT)); break;
                case "file-end": { writing.remove(m.getString("file")).close(); File f = incoming.remove("out:" + m.getString("file")); String t = m.optString("type", "application/octet-stream"); Uri u = FileProvider.getUriForFile(this, getPackageName() + ".files", f); boolean view = m.optBoolean("view"); send(view ? new Intent(Intent.ACTION_VIEW).setDataAndType(u, t) : new Intent(Intent.ACTION_SEND).setType(t).putExtra(Intent.EXTRA_STREAM, u), u); break; }
                case "in-done": { File f = incoming.remove(m.optString("file")); if (f != null) f.delete(); break; }
                default: ok = false;
            }
            if (!id.isEmpty()) from.postMessage(new JSONObject().put("id", id).put("ok", ok).toString());
        } catch (Exception e) {
            try { from.postMessage(new JSONObject().put("id", new JSONObject(text).optString("id")).put("ok", false).toString()); } catch (JSONException x) { }
        }
    }
    private void uncover() { if (cover != null) { root.removeView(cover); cover = null; } }
    private void tell(JSONObject m) { String t = m.toString(); runOnUiThread(() -> { if (page == null) waiting.add(t); else page.postMessage(t); }); }
    private String clip() {
        ClipData c = getSystemService(ClipboardManager.class).getPrimaryClip();
        CharSequence t = c == null || c.getItemCount() == 0 ? null : c.getItemAt(0).coerceToText(this);
        return t == null ? "" : t.toString();
    }
    private boolean canNotify() { return Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED; }
    private void send(Intent i, Uri file) {
        if (file != null) { i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri("", file)); }
        startActivity(Intent.createChooser(i, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
    }
    private void open(Uri u) {
        String s = String.valueOf(u.getScheme());
        if (!Arrays.asList("https", "http", "mailto", "tel").contains(s)) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException e) { }
    }
    private void paint(String bg, boolean dark) {
        if (!bg.matches("#[0-9a-fA-F]{6}")) return;
        root.setBackgroundColor(Color.parseColor(bg));
        Window w = getWindow();
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(w, root);
        c.setAppearanceLightStatusBars(!dark); c.setAppearanceLightNavigationBars(!dark);
    }

    // ---- Başqa appdan gələnlər
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); came(i); }
    private void came(Intent i) {
        if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String a = String.valueOf(i.getAction());
        try {
            if (a.endsWith(".NOT")) { tell(new JSONObject().put("on", "go").put("to", "note")); return; }
            if (a.endsWith(".SIYAHIM")) { tell(new JSONObject().put("on", "go").put("to", "shows")); return; }
            if (i.hasExtra("event")) { tell(new JSONObject().put("on", "go").put("to", "cal")); return; }
            if (Intent.ACTION_VIEW.equals(a) && i.getData() != null && "miyo".equals(i.getData().getScheme())) { tell(new JSONObject().put("on", "code").put("code", String.valueOf(i.getData().getQueryParameter("k")))); return; }
            List<Uri> files = new ArrayList<>();
            if (Intent.ACTION_SEND.equals(a)) { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) files.add(u); }
            else if (Intent.ACTION_SEND_MULTIPLE.equals(a)) { List<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (l != null) files.addAll(l); }
            else return;
            if (files.isEmpty()) { String t = i.getStringExtra(Intent.EXTRA_TEXT), h = i.getStringExtra(Intent.EXTRA_SUBJECT); if (t != null) tell(new JSONObject().put("on", "text").put("text", t).put("title", h == null ? "" : h)); return; }
            // Faylı oxumaq icazəsi müvəqqətidir, ona görə dərhal köçürülür.
            work.execute(() -> { for (Uri u : files.subList(0, Math.min(20, files.size()))) take(u); });
        } catch (JSONException e) { }
    }
    private void take(Uri u) {
        // Yalnız content ünvanları: file:// ilə appın öz daxili faylını göstərmək olmasın.
        if (!"content".equals(u.getScheme()) || (getPackageName() + ".files").equals(u.getAuthority())) return;
        String name = "Fayl", id = UUID.randomUUID().toString();
        try (Cursor c = getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) { if (c != null && c.moveToFirst() && c.getString(0) != null) name = c.getString(0); } catch (Exception e) { }
        String type = getContentResolver().getType(u);
        if (!name.contains(".") && type != null) { String x = MimeTypeMap.getSingleton().getExtensionFromMimeType(type); if (x != null) name += "." + x; }
        File f = new File(new File(getCacheDir(), "in"), id);
        f.getParentFile().mkdirs();
        try (InputStream in = getContentResolver().openInputStream(u); OutputStream out = new FileOutputStream(f)) {
            byte[] b = new byte[65536]; long n = 0;
            for (int k; (k = in.read(b)) > 0; ) { n += k; if (n > 120_000_000L) throw new IOException("big"); out.write(b, 0, k); }
            incoming.put(id, f);
            tell(new JSONObject().put("on", "file").put("file", id).put("name", name).put("type", type == null ? "" : type));
        } catch (Exception e) { if (BuildConfig.DEBUG) android.util.Log.e("Miyo", "fayl", e); f.delete(); try { tell(new JSONObject().put("on", "failed").put("name", name)); } catch (JSONException x) { } }
    }
    private static String safe(String n) { n = n.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim(); return n.isEmpty() || n.startsWith(".") ? "fayl" + n : n.length() > 120 ? n.substring(n.length() - 120) : n; }
    private static void clean(File d) { File[] l = d.listFiles(); if (l != null) for (File f : l) { if (f.isDirectory()) clean(f); f.delete(); } }

    // ---- Cavablar və geri düyməsi
    @Override protected void onActivityResult(int code, int result, Intent d) {
        super.onActivityResult(code, result, d);
        if (code != PICK || picker == null) return;
        List<Uri> l = new ArrayList<>();
        if (result == RESULT_OK && d != null) { if (d.getClipData() != null) for (int k = 0; k < d.getClipData().getItemCount(); k++) l.add(d.getClipData().getItemAt(k).getUri()); else if (d.getData() != null) l.add(d.getData()); }
        picker.onReceiveValue(l.isEmpty() ? null : l.toArray(new Uri[0])); picker = null;
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        super.onRequestPermissionsResult(code, p, r);
        boolean yes = r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED;
        if (code == CAMERA && cameraAsk != null) { if (yes) cameraAsk.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE }); else cameraAsk.deny(); cameraAsk = null; }
        if (code == NOTIFY) try { tell(new JSONObject().put("on", "notify").put("yes", yes)); } catch (JSONException e) { }
    }
    private void back() { web.evaluateJavascript("window.miyoBack ? miyoBack() : false", v -> { if (!"true".equals(v)) moveTaskToBack(true); }); }
    @Override public void onBackPressed() { back(); }
    @Override protected void onDestroy() { work.shutdown(); if (web != null) { root.removeView(web); web.destroy(); } super.onDestroy(); }
}
