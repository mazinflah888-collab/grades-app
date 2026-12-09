package com.mazin.gradepro.s26;

import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import androidx.activity.*;
import androidx.core.app.*;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.*;
import com.getcapacitor.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        int bg = Color.parseColor("#f8fafc");
        EdgeToEdge.enable(this, SystemBarStyle.light(bg, bg), SystemBarStyle.light(bg, bg));
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        View root = findViewById(android.R.id.content);
        root.setBackgroundColor(bg);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, in) -> {
            Insets s = in.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(s.left, s.top, s.right, s.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        List<String> p = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) p.add(Manifest.permission.CAMERA);
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) p.add(Manifest.permission.RECORD_AUDIO);
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) p.add(Manifest.permission.POST_NOTIFICATIONS);
        if (!p.isEmpty()) ActivityCompat.requestPermissions(this, p.toArray(new String[0]), 1001);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null && getBridge().getWebView().canGoBack()) getBridge().getWebView().goBack();
                else moveTaskToBack(true);
            }
        });
    }

    @Override
    public void onStart() {
        super.onStart();
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView w = getBridge().getWebView();
        w.setBackgroundColor(Color.parseColor("#f8fafc"));
        w.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings ws = w.getSettings();
        ws.setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
        ws.setDomStorageEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        w.addJavascriptInterface(new ProBridge(), "AndroidPro");

        w.setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override public void onPageStarted(WebView v, String u, Bitmap f) { super.onPageStarted(v, u, f); hook(v); }
            @Override public void onPageFinished(WebView v, String u) { super.onPageFinished(v, u); hook(v); }
        });
        w.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
            @Override public void onPermissionRequest(final PermissionRequest r) { runOnUiThread(() -> r.grant(r.getResources())); }
        });
        w.setDownloadListener((u, ua, cd, m, l) -> {
            if (u.startsWith("data:")) saveAnyFile(u, "GradeBook_Export.pdf");
        });
    }

    private void hook(WebView w) {
        String js = "(function(){if(window._hk)return;window._hk=true;" +
            "var s=document.createElement('style');s.innerHTML='@media print{@page{size:A4;margin:8mm}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}header,nav,aside,button,.no-print{display:none!important}body{background:#fff!important;zoom:0.85}}';document.head.appendChild(s);" +
            "var lock=false;window._doPrint=function(){if(lock)return;lock=true;setTimeout(function(){lock=false;},1500);AndroidPro.printExact();};" +
            "try{window.print=window._doPrint;}catch(e){}" +
            "setInterval(function(){if(window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Share&&!window._capHooked){window._capHooked=true;var origCapShare=window.Capacitor.Plugins.Share.share;window.Capacitor.Plugins.Share.share=async function(opts){if(opts&&(opts.url||opts.files)){var targetUrl=opts.url||(opts.files&&opts.files[0]);if(targetUrl){var name=opts.title||targetUrl.split('/').pop()||('GradeBook_'+Date.now()+'.xlsx');AndroidPro.copyUriToDownloads(targetUrl,name);return{activityType:'saved'};}}return origCapShare.apply(this,arguments);};}},300);" +
            "document.addEventListener('click',function(e){var btn=e.target.closest('button,a,[role=button]');if(btn){AndroidPro.haptic();var txt=(btn.innerText||btn.title||btn.getAttribute('aria-label')||'');if(txt.indexOf('طباعة')!==-1||txt.indexOf('اطبع')!==-1||txt.toLowerCase().indexOf('print')!==-1){setTimeout(window._doPrint,200);}}},true);" +
            "var origCreate=URL.createObjectURL;URL.createObjectURL=function(b){if(b instanceof Blob&&b.size>0){var t=(b.type||'').toLowerCase();var ext='.pdf';if(t.indexOf('sheet')!==-1||t.indexOf('excel')!==-1)ext='.xlsx';else if(t.indexOf('csv')!==-1)ext='.csv';else if(t.indexOf('json')!==-1)ext='.json';if(t.indexOf('pdf')!==-1||t.indexOf('sheet')!==-1||t.indexOf('excel')!==-1||t.indexOf('csv')!==-1||t.indexOf('json')!==-1||t.indexOf('octet-stream')!==-1){var fr=new FileReader();fr.onloadend=function(){AndroidPro.saveFile(fr.result,'GradeBook_'+Date.now()+ext);};fr.readAsDataURL(b);}}return origCreate.apply(this,arguments);};" +
            "var oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.href&&(this.href.startsWith('blob:')||this.href.startsWith('data:'))){var fn=this.download||('GradeBook_'+Date.now()+'.xlsx');if(this.href.startsWith('data:')){AndroidPro.saveFile(this.href,fn);return;}fetch(this.href).then(function(r){return r.blob();}).then(function(b){var fr=new FileReader();fr.onloadend=function(){AndroidPro.saveFile(fr.result,fn);};fr.readAsDataURL(b);});return;}return oc.apply(this,arguments);};" +
            "try{Object.defineProperty(navigator,'canShare',{value:function(){return false;},configurable:true});Object.defineProperty(navigator,'share',{value:async function(d){if(d&&d.files&&d.files[0]){var r=new FileReader();r.onloadend=function(){AndroidPro.saveFile(r.result,d.files[0].name||'GradeBook.xlsx');};r.readAsDataURL(d.files[0]);}},configurable:true});}catch(e){}" +
            "})();";
        w.evaluateJavascript(js, null);
    }

    private void saveBytesToDownloads(byte[] b, String name) {
        try {
            String fn = (name != null && name.contains(".")) ? name : ("GradeBook_" + System.currentTimeMillis() + ".xlsx");
            fn = fn.replaceAll("[\\\\/:*?\"<>|]", "_");
            String mime = fn.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" :
                          fn.endsWith(".csv") ? "text/csv" :
                          fn.endsWith(".json") ? "application/json" : "application/pdf";
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, fn);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u != null) try (OutputStream os = getContentResolver().openOutputStream(u)) { os.write(b); }
            }
            final String finalName = fn;
            runOnUiThread(() -> Toast.makeText(this, "تم الحفظ في التنزيلات: " + finalName, Toast.LENGTH_LONG).show());
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "خطأ في الحفظ: " + e.getMessage(), Toast.LENGTH_LONG).show());
        }
    }

    private void saveAnyFile(String data, String name) {
        try {
            byte[] b = data.contains(",") ? Base64.decode(data.substring(data.indexOf(",") + 1), Base64.DEFAULT) : data.getBytes(StandardCharsets.UTF_8);
            saveBytesToDownloads(b, name);
        } catch (Exception e) { runOnUiThread(() -> Toast.makeText(this, "خطأ: " + e.getMessage(), Toast.LENGTH_LONG).show()); }
    }

    public class ProBridge {
        @JavascriptInterface public void haptic() { runOnUiThread(() -> { if (getBridge() != null) getBridge().getWebView().performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); }); }
        @JavascriptInterface public void saveFile(String d, String n) { saveAnyFile(d, n); }
        @JavascriptInterface public void copyUriToDownloads(String uriStr, String name) {
            try {
                Uri uri = Uri.parse(uriStr);
                InputStream is = "file".equals(uri.getScheme()) ? new FileInputStream(new File(uri.getPath())) : getContentResolver().openInputStream(uri);
                if (is != null) {
                    ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                    byte[] data = new byte[4096];
                    int nRead;
                    while ((nRead = is.read(data, 0, data.length)) != -1) buffer.write(data, 0, nRead);
                    is.close();
                    saveBytesToDownloads(buffer.toByteArray(), name);
                }
            } catch (Exception e) { runOnUiThread(() -> Toast.makeText(MainActivity.this, "خطأ: " + e.getMessage(), Toast.LENGTH_LONG).show()); }
        }
