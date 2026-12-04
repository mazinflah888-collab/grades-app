package com.mazin.gradepro.s26;

import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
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
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {
    private LinearLayout skeleton;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        int bg = Color.parseColor("#f8fafc");
        EdgeToEdge.enable(this, SystemBarStyle.light(bg, bg), SystemBarStyle.light(bg, bg));
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        FrameLayout root = findViewById(android.R.id.content);
        root.setBackgroundColor(bg);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, in) -> {
            Insets s = in.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(s.left, s.top, s.right, s.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        skeleton = new LinearLayout(this);
        skeleton.setOrientation(LinearLayout.VERTICAL);
        skeleton.setBackgroundColor(bg);
        View head = new View(this);
        head.setBackgroundColor(Color.parseColor("#1e293b"));
        skeleton.addView(head, new LinearLayout.LayoutParams(-1, dp(56)));
        for (int i = 0; i < 6; i++) {
            View c = new View(this);
            GradientDrawable g = new GradientDrawable();
            g.setColor(Color.parseColor("#e2e8f0"));
            g.setCornerRadius(dp(12));
            c.setBackground(g);
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(64));
            p.setMargins(dp(16), dp(14), dp(16), 0);
            skeleton.addView(c, p);
        }
        root.addView(skeleton, new FrameLayout.LayoutParams(-1, -1));

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.RECORD_AUDIO, Manifest.permission.CAMERA}, 1001);
        }
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null && getBridge().getWebView().canGoBack()) getBridge().getWebView().goBack();
                else finish();
            }
        });
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    @Override
    public void onStart() {
        super.onStart();
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView w = getBridge().getWebView();
        w.setBackgroundColor(Color.parseColor("#f8fafc"));
        w.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.getSettings().setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
        w.addJavascriptInterface(new ProBridge(), "AndroidPro");

        w.setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap fav) { super.onPageStarted(view, url, fav); hook(view); }
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                hook(view);
                if (skeleton != null && skeleton.getVisibility() == View.VISIBLE) {
                    skeleton.animate().alpha(0f).setDuration(180).withEndAction(() -> skeleton.setVisibility(View.GONE)).start();
                }
            }
        });
        w.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
            @Override
            public void onPermissionRequest(final PermissionRequest r) { runOnUiThread(() -> r.grant(r.getResources())); }
        });
        w.setDownloadListener((url, ua, cd, mime, len) -> {
            if (url.startsWith("data:")) savePdf(url, "GradePro_Report.pdf");
        });
    }

    private void hook(WebView w) {
        w.evaluateJavascript("(function(){if(window._hk)return;window._hk=true;var s=document.createElement('style');s.innerHTML='@media print{@page{size:A4;margin:8mm}*{-webkit-print-color-adjust:exact!important}body{zoom:0.85}}';document.head.appendChild(s);document.addEventListener('click',e=>{if(e.target.closest('button,a,[role=button]'))AndroidPro.haptic();},true);Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true});Object.defineProperty(navigator,'share',{value:async d=>{if(d&&d.files&&d.files[0]){var r=new FileReader();r.onloadend=()=>AndroidPro.saveFile(r.result,d.files[0].name);r.readAsDataURL(d.files[0]);}},configurable:true});window.print=()=>AndroidPro.printExact();})();", null);
    }

    private void savePdf(String data, String name) {
        try {
            byte[] b = Base64.decode(data.substring(data.indexOf(",") + 1), Base64.DEFAULT);
            String fn = (name != null && name.contains(".")) ? name : ("GradePro_" + System.currentTimeMillis() + ".pdf");
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, fn);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u != null) try (OutputStream os = getContentResolver().openOutputStream(u)) { os.write(b); }
            }
            runOnUiThread(() -> Toast.makeText(this, "تم حفظ الملف في التنزيلات: " + fn, Toast.LENGTH_LONG).show());
        } catch (Exception e) { runOnUiThread(() -> Toast.makeText(this, "خطأ: " + e.getMessage(), Toast.LENGTH_LONG).show()); }
    }

    public class ProBridge {
        @JavascriptInterface public void haptic() { runOnUiThread(() -> { if (getBridge() != null) getBridge().getWebView().performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); }); }
        @JavascriptInterface public void saveFile(String d, String n) { savePdf(d, n); }
        @JavascriptInterface public void printExact() { runOnUiThread(() -> { PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE); if (pm != null && getBridge() != null) pm.print("GradePro", getBridge().getWebView().createPrintDocumentAdapter("GradePro"), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build()); }); }
    }
}
