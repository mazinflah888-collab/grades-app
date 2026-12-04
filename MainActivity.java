package com.mazin.gradepro.s26;

import android.Manifest;
import android.content.ContentValues;
import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyModernLightBars();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        View rootView = findViewById(android.R.id.content);
        rootView.setBackgroundColor(Color.parseColor("#f8fafc"));
        ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, windowInsets) -> {
            Insets insets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(insets.left, insets.top, insets.right, insets.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.RECORD_AUDIO, Manifest.permission.CAMERA}, 1001);
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null && getBridge().getWebView().canGoBack()) {
                    getBridge().getWebView().goBack();
                } else {
                    finish();
                }
            }
        });
    }

    private void applyModernLightBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);

        int lightBarColor = Color.parseColor("#f8fafc");
        getWindow().setStatusBarColor(lightBarColor);
        getWindow().setNavigationBarColor(lightBarColor);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController insetsController = getWindow().getInsetsController();
            if (insetsController != null) {
                insetsController.setSystemBarsAppearance(
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                );
            }
        }
        WindowInsetsControllerCompat controller = new WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView());
        controller.setAppearanceLightStatusBars(true);
        controller.setAppearanceLightNavigationBars(true);
    }

    @Override
    public void onStart() {
        super.onStart();
        applyModernLightBars();
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView w = getBridge().getWebView();
        w.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        w.setOverScrollMode(View.OVER_SCROLL_NEVER);
        w.addJavascriptInterface(new ProBridge(), "AndroidPro");

        w.setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                injectEarlyHooks(view);
            }
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                injectEarlyHooks(view);
                applyModernLightBars();
            }
        });

        w.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
            @Override
            public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(() -> r.grant(r.getResources()));
            }
        });

        w.setDownloadListener((url, ua, cd, mime, len) -> {
            if (url.startsWith("data:")) saveFileToDownloads(url, "GradePro_Report.pdf");
            else if (url.startsWith("blob:")) {
                w.evaluateJavascript("fetch('" + url + "').then(r=>r.blob()).then(b=>{var fr=new FileReader();fr.onloadend=()=>AndroidPro.saveFile(fr.result,'GradePro_'+Date.now()+'.pdf');fr.readAsDataURL(b);});", null);
            }
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        applyModernLightBars();
    }

    private void injectEarlyHooks(WebView w) {
        String js = "(function(){if(window._earlyHook)return;window._earlyHook=true;" +
            "var st=document.createElement('style');st.innerHTML='@media print{@page{size:A4 portrait;margin:8mm}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{width:100%!important;zoom:0.85}}';document.head.appendChild(st);" +
            "document.addEventListener('click',function(e){if(e.target.closest('button,a,[role=button]'))AndroidPro.haptic();},true);" +
            "Object.defineProperty(navigator,'canShare',{value:function(){return false;},configurable:true});" +
            "Object.defineProperty(navigator,'share',{value:async function(data){if(data&&data.files&&data.files.length>0){var f=data.files[0];var fr=new FileReader();fr.onloadend=()=>AndroidPro.saveFile(fr.result,f.name||'GradePro.pdf');fr.readAsDataURL(f);return;}},configurable:true});" +
            "var oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.href&&this.href.startsWith('blob:')){var fn=this.download||'GradePro_'+Date.now()+'.pdf';fetch(this.href).then(r=>r.blob()).then(b=>{var fr=new FileReader();fr.onloadend=()=>AndroidPro.saveFile(fr.result,fn);fr.readAsDataURL(b);});return;}return oc.apply(this,arguments);};" +
            "window.print=function(){AndroidPro.printExact();};" +
            "})();";
        w.evaluateJavascript(js, null);
    }

    private void saveFileToDownloads(String base64Data, String fileName) {
        try {
            byte[] bytes = Base64.decode(base64Data.substring(base64Data.indexOf(",") + 1), Base64.DEFAULT);
            String name = (fileName != null && fileName.contains(".")) ? fileName : ("GradePro_" + System.currentTimeMillis() + ".pdf");
            String mime = name.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : name.endsWith(".json") ? "application/json" : "application/pdf";
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri != null) {
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                        os.write(bytes);
                    }
                }
            }
            runOnUiThread(() -> Toast.makeText(this, "تم حفظ الملف في التنزيلات: " + name, Toast.LENGTH_LONG).show());
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "خطأ في الحفظ: " + e.getMessage(), Toast.LENGTH_LONG).show());
        }
    }

    public class ProBridge {
        @JavascriptInterface
        public void haptic() {
            runOnUiThread(() -> {
                if (getBridge() != null) getBridge().getWebView().performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
            });
        }

        @JavascriptInterface
        public void saveFile(String data, String name) {
            saveFileToDownloads(data, name);
        }

        @JavascriptInterface
        public void printExact() {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                if (pm != null && getBridge() != null) {
                    PrintAttributes attr = new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                        .setResolution(new PrintAttributes.Resolution("pdf", "pdf", 600, 600))
                        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                        .build();
                    pm.print("GradePro_Report", getBridge().getWebView().createPrintDocumentAdapter("GradePro_Report"), attr);
                }
            });
        }
    }
}

