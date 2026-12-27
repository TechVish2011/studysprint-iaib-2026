package com.studysprint.focus

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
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
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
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
      Toast.makeText(this, "Focus Shield blocked $blockedApp", Toast.LENGTH_SHORT).show()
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
    if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
      WebViewCompat.addWebMessageListener(webView, "StudySprintSprints", setOf("https://$APP_HOST")) { _, message, origin, mainFrame, reply ->
        if (!mainFrame || origin.toString().trimEnd('/') != "https://$APP_HOST") return@addWebMessageListener
        val command = runCatching { JSONObject(message.data.orEmpty()) }.getOrNull() ?: return@addWebMessageListener
        when (command.optString("action")) {
          "acknowledge" -> {
            val ids = command.optJSONArray("ids") ?: return@addWebMessageListener
            if (ids.length() > 50) return@addWebMessageListener
            FocusSession.acknowledge(this, (0 until ids.length()).map { ids.optString(it) }.toSet())
          }
          "list" -> Unit
          else -> return@addWebMessageListener
        }
        reply.postMessage(FocusSession.pending(this).toString())
      }
    }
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
      Toast.makeText(this, "Focus Shield blocked $blocked — stay locked in!", Toast.LENGTH_SHORT).show()
    }
  }

  private fun isTrustedPage(url: String): Boolean =
    Uri.parse(url).let { it.scheme == "https" && it.host == APP_HOST }

  private fun showOfflinePage() {
    val html = """
      <!doctype html>
      <html><head><meta name="viewport" content="width=device-width, initial-scale=1">
      <style>body{font:16px sans-serif;max-width:34rem;margin:15vh auto;padding:24px;color:#172033}
      a{display:inline-block;margin-top:12px;padding:12px 18px;background:#4f46e5;color:white;
      border-radius:8px;text-decoration:none}</style></head>
      <body><h1>You’re offline</h1><p>StudySprint could not reach the service. Check your connection and try again.</p>
      <a href="$APP_URL">Try again</a></body></html>
    """.trimIndent()
    webView.loadDataWithBaseURL("https://$APP_HOST/", html, "text/html", "UTF-8", null)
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
    @JavascriptInterface
    fun isAccessibilityEnabled(): Boolean = FocusSession.hasPermission(activity)

    @JavascriptInterface
    fun startFocusShield(packagesJson: String, durationMinutes: Int): Boolean {
      val started = runCatching {
        val packages = JSONArray(packagesJson)
        val selected = (0 until packages.length()).map { packages.optString(it).trim() }.filter { it.isNotEmpty() }.toSet()
        selected.isNotEmpty() && FocusSession.start(activity, durationMinutes, selected, fromWeb = true)
      }.getOrDefault(false)
      if (!started) activity.runOnUiThread {
        Toast.makeText(activity, "App blocking did not start. Open the native Focus Shield to check setup.", Toast.LENGTH_LONG).show()
      }
      return started
    }

    @JavascriptInterface
    fun stopFocusShield() = FocusSession.stop(activity, webOnly = true)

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
