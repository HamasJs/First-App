package com.frictionblocker.blocker

import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.IBinder
import android.os.PowerManager
import android.os.SystemClock
import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class AppMonitorService : Service() {
    companion object {
        private const val CHANNEL = "mindful_monitoring"
        @Volatile var running = false
            private set
    }

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private lateinit var prefs: BlockerPreferences
    private lateinit var overlay: FrictionOverlayManager
    private var poller: Job? = null

    private val screen = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (intent.action == Intent.ACTION_SCREEN_OFF) {
                pausePolling()
            } else {
                resumePolling()
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        prefs = BlockerPreferences(this)
        // A screen-off event may have occurred while the service was stopped.
        prefs.clearSnoozes()
        overlay = FrictionOverlayManager(this)
        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_SCREEN_OFF)
            addAction(Intent.ACTION_SCREEN_ON)
            addAction(Intent.ACTION_USER_PRESENT)
        }
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            registerReceiver(screen, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            registerReceiver(screen, filter)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        startForeground(1, notification())
        if (!prefs.enabled || !BlockerPermissions.ready(this)) {
            stopSelf()
            return START_NOT_STICKY
        }
        running = true
        resumePolling()
        return START_STICKY
    }

    private fun notification(): Notification {
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(CHANNEL, "Mindful monitoring", NotificationManager.IMPORTANCE_LOW)
        )
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, com.frictionblocker.MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        return Notification.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("Mindful pauses are active")
            .setContentText("Tap to manage apps and monitoring")
            .setContentIntent(open)
            .setOngoing(true)
            .build()
    }

    private fun pausePolling() {
        poller?.cancel()
        poller = null
        prefs.clearSnoozes()
        overlay.dismiss()
    }

    private fun resumePolling() {
        if (!running || poller?.isActive == true ||
            !getSystemService(PowerManager::class.java).isInteractive ||
            getSystemService(KeyguardManager::class.java).isKeyguardLocked) return

        poller = scope.launch {
            // Include the foreground app after unlock and short event-delivery delays.
            var lastResume = System.currentTimeMillis() - 2_000
            var foreground: String? = null
            var presented: String? = null
            while (isActive) {
                val now = System.currentTimeMillis()
                val detection = withContext(Dispatchers.Default) {
                    try {
                        if (BlockerPermissions.ready(this@AppMonitorService)) resumeEvents(now) else null
                    } catch (error: SecurityException) {
                        Log.w("AppBlocker", "Usage access changed while querying app launches", error)
                        null
                    }
                }
                if (detection == null) {
                    stopSelf()
                    break
                }
                if (lastResume > now + 2_000) lastResume = now - 2_000
                var appChanged = false
                val cutoff = lastResume
                for ((name, time) in detection) {
                    if (time <= cutoff) continue
                    if (name != foreground) appChanged = true
                    foreground = name
                    lastResume = time
                }
                val target = foreground?.takeIf { it in prefs.blocked }
                if (target != presented || appChanged) {
                    overlay.dismiss()
                    presented = target
                    if (target != null && prefs.snoozeUntil(target) <= SystemClock.elapsedRealtime()) {
                        showPause(target) {
                            foreground = null
                            presented = null
                            lastResume = System.currentTimeMillis()
                        }
                    }
                }
                delay(500)
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun resumeEvents(now: Long): List<Pair<String, Long>> {
        val events = getSystemService(UsageStatsManager::class.java).queryEvents(now - 2_000, now)
            ?: return emptyList()
        val event = UsageEvents.Event()
        return buildList {
            while (events.hasNextEvent()) {
                events.getNextEvent(event)
                if (event.eventType == UsageEvents.Event.ACTIVITY_RESUMED) {
                    val name = event.packageName ?: continue
                    add(name to event.timeStamp)
                }
            }
        }
    }

    @Suppress("DEPRECATION")
    private fun showPause(target: String, onExit: () -> Unit) {
        val label = runCatching {
            packageManager.getApplicationLabel(packageManager.getApplicationInfo(target, 0)).toString()
        }.getOrDefault(target)
        val snoozeMinutes = prefs.snoozeMinutes
        overlay.show(label, prefs.pauseSeconds, snoozeMinutes, onClose = {
            try {
                startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                prefs.record(exit = true)
                onExit()
                true
            } catch (error: RuntimeException) {
                Log.w("AppBlocker", "Unable to open the launcher", error)
                false
            }
        }, onContinue = {
            prefs.snooze(target, SystemClock.elapsedRealtime() + snoozeMinutes * 60_000L)
            prefs.record(exit = false)
        })
    }

    override fun onDestroy() {
        running = false
        pausePolling()
        scope.cancel()
        unregisterReceiver(screen)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
