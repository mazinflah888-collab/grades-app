package com.mazin.gradebook.pro;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

public class MainActivity extends BridgeActivity {
    public static final String CHANNEL_ID = "gradebook_smart_channel";
    private byte[] pendingBytes;
    private ActivityResultLauncher<Intent> saveLauncher;
    private ValueCallback<Uri[]> filePathCallback;
    private ActivityResultLauncher<Intent> fileChooserLauncher;
    private WebView printHelperWebView;

    public static class SmartReminderReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            SharedPreferences prefs = context.getSharedPreferences("gb_smart_prefs", Context.MODE_PRIVATE);
            long lastOpen = prefs.getLong("last_open_time", 0);
            long lastNotified = prefs.getLong("last_reminder_time", 0);
            long now = System.currentTimeMillis();

            if ((now - lastOpen) > 48L * 3600 * 1000 && (now - lastNotified) > 24L * 3600 * 1000) {
                prefs.edit().putLong("last_reminder_time", now).apply();
                showSystemNotification(
                    context,
                    "تذكير سجل الدرجات الذكي",
                    "مر يومان على آخر تحديث للسجل؛ تذكّر مراجعة درجات الطلبة وحفظ نسخة احتياطية."
                );
            }
        }
    }

    public static void showSystemNotification(Context context, String title, String body) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "تنبيهات سجل الدرجات الذكية",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                channel.setDescription("تنبيهات مهمة وذكية لسجل الدرجات بدون إزعاج");
                NotificationManager manager = context.getSystemService(NotificationManager.class);
                if (manager != null) manager.createNotificationChannel(channel);
            }

            Intent intent = new Intent(context, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pendingIntent = PendingIntent.getActivity(
                context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(context.getApplicationInfo().icon)
                .setContentTitle(title != null && !title.isEmpty() ? title : "Grade Book")
                .setContentText(body != null ? body : "")
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body != null ? body : ""))
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(pendingIntent);

            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(Math.abs((title + body).hashCode()), builder.build());
            }
        } catch (Exception ignored) {}
    }

    private void scheduleSmartBackgroundCheck() {
        try {
            getSharedPreferences("gb_smart_prefs", Context.MODE_PRIVATE)
                .edit().putLong("last_open_time", System.currentTimeMillis()).apply();

            AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
            Intent intent = new Intent(this, SmartReminderReceiver.class);
            PendingIntent pi = PendingIntent.getBroadcast(
                this, 707, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Calendar cal = Calendar.getInstance();
            cal.set(Calendar.HOUR_OF_DAY, 20);
            cal.set(Calendar.MINUTE, 0);
            cal.set(Calendar.SECOND, 0);
            if (cal.getTimeInMillis() <= System.currentTimeMillis()) {
                cal.add(Calendar.DAY_OF_YEAR, 1);
            }

            if (am != null) {
                am.setInexactRepeating(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), AlarmManager.INTERVAL_DAY, pi);
            }
        } catch (Exception ignored) {}
    }

    private void requestAppPermissions() {
        List<String> perms = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            perms.add(Manifest.permission.RECORD_AUDIO);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                perms.add(Manifest.permission.POST_NOTIFICATIONS);
            }
        }
        if (!perms.isEmpty()) {
            ActivityCompat.requestPermissions(this, perms.toArray(new String[0]), 205);
        }
    }

    private void applySystemBarStyle() {
        Window window = getWindow();
        if (window == null) return;
        WindowCompat.setDecorFitsSystemWindows(window, true);
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

        int statusBgColor = Color.parseColor("#f8fafc");
        int navLightColor = Color.parseColor("#f1f3f5");
        window.getDecorView().setBackgroundColor(statusBgColor);
        window.setStatusBarColor(statusBgColor);
        window.setNavigationBarColor(navLightColor);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.setNavigationBarDividerColor(Color.parseColor("#e2e8f0"));
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(false);
        }

        View decorView = window.getDecorView();
        WindowInsetsControllerCompat insetsController = WindowCompat.getInsetsController(window, decorView);
        if (insetsController != null) {
            insetsController.setAppearanceLightStatusBars(true);
            insetsController.setAppearanceLightNavigationBars(true);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                controller.setSystemBarsAppearance(
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                );
            }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            int flags = decorView.getSystemUiVisibility();
            flags &= ~View.SYSTEM_UI_FLAG_LOW_PROFILE;
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            decorView.setSystemUiVisibility(flags);
        }
    }
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applySystemBarStyle();
        requestAppPermissions();
        scheduleSmartBackgroundCheck();

        View rootView = findViewById(android.R.id.content);
        if (rootView != null) {
            ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, insets) -> {
                Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
                v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom);
                return insets;
            });
        }

        saveLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), res -> {
            if (res.getResultCode() == Activity.RESULT_OK && res.getData() != null && res.getData().getData() != null && pendingBytes != null) {
                try (OutputStream os = getContentResolver().openOutputStream(res.getData().getData())) {
                    if (os != null) os.write(pendingBytes);
                    Toast.makeText(this, "تم حفظ الملف بنجاح", Toast.LENGTH_SHORT).show();
                } catch (Exception ignored) {}
            }
            pendingBytes = null;
        });

        fileChooserLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), res -> {
            if (filePathCallback == null) return;
            Uri[] r = (res.getResultCode() == Activity.RESULT_OK && res.getData() != null && res.getData().getData() != null)
                ? new Uri[]{ res.getData().getData() } : null;
            filePathCallback.onReceiveValue(r);
            filePathCallback = null;
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null && getBridge().getWebView().canGoBack()) {
                    getBridge().getWebView().goBack();
                } else {
                    moveTaskToBack(true);
                }
            }
        });
    }

    @Override
    public void onPause() {
        super.onPause();
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView w = getBridge().getWebView();
            w.onPause();
            w.pauseTimers();
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        applySystemBarStyle();
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView w = getBridge().getWebView();
            w.onResume();
            w.resumeTimers();
        }
    }

    @Override
    public void onStart() {
        super.onStart();
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView w = getBridge().getWebView();
        w.setBackgroundColor(Color.parseColor("#f8fafc"));
        WebSettings settings = w.getSettings();
        settings.setTextZoom(100);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
        w.addJavascriptInterface(new AndroidProBridge(this, w), "AndroidPro");
        w.setWebChromeClient(new BridgeWebChromeClient(getBridge()) {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> request.grant(request.getResources()));
            }
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams pr) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                fileChooserLauncher.launch(Intent.createChooser(i, "اختر ملف"));
                return true;
            }
        });
    }

    public class AndroidProBridge {
        private final Activity activity;
        private final WebView webView;

        public AndroidProBridge(Activity activity, WebView webView) {
            this.activity = activity;
            this.webView = webView;
        }

        @JavascriptInterface
        public void sendNotification(String title, String body) {
            activity.runOnUiThread(() -> {
                SharedPreferences prefs = activity.getSharedPreferences("gb_smart_prefs", Context.MODE_PRIVATE);
                String key = "notif_" + (title + body).hashCode();
                long lastSent = prefs.getLong(key, 0);
                long now = System.currentTimeMillis();
                if ((now - lastSent) > 12L * 3600 * 1000) {
                    prefs.edit().putLong(key, now).apply();
                    showSystemNotification(activity, title, body);
                }
            });
        }

        @JavascriptInterface
        public void printHtml(final String htmlContent, final boolean isLandscape) {
            activity.runOnUiThread(() -> {
                try {
                    WebView pw = new WebView(activity);
                    pw.getSettings().setJavaScriptEnabled(false);
                    pw.setWebViewClient(new WebViewClient() {
                        @Override
                        public void onPageFinished(WebView view, String url) {
                            try {
                                PrintManager pm = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                                if (pm != null) {
                                    PrintDocumentAdapter adapter = view.createPrintDocumentAdapter("GradeBook");
                                    PrintAttributes.Builder b = new PrintAttributes.Builder();
                                    b.setMediaSize(isLandscape ? PrintAttributes.MediaSize.ISO_A4.asLandscape() : PrintAttributes.MediaSize.ISO_A4.asPortrait());
                                    b.setMinMargins(PrintAttributes.Margins.NO_MARGINS);
                                    b.setResolution(new PrintAttributes.Resolution("pdf", "pdf", 300, 300));
                                    pm.print("GradeBook", adapter, b.build());
                                }
                            } catch (Exception ignored) {}
                        }
                    });
                    pw.loadDataWithBaseURL("http://localhost/", htmlContent, "text/html", "UTF-8", null);
                    printHelperWebView = pw;
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void printPage(final boolean isLandscape) {
            activity.runOnUiThread(() -> {
                try {
                    PrintManager pm = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                    if (pm != null) {
                        PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter("GradeBook");
                        PrintAttributes.Builder b = new PrintAttributes.Builder();
                        b.setMediaSize(isLandscape ? PrintAttributes.MediaSize.ISO_A4.asLandscape() : PrintAttributes.MediaSize.ISO_A4.asPortrait());
                        b.setMinMargins(PrintAttributes.Margins.NO_MARGINS);
                        b.setResolution(new PrintAttributes.Resolution("pdf", "pdf", 300, 300));
                        pm.print("GradeBook", adapter, b.build());
                    }
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void saveFile(String data, String name) {
            activity.runOnUiThread(() -> {
                try {
                    pendingBytes = data.contains(",") ? Base64.decode(data.substring(data.indexOf(",") + 1), Base64.DEFAULT) : data.getBytes(StandardCharsets.UTF_8);
                    String fn = (name != null && name.contains(".")) ? name : ("GradeBook_" + System.currentTimeMillis() + ".xlsx");
                    String mime = "*/*";
                    if (fn.endsWith(".xlsx")) mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
                    else if (fn.endsWith(".pdf")) mime = "application/pdf";
                    else if (fn.endsWith(".json")) mime = "application/json";
                    else if (fn.endsWith(".csv")) mime = "text/csv";
                    else if (fn.endsWith(".png")) mime = "image/png";
                    else if (fn.endsWith(".jpg") || fn.endsWith(".jpeg")) mime = "image/jpeg";

                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType(mime);
                    i.putExtra(Intent.EXTRA_TITLE, fn);
                    saveLauncher.launch(i);
                } catch (Exception ignored) {}
            });
        }
    }
}
