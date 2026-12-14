package com.frictionblocker.blocker

import android.app.AppOpsManager
import android.content.Context
import android.os.Build
import android.os.Process
import android.provider.Settings
import java.time.LocalDate

internal class BlockerPreferences(context: Context) {
    private val prefs = context.getSharedPreferences("app_blocker", Context.MODE_PRIVATE)

    private val snoozes = context.getSharedPreferences("app_blocker_snoozes", Context.MODE_PRIVATE)

    fun snoozeUntil(packageName: String) = snoozes.getLong("snoozeUntil_$packageName", 0)
    fun snooze(packageName: String, until: Long) {
        snoozes.edit().putLong("snoozeUntil_$packageName", until).apply()
    }

    fun clearSnoozes() { snoozes.edit().clear().apply() }

    var appearance: String
        get() = prefs.getString("appearance", "system") ?: "system"
        set(value) { prefs.edit().putString("appearance", value).apply() }

    var enabled: Boolean
        get() = prefs.getBoolean("enabled", false)
        set(value) { prefs.edit().putBoolean("enabled", value).apply() }

    var blocked: Set<String>
        get() = prefs.getStringSet("blocked", emptySet()).orEmpty()
        set(value) { prefs.edit().putStringSet("blocked", value).apply() }

    val pauseSeconds get() = prefs.getInt("pause", 5)
    val snoozeMinutes get() = prefs.getInt("snooze", 5)

    fun configure(pause: Int, snooze: Int) {
        prefs.edit().putInt("pause", pause).putInt("snooze", snooze).apply()
    }

    @Synchronized
    fun record(exit: Boolean) {
        val date = LocalDate.now().toString()
        val key = if (exit) "exits" else "continues"
        val editor = prefs.edit()
        if (prefs.getString("statsDate", null) != date) {
            editor.putString("statsDate", date).putInt("exits", 0).putInt("continues", 0)
            editor.putInt(key, 1)
        } else {
            editor.putInt(key, prefs.getInt(key, 0) + 1)
        }
        editor.apply()
    }

    fun stats(): Pair<Int, Int> {
        val snapshot = prefs.all
        if (snapshot["statsDate"] != LocalDate.now().toString()) return 0 to 0
        return (snapshot["exits"] as? Int ?: 0) to (snapshot["continues"] as? Int ?: 0)
    }
}

internal object BlockerPermissions {
    @Suppress("DEPRECATION")
    fun usage(context: Context): Boolean {
        val ops = context.getSystemService(AppOpsManager::class.java)
        val op = AppOpsManager.OPSTR_GET_USAGE_STATS
        val mode = if (Build.VERSION.SDK_INT >= 29) {
            ops.unsafeCheckOpNoThrow(op, Process.myUid(), context.packageName)
        } else {
            ops.checkOpNoThrow(op, Process.myUid(), context.packageName)
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    fun ready(context: Context) = usage(context) && Settings.canDrawOverlays(context)
}
