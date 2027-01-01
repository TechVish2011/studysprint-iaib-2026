package com.studysprint.focus

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.Intent
import android.view.accessibility.AccessibilityEvent

/**
 * AccessibilityService that monitors foreground app switches while a StudySprint
 * Focus Shield session is active and redirects distracting apps back to StudySprint.
 *
 * Privacy guarantee: canRetrieveWindowContent="false" — inspects package names only.
 */
class FocusBlockerService : AccessibilityService() {

  private var lastBlockedPkg: String? = null
  private var lastBlockedAtMs: Long = 0L

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null) return
    val eventType = event.eventType
    if (
      eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED &&
      eventType != AccessibilityEvent.TYPE_WINDOWS_CHANGED
    ) {
      return
    }

    val pkg = event.packageName?.toString()?.trim() ?: return
    if (pkg.isEmpty() || pkg == packageName) return

    val prefs = getSharedPreferences("studysprint_focus", Context.MODE_PRIVATE)
    val shieldActive = prefs.getBoolean("shield_active", false)
    val endEpochMs = prefs.getLong("end_epoch_ms", 0L)
    val now = System.currentTimeMillis()

    if (!shieldActive || now >= endEpochMs) {
      if (shieldActive) {
        prefs.edit().putBoolean("shield_active", false).apply()
      }
      return
    }

    val blocked = prefs.getStringSet("blocked_packages", emptySet()) ?: emptySet()
    if (!blocked.contains(pkg)) return

    // 1.2s per-package debounce prevents flicker/redirect loops during rapid window transitions
    if (pkg == lastBlockedPkg && now - lastBlockedAtMs < 1200L) return
    lastBlockedPkg = pkg
    lastBlockedAtMs = now

    val nextCount = prefs.getInt("blocked_count", 0) + 1
    prefs.edit().putInt("blocked_count", nextCount).apply()

    performGlobalAction(GLOBAL_ACTION_HOME)
    try {
      val launchIntent = Intent(this, MainActivity::class.java).apply {
        addFlags(
          Intent.FLAG_ACTIVITY_NEW_TASK or
            Intent.FLAG_ACTIVITY_CLEAR_TOP or
            Intent.FLAG_ACTIVITY_SINGLE_TOP
        )
        putExtra("blocked_app", pkg)
        putExtra("blocked_count", nextCount)
      }
      startActivity(launchIntent)
    } catch (_: Exception) {
      // Home action already redirected user away from the blocked app
    }
  }

  override fun onInterrupt() {
    // No-op
  }
}
