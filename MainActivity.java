package com.mazin.gradepro.s26;

import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import androidx.activity.*;
import androidx.core.app.*;
import androidx.core.content.*;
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
            if (u.startsWith("data:")) shareOrSave(u, "GradeBook_Export.xlsx");
            else if (u.startsWith("blob:")) w.evaluateJavascript("fetch('" + u + "').then(r=>r.blob()).then(b=>{var fr=new FileReader();fr.onloadend=()=>AndroidPro.shareFile(fr.result,'GradeBook_'+Date.now()+'.xlsx');fr.readAsDataURL(b);});", null);
        });
    }

    private void hook(WebView w) {
        String js = "(function(){if(window._hk)return;window._hk=true;var s=document.createElement('style');s.innerHTML='@media print{@page{size:A4;margin:8mm}*{-webkit-print-color-adjust:exact!important}header,nav,aside,button,.no-print{display:none!important}body{background:#fff!important;zoom:0.85}}';document.head.appendChild(s);var lock=false;window._doPrint=function(){if(lock)return;lock=true;setTimeout(function(){lock=false;},1500);AndroidPro.printExact();};try{window.print=window._doPrint;}catch(e){}var origOpen=window.open;window.open=function(u){if(!u||u===''||u==='about:blank'){return{document:{write:function(){},close:function(){}},focus:function(){},print:window._doPrint,close:function(){}};}return origOpen?origOpen.apply(this,arguments):null;};setInterval(function(){if(window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Share&&!window._capHooked){window._capHooked=true;var origCap=window.Capacitor.Plugins.Share.share;window.Capacitor.Plugins.Share.share=async function(o){if(o&&(o.url||o.files)){var u=o.url||(o.files&&o.files[0]);if(u){AndroidPro.shareFromUri(u,o.title||u.split('/').pop()||('GradeBook_'+Date.now()+'.xlsx'));return{activityType:'shared'};}}return origCap.apply(this,arguments);};}},300);document.addEventListener('click',function(e){var btn=e.target.closest('button,a,[role=button],svg');if(btn){AndroidPro.haptic();var el=btn.tagName==='SVG'?btn.parentElement:btn;var txt=(el.innerText||el.title||el.getAttribute('aria-label')||'');if(txt.indexOf('طباعة')!==-1||txt.indexOf('اطبع')!==-1||txt.toLowerCase().indexOf('print')!==-1){setTimeout(window._doPrint,150);}}},true);var oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.href&&(this.href.startsWith('blob:')||this.href.startsWith('data:'))){var fn=this.download||('GradeBook_'+Date.now()+'.xlsx');if(this.href.startsWith('data:')){AndroidPro.shareFile(this.href,fn);return;}fetch(this.href).then(function(r){return r.blob();}).then(function(b){var fr=new FileReader();fr.onloadend=function(){AndroidPro.shareFile(fr.result,fn);};fr.readAsDataURL(b);});return;}return oc.apply(this,arguments);};var origCreate=URL.createObjectURL;URL.createObjectURL=function(b){if(b instanceof Blob&&b.size>0){var t=(b.type||'').toLowerCase();var ext='';if(t.indexOf('sheet')!==-1||t.indexOf('excel')!==-1)ext='.xlsx';else if(t.indexOf('csv')!==-1)ext='.csv';else if(t.indexOf('json')!==-1)ext='.json';else if(t.indexOf('pdf')!==-1)ext='.pdf';if(ext!==''){var fr=new FileReader();fr.onloadend=function(){AndroidPro.shareFile(fr.result,'GradeBook_'+Date.now()+ext);};fr.readAsDataURL(b);}}return origCreate.apply(this,arguments);};try{Object.defineProperty(navigator,'canShare',{value:function(){return true;},configurable:true});Object.defineProperty(navigator,'share',{value:async function(d){if(d&&d.files&&d.files[0]){var r=new FileReader();r.onloadend=function(){AndroidPro.shareFile(r.result,d.files[0].name||'GradeBook.xlsx');};r.readAsDataURL(d.files[0]);}},configurable:true});}catch(e){}})();";
        w.evaluateJavascript(js, null);
    }

    private void shareBytes(byte[] b, String name) {
        try {
            String fn = (name != null && name.contains(".")) ? name : ("GradeBook_" + System.currentTimeMillis() + ".xlsx");
            fn = fn.replaceAll("[\\\\/:*?\"<>|]", "_");
            String mime = fn.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : fn.endsWith(".csv") ? "text/csv" : fn.endsWith(".json") ? "application/json" : "application/pdf";
            File out = new File(getCacheDir(), fn);
            try (FileOutputStream fos = new FileOutputStream(out)) { fos.write(b); }
            Uri contentUri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", out);
            Intent intent = new Intent(Intent.ACTION_SEND);
            intent.setType(mime);
            intent.putExtra(Intent.EXTRA_STREAM, contentUri);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(intent, "حفظ في ملفاتي أو مشاركة"));
        } catch (Exception e) { runOnUiThread(() -> Toast.makeText(this, "خطأ: " + e.getMessage(), Toast.LENGTH_LONG).show()); }
    }

    private void shareOrSave(String data, String name) {
        try {
            byte[] b = data.contains(",") ? Base64.decode(data.substring(data.indexOf(",") + 1), Base64.DEFAULT) : data.getBytes(StandardCharsets.UTF_8);
            shareBytes(b, name);
        } catch (Exception e) {}
    }

    public class ProBridge {
        @JavascriptInterface public void haptic() { runOnUiThread(() -> { if (getBridge() != null) getBridge().getWebView().performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); }); }
        @JavascriptInterface public void shareFile(String d, String n) { shareOrSave(d, n); }
        @JavascriptInterface public void shareFromUri(String uStr, String n) { try { Uri u = Uri.parse(uStr); InputStream is = "file".equals(u.getScheme()) ? new FileInputStream(new File(u.getPath())) : getContentResolver().openInputStream(u); if (is != null) { ByteArrayOutputStream buf = new ByteArrayOutputStream(); byte[] d = new byte[4096]; int r; while ((r = is.read(d, 0, d.length)) != -1) buf.write(d, 0, r); is.close(); shareBytes(buf.toByteArray(), n); } } catch (Exception e) {} }
        @JavascriptInterface public void printExact() { runOnUiThread(() -> { try { PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE); if (pm != null && getBridge() != null && getBridge().getWebView() != null) pm.print("GradeBook", getBridge().getWebView().createPrintDocumentAdapter("GradeBook"), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).setResolution(new PrintAttributes.Resolution("pdf", "pdf", 300, 300)).build()); } catch (Exception e) {} }); }
    }
}
