package com.frictionblocker.blocker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED ||
            !BlockerPreferences(context).enabled || !BlockerPermissions.ready(context)) return

        try {
            context.startForegroundService(Intent(context, AppMonitorService::class.java))
        } catch (error: IllegalStateException) {
            Log.w("AppBlocker", "Android blocked monitoring startup at boot", error)
        } catch (error: SecurityException) {
            Log.w("AppBlocker", "Monitoring permissions changed during startup", error)
        }
    }
}
