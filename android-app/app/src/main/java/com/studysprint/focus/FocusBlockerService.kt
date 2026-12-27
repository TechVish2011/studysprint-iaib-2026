package com.studysprint.focus

import android.accessibilityservice.AccessibilityService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.provider.Settings
import android.telecom.TelecomManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityManager

internal object FocusSession {
  data class State(val remainingMs: Long, val blockedApps: Set<String>, val fromWeb: Boolean)
  data class App(val packageName: String, val label: String)

  private fun prefs(context: Context) = context.getSharedPreferences("studysprint_focus", Context.MODE_PRIVATE)
  private fun bootCount(context: Context) = Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, -1)

  fun hasPermission(context: Context): Boolean {
    val manager = context.getSystemService(AccessibilityManager::class.java) ?: return false
    val component = ComponentName(context, FocusBlockerService::class.java)
    return manager.getEnabledAccessibilityServiceList(android.accessibilityservice.AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
      .any { ComponentName.unflattenFromString(it.id.orEmpty()) == component }
  }

  fun availableApps(context: Context): List<App> {
    val manager = context.packageManager
    val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val homes = manager.queryIntentActivities(homeIntent, 0).map { it.activityInfo.packageName }.toSet()
    val dialer = context.getSystemService(TelecomManager::class.java)?.defaultDialerPackage
    val excluded = homes + setOf(context.packageName, "com.android.settings", "com.android.systemui", dialer)
    val launchIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    return manager.queryIntentActivities(launchIntent, 0)
      .filterNot { it.activityInfo.packageName in excluded }
      .map { App(it.activityInfo.packageName, it.loadLabel(manager).toString()) }
      .distinctBy { it.packageName }
      .sortedWith(compareBy(String.CASE_INSENSITIVE_ORDER) { it.label })
  }

  fun savedApps(context: Context) = prefs(context).getStringSet("native_selected_apps", emptySet()).orEmpty().toSet()

  fun saveApps(context: Context, packages: Set<String>) {
    prefs(context).edit().putStringSet("native_selected_apps", packages.toSet()).apply()
  }

  @Synchronized
  fun active(context: Context): State? {
    val prefs = prefs(context)
    if (!prefs.getBoolean("shield_active", false)) return null
    val boot = bootCount(context)
    val sameBoot = boot != -1 && boot == prefs.getInt("boot_count", -1)
    val remaining = prefs.getLong("end_elapsed_ms", 0) - SystemClock.elapsedRealtime()
    if (!sameBoot || remaining <= 0) {
      stop(context)
      return null
    }
    return State(remaining, prefs.getStringSet("blocked_packages", emptySet()).orEmpty().toSet(), prefs.getBoolean("from_web", false))
  }

  @Synchronized
  fun start(context: Context, minutes: Int, packages: Set<String>, fromWeb: Boolean = false): Boolean {
    if (minutes !in 1..240 || active(context) != null) return false
    val boot = bootCount(context)
    if (boot == -1) return false
    val selected = availableApps(context).map { it.packageName }.toSet().intersect(packages)
    if (packages.isNotEmpty() && (selected.isEmpty() || !hasPermission(context))) return false
    return prefs(context).edit()
      .putBoolean("shield_active", true)
      .putLong("end_elapsed_ms", SystemClock.elapsedRealtime() + minutes * 60_000L)
      .putInt("boot_count", boot)
      .putStringSet("blocked_packages", selected)
      .putBoolean("from_web", fromWeb)
      .commit()
  }

  @Synchronized
  fun stop(context: Context, webOnly: Boolean = false) {
    val prefs = prefs(context)
    if (!webOnly || prefs.getBoolean("from_web", false)) {
      prefs.edit().putBoolean("shield_active", false).apply()
    }
  }
}

class FocusBlockerService : AccessibilityService() {
  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
    val pkg = event.packageName?.toString() ?: return
    val session = FocusSession.active(this) ?: return
    if (pkg == packageName || pkg !in session.blockedApps) return

    performGlobalAction(GLOBAL_ACTION_HOME)
    val destination = if (session.fromWeb) MainActivity::class.java else FocusActivity::class.java
    val intent = Intent(this, destination).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      putExtra("blocked_app", pkg)
    }
    runCatching { startActivity(intent) }
  }

  override fun onInterrupt() = Unit
}
