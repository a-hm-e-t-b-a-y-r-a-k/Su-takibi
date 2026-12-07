package com.damla.sutakibi;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final int NOTIFICATION_PERMISSION_REQUEST = 41;
    private WebView webView;
    private int pendingReminderHours;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(244, 251, 248));
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(true);
        webView.addJavascriptInterface(new AppBridge(), "DamlaAndroid");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient());
        setContentView(webView);
        webView.loadUrl("file:///android_asset/index.html");
    }

    private void setReminders(int hours) {
        if (hours <= 0) {
            ReminderReceiver.cancel(this);
            getSharedPreferences("damla-reminders", MODE_PRIVATE).edit().putInt("hours", 0).apply();
            Toast.makeText(this, "Su hatırlatmaları kapatıldı", Toast.LENGTH_SHORT).show();
            return;
        }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            pendingReminderHours = hours;
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_PERMISSION_REQUEST);
            return;
        }
        ReminderReceiver.enable(this, hours);
        Toast.makeText(this, "Su hatırlatmaları açıldı", Toast.LENGTH_SHORT).show();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == NOTIFICATION_PERMISSION_REQUEST) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                ReminderReceiver.enable(this, pendingReminderHours);
                Toast.makeText(this, "Su hatırlatmaları açıldı", Toast.LENGTH_SHORT).show();
            } else {
                getSharedPreferences("damla-reminders", MODE_PRIVATE).edit().putInt("hours", 0).apply();
                Toast.makeText(this, "Hatırlatmalar için bildirim izni gerekli", Toast.LENGTH_LONG).show();
            }
            pendingReminderHours = 0;
        }
    }

    private void updateSystemBars(boolean dark) {
        getWindow().setStatusBarColor(dark ? Color.rgb(16, 27, 26) : Color.rgb(244, 251, 248));
        getWindow().setNavigationBarColor(dark ? Color.rgb(16, 27, 26) : Color.rgb(244, 251, 248));
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    }

    private class AppBridge {
        @JavascriptInterface
        public void setReminders(int hours) { runOnUiThread(() -> MainActivity.this.setReminders(hours)); }
        @JavascriptInterface
        public void setDarkTheme(boolean dark) { runOnUiThread(() -> updateSystemBars(dark)); }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }
}
