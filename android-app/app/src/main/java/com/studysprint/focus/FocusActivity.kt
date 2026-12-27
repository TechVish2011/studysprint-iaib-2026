package com.studysprint.focus

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import java.util.Locale
import kotlin.math.roundToInt

class FocusActivity : AppCompatActivity() {
  private val background = Color.rgb(11, 19, 33)
  private val panel = Color.rgb(23, 36, 56)
  private val text = Color.rgb(244, 247, 255)
  private val muted = Color.rgb(171, 188, 211)
  private val accent = Color.rgb(131, 242, 190)
  private val handler = Handler(Looper.getMainLooper())
  private var minutes = 25
  private lateinit var timer: TextView
  private lateinit var status: TextView
  private lateinit var shieldStatus: TextView
  private lateinit var notice: TextView
  private lateinit var focusButton: Button
  private lateinit var appsButton: Button
  private lateinit var permissionButton: Button
  private lateinit var syncStatus: TextView
  private lateinit var presets: List<Pair<Int, Button>>
  private var lastBlockedApp: String? = null

  private val tick = object : Runnable {
    override fun run() {
      refresh()
      handler.postDelayed(this, 500)
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    minutes = savedInstanceState?.getInt("minutes", 25) ?: 25
    window.statusBarColor = background
    window.navigationBarColor = background
    intent.getStringExtra("blocked_app")?.let(::rememberBlockedApp)

    val layout = column(22).apply {
      addView(label("STUDYSPRINT  /  OFFLINE FOCUS", 12, accent, true))
      addView(label("Focus Shield", 34, text, true), gap(6))
      addView(label("Start a sprint, silence selected apps, and get back to studying.", 16, muted), gap(6))
      notice = label("", 14, accent)
      addView(notice, gap(12))

      addView(column(18).apply {
        background = rounded(panel, 22)
        status = label("READY TO FOCUS", 12, accent, true).apply { gravity = Gravity.CENTER }
        addView(status)
        timer = label("", 54, text, true).apply {
          gravity = Gravity.CENTER
          typeface = Typeface.MONOSPACE
        }
        addView(timer, gap(8))
        addView(LinearLayout(this@FocusActivity).apply {
          orientation = LinearLayout.HORIZONTAL
          presets = listOf(15, 25, 50).map { duration ->
            duration to button("$duration min") {
              minutes = duration
              refresh()
            }.also { control ->
              addView(control, LinearLayout.LayoutParams(0, dp(48), 1f).apply {
                setMargins(dp(3), 0, dp(3), 0)
              })
            }
          }
        }, gap(8))
        focusButton = button("Start focus", primary = true, action = ::toggleSession)
        addView(focusButton, gap(12))
      }, gap(16))

      addView(column(18).apply {
        background = rounded(panel, 22)
        addView(label("App blocking", 20, text, true))
        shieldStatus = label("", 14, muted)
        addView(shieldStatus, gap(6))
        appsButton = button("Choose apps", action = ::chooseApps)
        addView(appsButton, gap(12))
        permissionButton = button("Set up Android blocking", action = ::showDisclosure)
        addView(permissionButton, gap(8))
      }, gap(16))

      syncStatus = label("", 14, muted)
      addView(syncStatus, gap(16))
      addView(button("Open study workspace (online)") {
        startActivity(Intent(this@FocusActivity, MainActivity::class.java))
      }, gap(8))
    }
    setContentView(ScrollView(this).apply {
      setBackgroundColor(this@FocusActivity.background)
      isFillViewport = true
      addView(layout)
    })
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    intent.getStringExtra("blocked_app")?.let(::rememberBlockedApp)
    refresh()
  }

  override fun onResume() {
    super.onResume()
    tick.run()
  }

  override fun onPause() {
    handler.removeCallbacks(tick)
    super.onPause()
  }

  override fun onSaveInstanceState(outState: Bundle) {
    outState.putInt("minutes", minutes)
    super.onSaveInstanceState(outState)
  }

  private fun refresh() {
    val session = FocusSession.active(this)
    val permitted = FocusSession.hasPermission(this)
    val selectedCount = FocusSession.savedApps(this).size
    val pending = FocusSession.pending(this).length()
    syncStatus.text = when (pending) {
      0 -> "Completed offline sprints can sync to your study account."
      50 -> "50 or more sprints ready to sync in your study workspace."
      else -> "$pending ${if (pending == 1) "sprint" else "sprints"} ready to sync in your study workspace."
    }
    val seconds = session?.let { (it.remainingMs + 999L) / 1000L } ?: minutes * 60L
    timer.text = String.format(Locale.ROOT, "%02d:%02d", seconds / 60, seconds % 60)
    timer.contentDescription = "${seconds / 60} minutes and ${seconds % 60} seconds"
    status.text = if (session == null) "READY TO FOCUS" else "SPRINT IN PROGRESS"
    notice.text = lastBlockedApp?.let { "Blocked $it" }.orEmpty()
    notice.visibility = if (session != null && lastBlockedApp != null) View.VISIBLE else View.GONE
    focusButton.text = if (session != null) "End sprint" else if (permitted && selectedCount > 0) "Start protected sprint" else "Start timer"
    shieldStatus.text = when {
      session != null && session.blockedApps.isEmpty() -> "Timer running. No apps are being blocked."
      session != null && !permitted -> "The timer is running, but Android blocking permission is off."
      session != null -> "Blocking ${session.blockedApps.size} selected apps on this device."
      !permitted -> "Allow Accessibility to block apps, or use the timer without blocking."
      selectedCount == 0 -> "Blocking is ready. Choose apps to block during your sprint."
      else -> "$selectedCount apps selected. Blocking works without internet."
    }
    appsButton.isEnabled = session == null
    permissionButton.visibility = if (permitted) View.GONE else View.VISIBLE
    presets.forEach { (duration, button) ->
      button.isEnabled = session == null
      button.isSelected = minutes == duration
      button.setTextColor(if (minutes == duration) background else text)
      button.background = rounded(if (minutes == duration) accent else Color.rgb(43, 61, 86), 12)
    }
  }

  private fun toggleSession() {
    if (FocusSession.active(this) != null) {
      AlertDialog.Builder(this)
        .setTitle("End this sprint?")
        .setMessage("The timer and app blocking will stop.")
        .setNegativeButton("Keep focusing", null)
        .setPositiveButton("End sprint") { _, _ ->
          FocusSession.stop(this)
          refresh()
        }
        .show()
      return
    }
    lastBlockedApp = null
    val packages = if (FocusSession.hasPermission(this)) FocusSession.savedApps(this) else emptySet()
    if (!FocusSession.start(this, minutes, packages)) {
      AlertDialog.Builder(this)
        .setTitle("Couldn’t start sprint")
        .setMessage("Check your Android blocking permission and app selection, then try again.")
        .setPositiveButton(android.R.string.ok, null)
        .show()
    }
    refresh()
  }

  private fun chooseApps() {
    val apps = FocusSession.availableApps(this)
    if (apps.isEmpty()) {
      AlertDialog.Builder(this).setMessage("No apps are available to block on this device.")
        .setPositiveButton(android.R.string.ok, null).show()
      return
    }
    val saved = FocusSession.savedApps(this)
    val choices = BooleanArray(apps.size) { apps[it].packageName in saved }
    AlertDialog.Builder(this)
      .setTitle("Choose distracting apps")
      .setMultiChoiceItems(apps.map { it.label }.toTypedArray(), choices) { _, index, checked ->
        choices[index] = checked
      }
      .setNegativeButton(android.R.string.cancel, null)
      .setPositiveButton("Save apps") { _, _ ->
        FocusSession.saveApps(this, apps.filterIndexed { index, _ -> choices[index] }.map { it.packageName }.toSet())
        refresh()
      }
      .show()
  }

  private fun showDisclosure() {
    AlertDialog.Builder(this)
      .setTitle("Allow Focus Shield to block apps")
      .setMessage("During a protected sprint, Android Accessibility lets StudySprint detect when you open an app you selected and send you back to Focus Shield. StudySprint checks app identifiers only, not screen content. This information stays on this device. You can turn this off in Android Settings.")
      .setNegativeButton("Not now", null)
      .setPositiveButton("Open Android Settings") { _, _ ->
        startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
      }
      .show()
  }

  private fun rememberBlockedApp(packageName: String) {
    lastBlockedApp = FocusSession.availableApps(this).firstOrNull { it.packageName == packageName }?.label
  }

  private fun dp(value: Int) = (value * resources.displayMetrics.density).roundToInt()

  private fun gap(top: Int) = LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(top) }

  private fun rounded(color: Int, corner: Int) = GradientDrawable().apply {
    setColor(color)
    cornerRadius = dp(corner).toFloat()
  }

  private fun column(padding: Int) = LinearLayout(this).apply {
    orientation = LinearLayout.VERTICAL
    val inset = dp(padding)
    setPadding(inset, inset, inset, inset)
  }

  private fun label(value: String, size: Int, color: Int, bold: Boolean = false) = TextView(this).apply {
    text = value
    textSize = size.toFloat()
    setTextColor(color)
    if (bold) setTypeface(typeface, Typeface.BOLD)
  }

  private fun button(title: String, primary: Boolean = false, action: () -> Unit) = Button(this).apply {
    text = title
    textSize = 14f
    isAllCaps = false
    minimumHeight = dp(48)
    setTextColor(if (primary) this@FocusActivity.background else this@FocusActivity.text)
    background = rounded(if (primary) accent else Color.rgb(43, 61, 86), 12)
    setOnClickListener { action() }
  }
}
