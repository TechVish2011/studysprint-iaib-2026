package com.studysprint.focus

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONArray

class MainActivity : AppCompatActivity() {

  private lateinit var webView: WebView

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    webView = WebView(this)
    setContentView(webView)

    webView.settings.apply {
      javaScriptEnabled = true
      domStorageEnabled = true
      databaseEnabled = true
      mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
    }
    webView.webViewClient = WebViewClient()
    webView.webChromeClient = WebChromeClient()
    webView.addJavascriptInterface(FocusBridge(this), "StudySprintAndroid")
    webView.loadUrl("https://studysprint-os.vercel.app/?skipIntro=1")

    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        if (webView.canGoBack()) {
          webView.goBack()
        } else {
          isEnabled = false
          onBackPressedDispatcher.onBackPressed()
        }
      }
    })

    intent.getStringExtra("blocked_app")?.let { blocked ->
      Toast.makeText(this, "Focus Shield blocked $blocked — stay locked in!", Toast.LENGTH_SHORT).show()
    }
  }

  class FocusBridge(private val context: Context) {
    @JavascriptInterface
    fun startFocusShield(packagesJson: String, durationMinutes: Int) {
      val arr = JSONArray(packagesJson)
      val set = mutableSetOf<String>()
      for (i in 0 until arr.length()) {
        set.add(arr.getString(i))
      }
      val endMs = System.currentTimeMillis() + durationMinutes * 60_000L
      context.getSharedPreferences("studysprint_focus", Context.MODE_PRIVATE)
        .edit()
        .putBoolean("shield_active", true)
        .putLong("end_epoch_ms", endMs)
        .putStringSet("blocked_packages", set)
        .apply()
    }

    @JavascriptInterface
    fun stopFocusShield() {
      context.getSharedPreferences("studysprint_focus", Context.MODE_PRIVATE)
        .edit()
        .putBoolean("shield_active", false)
        .apply()
    }

    @JavascriptInterface
    fun openAccessibilitySettings() {
      val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
    }
  }
}
