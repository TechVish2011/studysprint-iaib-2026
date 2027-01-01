package com.studysprint.focus

import android.accessibilityservice.AccessibilityServiceInfo
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import android.webkit.JavascriptInterface
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialException
import androidx.lifecycle.lifecycleScope
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

private const val APP_URL = "https://studysprint-os.vercel.app/?skipIntro=1"
private const val APP_HOST = "studysprint-os.vercel.app"

class MainActivity : AppCompatActivity() {

  private lateinit var webView: WebView
  private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
  private val fileChooserLauncher =
    registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
      val callback = fileChooserCallback
      fileChooserCallback = null
      if (result.resultCode == RESULT_OK && result.data != null) {
        val dataUri = result.data?.data
        val uris = if (dataUri != null) arrayOf(dataUri) else WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        callback?.onReceiveValue(uris)
      } else {
        callback?.onReceiveValue(null)
      }
    }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    val blockedApp = intent.getStringExtra("blocked_app")
    if (!blockedApp.isNullOrBlank()) {
      val blockedCount = intent.getIntExtra("blocked_count", 1)
      Toast.makeText(
        this,
        "Focus Shield blocked $blockedApp (#$blockedCount) — stay locked in!",
        Toast.LENGTH_SHORT
      ).show()
      dispatchAppBlocked(blockedApp, blockedCount)
    }
  }

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    webView = WebView(this)
    setContentView(webView)

    webView.settings.apply {
      javaScriptEnabled = true
      domStorageEnabled = true
      databaseEnabled = true
      safeBrowsingEnabled = true
      allowFileAccess = false
      allowContentAccess = false
      javaScriptCanOpenWindowsAutomatically = false
      setSupportMultipleWindows(false)
      mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
    }
    webView.webViewClient = object : WebViewClient() {
      override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val uri = request.url
        if (uri.scheme == "https" && uri.host == APP_HOST) return false
        if (uri.scheme == "http" || uri.scheme == "https") {
          startActivity(Intent(Intent.ACTION_VIEW, uri))
        }
        return true
      }

      override fun onReceivedError(
        view: WebView,
        request: WebResourceRequest,
        error: WebResourceError
      ) {
        super.onReceivedError(view, request, error)
        if (request.isForMainFrame) showOfflinePage()
      }
    }
    webView.webChromeClient = object : WebChromeClient() {
      override fun onShowFileChooser(
        view: WebView,
        callback: ValueCallback<Array<Uri>>,
        params: FileChooserParams
      ): Boolean {
        fileChooserCallback?.onReceiveValue(null)
        fileChooserCallback = callback
        return try {
          val intent = params.createIntent()
          fileChooserLauncher.launch(intent)
          true
        } catch (_: Exception) {
          fileChooserCallback = null
          false
        }
      }
      override fun onJsAlert(view: WebView, url: String, message: String, result: JsResult): Boolean {
        if (!isTrustedPage(url)) {
          result.cancel()
          return true
        }
        AlertDialog.Builder(this@MainActivity)
          .setMessage(message)
          .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
          .setOnCancelListener { result.cancel() }
          .show()
        return true
      }

      override fun onJsConfirm(
        view: WebView,
        url: String,
        message: String,
        result: JsResult
      ): Boolean {
        if (!isTrustedPage(url)) {
          result.cancel()
          return true
        }
        AlertDialog.Builder(this@MainActivity)
          .setMessage(message)
          .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
          .setNegativeButton(android.R.string.cancel) { _, _ -> result.cancel() }
          .setOnCancelListener { result.cancel() }
          .show()
        return true
      }

      override fun onJsPrompt(
        view: WebView,
        url: String,
        message: String,
        defaultValue: String,
        result: JsPromptResult
      ): Boolean {
        if (!isTrustedPage(url)) {
          result.cancel()
          return true
        }
        val input = EditText(this@MainActivity).apply { setText(defaultValue) }
        AlertDialog.Builder(this@MainActivity)
          .setMessage(message)
          .setView(input)
          .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm(input.text.toString()) }
          .setNegativeButton(android.R.string.cancel) { _, _ -> result.cancel() }
          .setOnCancelListener { result.cancel() }
          .show()
        return true
      }
    }
    webView.addJavascriptInterface(FocusBridge(this), "StudySprintAndroid")
    webView.loadUrl(APP_URL)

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
      val blockedCount = intent.getIntExtra("blocked_count", 1)
      Toast.makeText(this, "Focus Shield blocked $blocked — stay locked in!", Toast.LENGTH_SHORT).show()
      webView.postDelayed({ dispatchAppBlocked(blocked, blockedCount) }, 800L)
    }
  }

  private fun isTrustedPage(url: String): Boolean =
    Uri.parse(url).let { it.scheme == "https" && it.host == APP_HOST }

  private fun showOfflinePage() {
    val html = """
      <!doctype html>
      <html><head><meta name="viewport" content="width=device-width, initial-scale=1">
      <style>body{font:16px sans-serif;max-width:34rem;margin:15vh auto;padding:24px;color:#172033}
      a{display:inline-block;margin-top:12px;padding:12px 18px;background:#2563eb;color:white;
      border-radius:8px;text-decoration:none}</style></head>
      <body><h1>You’re offline</h1><p>StudySprint could not reach the service. Check your connection and try again.</p>
      <a href="$APP_URL">Try again</a></body></html>
    """.trimIndent()
    webView.loadDataWithBaseURL("https://$APP_HOST/", html, "text/html", "UTF-8", null)
  }

  private fun isFocusAccessibilityEnabled(): Boolean {
    val manager = getSystemService(Context.ACCESSIBILITY_SERVICE) as AccessibilityManager
    return manager.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
      .any { service -> service.id?.startsWith("$packageName/") == true }
  }

  private fun showAccessibilityDisclosure() {
    AlertDialog.Builder(this)
      .setTitle("About StudySprint Focus Shield")
      .setMessage(
        "StudySprint uses Android Accessibility to detect when an app you selected for blocking " +
          "comes to the foreground during an active focus session. It checks app names only; it " +
          "does not read screen text, messages, or passwords. Your selected apps and session " +
          "timer are stored on this device. You can turn the permission off in Android Settings."
      )
      .setNegativeButton("Not now", null)
      .setPositiveButton("Continue") { _, _ ->
        startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
      }
      .show()
  }

  private fun startNativeGoogleSignIn() {
    val serverClientId = getString(R.string.google_web_client_id)
    if (serverClientId.isBlank()) {
      dispatchGoogleCredential(error = "Android Google sign-in needs the Firebase web client ID.")
      return
    }

    lifecycleScope.launch {
      try {
        val googleOption = GetGoogleIdOption.Builder()
          .setFilterByAuthorizedAccounts(false)
          .setServerClientId(serverClientId)
          .setAutoSelectEnabled(false)
          .build()
        val request = GetCredentialRequest.Builder()
          .addCredentialOption(googleOption)
          .build()
        val result = CredentialManager.create(this@MainActivity).getCredential(this@MainActivity, request)
        val credential = result.credential
        if (
          credential is CustomCredential &&
          credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
        ) {
          val googleCredential = GoogleIdTokenCredential.createFrom(credential.data)
          dispatchGoogleCredential(credential = googleCredential.idToken)
        } else {
          dispatchGoogleCredential(error = "Google did not return a supported sign-in credential.")
        }
      } catch (error: GetCredentialException) {
        dispatchGoogleCredential(error = "Google sign-in was cancelled or could not be completed.")
      } catch (error: Exception) {
        dispatchGoogleCredential(error = "Google sign-in failed. Check the Android OAuth configuration.")
      }
    }
  }

  private fun dispatchAppBlocked(pkg: String, blockedCount: Int) {
    runOnUiThread {
      val detail = JSONObject().apply {
        put("packageName", pkg)
        put("blockedCount", blockedCount)
      }
      webView.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent('studysprint-app-blocked',{detail:$detail}));",
        null
      )
    }
  }

  private fun dispatchGoogleCredential(credential: String? = null, error: String? = null) {
    runOnUiThread {
      val detail = JSONObject().apply {
        if (credential != null) put("credential", credential)
        if (error != null) put("error", error)
      }
      webView.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent('studysprint-google-credential',{detail:$detail}));",
        null
      )
    }
  }

  class FocusBridge(private val activity: MainActivity) {
    private val packageRegex = Regex("^[a-zA-Z][a-zA-Z0-9_]*(\\.[a-zA-Z0-9_]+)+$")

    @JavascriptInterface
    fun isAccessibilityEnabled(): Boolean = activity.isFocusAccessibilityEnabled()

    @JavascriptInterface
    fun getShieldStatus(): String {
      val prefs = activity.getSharedPreferences("studysprint_focus", Context.MODE_PRIVATE)
      val endEpochMs = prefs.getLong("end_epoch_ms", 0L)
      val now = System.currentTimeMillis()
      val active = prefs.getBoolean("shield_active", false) && endEpochMs > now
      val remainingSec = if (active) ((endEpochMs - now) / 1000L).coerceAtLeast(0L) else 0L
      if (!active && prefs.getBoolean("shield_active", false)) {
        prefs.edit().putBoolean("shield_active", false).apply()
      }
      return JSONObject().apply {
        put("accessibilityEnabled", activity.isFocusAccessibilityEnabled())
        put("active", active)
        put("remainingSec", remainingSec)
        put("blockedCount", prefs.getInt("blocked_count", 0))
      }.toString()
    }

    @JavascriptInterface
    fun startFocusShield(packagesJson: String, durationMinutes: Int): Boolean {
      if (durationMinutes !in 1..240 || !activity.isFocusAccessibilityEnabled()) return false
      return try {
        val arr = JSONArray(packagesJson)
        val set = HashSet<String>()
        for (i in 0 until arr.length()) {
          val pkg = arr.optString(i).trim()
          if (pkg.length <= 255 && packageRegex.matches(pkg)) {
            set.add(pkg)
          }
        }
        activity.getSharedPreferences("studysprint_focus", Context.MODE_PRIVATE)
          .edit()
          .putBoolean("shield_active", true)
          .putLong("end_epoch_ms", System.currentTimeMillis() + durationMinutes * 60_000L)
          .putInt("blocked_count", 0)
          .putStringSet("blocked_packages", HashSet(set))
          .commit()
      } catch (_: Exception) {
        false
      }
    }

    @JavascriptInterface
    fun stopFocusShield() {
      activity.getSharedPreferences("studysprint_focus", Context.MODE_PRIVATE)
        .edit()
        .putBoolean("shield_active", false)
        .putLong("end_epoch_ms", 0L)
        .apply()
    }

    @JavascriptInterface
    fun openAccessibilitySettings() {
      activity.runOnUiThread { activity.showAccessibilityDisclosure() }
    }

    @JavascriptInterface
    fun startGoogleSignIn() {
      activity.runOnUiThread { activity.startNativeGoogleSignIn() }
    }
  }
}
