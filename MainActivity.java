package com.mazin.gradepro.s26;

import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.content.Context;
import android.text.InputType;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebView;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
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
