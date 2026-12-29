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
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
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
(function() {
  const arNums = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  const toEn = s => (s !== null && s !== undefined) ? String(s).replace(/[٠-٩]/g, d => arNums.indexOf(d)) : '';

  const style = document.createElement('style');
  style.innerHTML = `
    html, body, *, *::before, *::after {
      font-variant-numeric: lining-nums tabular-nums !important;
      font-feature-settings: "locl" 0 !important;
    }
    input[type="number"], input[inputmode="decimal"], .grade-cell {
      direction: ltr !important;
      unicode-bidi: isolate !important;
    }
  `;
  document.head.appendChild(style);

  if (typeof window !== 'undefined') {
    const NativeNotification = function(title, options) {
      const body = (options && options.body) ? options.body : '';
      if (window.AndroidPro && typeof window.AndroidPro.sendNotification === 'function') {
        window.AndroidPro.sendNotification(String(title || 'Grade Book'), String(body));
      }
      this.title = title;
      this.body = body;
      this.close = function() {};
    };
    NativeNotification.permission = 'granted';
    NativeNotification.requestPermission = function(cb) {
      if (typeof cb === 'function') cb('granted');
      return Promise.resolve('granted');
    };
    window.Notification = NativeNotification;
  }

  function cleanTextNodes(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (root.nodeValue && /[٠-٩]/.test(root.nodeValue)) root.nodeValue = toEn(root.nodeValue);
      return;
    }
    if (root.nodeType === 1 && root.tagName !== 'INPUT' && root.tagName !== 'TEXTAREA' && root.tagName !== 'SCRIPT' && root.tagName !== 'STYLE') {
      root.childNodes.forEach(cleanTextNodes);
    }
  }

  new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') cleanTextNodes(m.target);
      else if (m.type === 'childList') m.addedNodes.forEach(cleanTextNodes);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
