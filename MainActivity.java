package com.mazin.gradepro.s26;

import android.Manifest;
import android.app.Activity;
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
import androidx.activity.result.*;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.app.*;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.*;
import com.getcapacitor.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class MainActivity extends BridgeActivity {
    private byte[] pendingBytes;
    private ActivityResultLauncher<Intent> saveLauncher;
    private ValueCallback<Uri[]> filePathCallback;
    private ActivityResultLauncher<Intent> fileChooserLauncher;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        int bg = Color.parseColor("#f8fafc");
        EdgeToEdge.enable(this, SystemBarStyle.light(bg, bg), SystemBarStyle.light(bg, bg));
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        saveLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), res -> {
            if (res.getResultCode() == Activity.RESULT_OK && res.getData() != null && res.getData().getData() != null && pendingBytes != null) {
                try (OutputStream os = getContentResolver().openOutputStream(res.getData().getData())) {
                    if (os != null) os.write(pendingBytes);
                    Toast.makeText(this, "تم حفظ الملف في ملفاتي بنجاح", Toast.LENGTH_LONG).show();
                } catch (Exception e) {}
            }
            pendingBytes = null;
        });

        fileChooserLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), res -> {
            if (filePathCallback == null) return;
            Uri[] results = null;
            if (res.getResultCode() == Activity.RESULT_OK && res.getData() != null && res.getData().getData() != null) {
                results = new Uri[]{ res.getData().getData() };
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        });

        View root = findViewById(android.R.id.content);
        root.setBackgroundColor(bg);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, in) -> {
            Insets s = in.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime());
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

        w.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
            @Override public void onPermissionRequest(final PermissionRequest r) { runOnUiThread(() -> r.grant(r.getResources())); }
            @Override public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                fileChooserLauncher.launch(Intent.createChooser(intent, "اختر ملف الاستيراد"));
                return true;
            }
        });

        w.setDownloadListener((u, ua, cd, m, l) -> { if (u.startsWith("data:")) openSaveDialog(u, "GradeBook_Export.xlsx"); });
    }

    private void openSaveDialog(String data, String name) {
        runOnUiThread(() -> {
            try {
                pendingBytes = data.contains(",") ? Base64.decode(data.substring(data.indexOf(",") + 1), Base64.DEFAULT) : data.getBytes(StandardCharsets.UTF_8);
                String fn = (name != null && name.contains(".")) ? name : ("GradeBook_" + System.currentTimeMillis() + ".xlsx");
                fn = fn.replaceAll("[\\\\/:*?\"<>|]", "_");
                String mime = fn.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : fn.endsWith(".csv") ? "text/csv" : fn.endsWith(".json") ? "application/json" : "application/pdf";
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_TITLE, fn);
                saveLauncher.launch(i);
            } catch (Exception e) { Toast.makeText(this, "خطأ: " + e.getMessage(), Toast.LENGTH_LONG).show(); }
        });
    }

    public class ProBridge {
        @JavascriptInterface public void haptic() { runOnUiThread(() -> { if (getBridge() != null) getBridge().getWebView().performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); }); }
        @JavascriptInterface public void saveFile(String d, String n) { openSaveDialog(d, n); }
        @JavascriptInterface public void printExact() { printWithOrientation("portrait"); }
        @JavascriptInterface public void printWithOrientation(String orient) {
            runOnUiThread(() -> {
                try {
                    PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    if (pm != null && getBridge() != null && getBridge().getWebView() != null) {
                        PrintAttributes.MediaSize media = "landscape".equalsIgnoreCase(orient)
                            ? PrintAttributes.MediaSize.ISO_A4.asLandscape()
                            : PrintAttributes.MediaSize.ISO_A4.asPortrait();
                        PrintAttributes attrs = new PrintAttributes.Builder()
                            .setMediaSize(media)
                            .setResolution(new PrintAttributes.Resolution("pdf", "pdf", 300, 300))
                            .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                            .build();
                        pm.print("GradeBook", getBridge().getWebView().createPrintDocumentAdapter("GradeBook"), attrs);
                    }
                } catch (Exception e) {}
            });
        }
    }
}
