package com.frictionblocker.blocker

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import java.io.File

class AppBlockerModule(private val context: ReactApplicationContext) : NativeAppBlockerSpec(context) {
    companion object { const val NAME = "AppBlocker" }

    private val prefs = BlockerPreferences(context)

    private inline fun resolve(promise: Promise, action: () -> Any?) {
        try {
            promise.resolve(action())
        } catch (error: Exception) {
            promise.reject("APP_BLOCKER", error)
        }
    }

    override fun getAppearance(promise: Promise) = resolve(promise) { prefs.appearance }

    override fun setAppearance(mode: String, promise: Promise) = resolve(promise) {
        require(mode in setOf("system", "light", "dark"))
        prefs.appearance = mode
        null
    }

    override fun getInstalledApps(promise: Promise) = resolve(promise) {
        val manager = context.packageManager
        val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val directory = File(context.cacheDir, "app-icons").apply { mkdirs() }
        val apps = Arguments.createArray()
        @Suppress("DEPRECATION")
        val launchable = manager.queryIntentActivities(launcher, 0)
        launchable.filter { it.activityInfo.packageName != context.packageName }
            .distinctBy { it.activityInfo.packageName }
            .sortedBy { it.loadLabel(manager).toString().lowercase() }
            .forEach { app ->
                val name = app.activityInfo.packageName
                val icon = File(directory, "$name.png")
                val uri = runCatching {
                    val drawable = app.loadIcon(manager)
                    val bitmap = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
                    drawable.setBounds(0, 0, bitmap.width, bitmap.height)
                    drawable.draw(Canvas(bitmap))
                    icon.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
                    Uri.fromFile(icon).toString()
                }.getOrDefault("")
                apps.pushMap(Arguments.createMap().apply {
                    putString("name", app.loadLabel(manager).toString())
                    putString("packageName", name)
                    putString("icon", uri)
                })
            }
        apps
    }

    override fun checkPermissions(promise: Promise) = resolve(promise) {
        Arguments.createMap().apply {
            putBoolean("usage", BlockerPermissions.usage(context))
            putBoolean("overlay", Settings.canDrawOverlays(context))
            putBoolean("notifications", Build.VERSION.SDK_INT < 33 ||
                context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
        }
    }

    override fun openPermissionSettings(type: String, promise: Promise) = resolve(promise) {
        val intent = when (type) {
            "usage" -> Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
            "overlay" -> Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}"))
            "notifications" -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            "battery" -> Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
            else -> error("Unknown settings type")
        }
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        null
    }

    override fun getConfig(promise: Promise) = resolve(promise) {
        Arguments.createMap().apply {
            putArray("blocked", Arguments.fromList(prefs.blocked.toList()))
            putInt("pauseSeconds", prefs.pauseSeconds)
            putInt("snoozeMinutes", prefs.snoozeMinutes)
        }
    }

    override fun setBlockedPackages(packages: ReadableArray, promise: Promise) = resolve(promise) {
        prefs.blocked = (0 until packages.size()).mapNotNull { packages.getString(it) }
            .filter { it.isNotBlank() && it != context.packageName }.toSet()
        null
    }

    override fun updateConfig(pauseSeconds: Double, snoozeMinutes: Double, promise: Promise) = resolve(promise) {
        val options = setOf(5.0, 10.0, 15.0)
        require(pauseSeconds in options && snoozeMinutes in options)
        prefs.configure(pauseSeconds.toInt(), snoozeMinutes.toInt())
        null
    }

    override fun startMonitoringService(promise: Promise) = resolve(promise) {
        check(BlockerPermissions.ready(context)) { "Grant usage access and overlay permission first." }
        prefs.enabled = true
        try {
            context.startForegroundService(Intent(context, AppMonitorService::class.java))
        } catch (error: Exception) {
            prefs.enabled = false
            throw error
        }
        null
    }

    override fun stopMonitoringService(promise: Promise) = resolve(promise) {
        prefs.enabled = false
        context.stopService(Intent(context, AppMonitorService::class.java))
        null
    }

    override fun isServiceRunning(promise: Promise) = resolve(promise) { AppMonitorService.running }

    override fun getDailyStats(promise: Promise) = resolve(promise) {
        val (exits, continues) = prefs.stats()
        Arguments.createMap().apply {
            putInt("exits", exits)
            putInt("continues", continues)
        }
    }
}
