package com.studysprint.focus

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.Intent
import android.view.accessibility.AccessibilityEvent

/**
 * AccessibilityService that monitors foreground app switches while a StudySprint
 * Focus Shield session is active and redirects distracting apps back to StudySprint.
 */
class FocusBlockerService : AccessibilityService() {

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    val pkg = event.packageName?.toString() ?: return
    if (pkg == packageName) return

    val prefs = getSharedPreferences("studysprint_focus", Context.MODE_PRIVATE)
    val shieldActive = prefs.getBoolean("shield_active", false)
    val endEpochMs = prefs.getLong("end_epoch_ms", 0L)
    if (!shieldActive || System.currentTimeMillis() > endEpochMs) {
      if (shieldActive) {
        prefs.edit().putBoolean("shield_active", false).apply()
      }
      return
    }

    val blocked = prefs.getStringSet("blocked_packages", emptySet()) ?: emptySet()
    if (blocked.contains(pkg)) {
      performGlobalAction(GLOBAL_ACTION_HOME)
      val launchIntent = Intent(this, MainActivity::class.java).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
        putExtra("blocked_app", pkg)
      }
      startActivity(launchIntent)
    }
  }

  override fun onInterrupt() {
    // No-op
  }
}
