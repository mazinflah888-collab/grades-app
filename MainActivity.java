package com.mazin.gradebook.pro;

import android.content.Context;
import android.graphics.Color;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.parseColor("#f8fafc"));
        getWindow().setNavigationBarColor(Color.parseColor("#f8fafc"));

        View root = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        WebView webView = getBridge().getWebView();
        webView.addJavascriptInterface(new AndroidPrintBridge(this, webView), "AndroidPro");
    }

    public static class AndroidPrintBridge {
        private final Context context;
        private final WebView webView;

        public AndroidPrintBridge(Context context, WebView webView) {
            this.context = context;
            this.webView = webView;
        }

        @JavascriptInterface
        public void printPage(final boolean isLandscape) {
            webView.post(() -> {
                PrintManager printManager = (PrintManager) context.getSystemService(Context.PRINT_SERVICE);
                if (printManager != null) {
                    PrintDocumentAdapter printAdapter = webView.createPrintDocumentAdapter("GradeBook_Sheet");
                    PrintAttributes.Builder builder = new PrintAttributes.Builder();
                    if (isLandscape) {
                        builder.setMediaSize(PrintAttributes.MediaSize.ISO_A4.asLandscape());
                    } else {
                        builder.setMediaSize(PrintAttributes.MediaSize.ISO_A4.asPortrait());
                    }
                    builder.setMinMargins(PrintAttributes.Margins.NO_MARGINS);
                    printManager.print("GradeBook_Document", printAdapter, builder.build());
                }
            });
        }
    }
}
