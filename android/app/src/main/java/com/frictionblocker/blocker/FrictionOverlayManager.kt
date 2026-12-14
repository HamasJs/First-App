package com.frictionblocker.blocker

import android.animation.ObjectAnimator
import android.animation.PropertyValuesHolder
import android.animation.ValueAnimator
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.CountDownTimer
import android.provider.Settings
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

internal class FrictionOverlayManager(private val context: Context) {
    private val windows = context.getSystemService(WindowManager::class.java)
    private var root: View? = null
    private var timer: CountDownTimer? = null
    private var animation: ObjectAnimator? = null

    private fun dp(value: Int) = (value * context.resources.displayMetrics.density).toInt()

    fun show(app: String, seconds: Int, minutes: Int, onClose: () -> Boolean, onContinue: () -> Unit) {
        dismiss()
        if (!Settings.canDrawOverlays(context)) return

        val stage = Color.rgb(36, 21, 76)
        val highlight = Color.rgb(255, 171, 154)
        val paper = Color.rgb(247, 240, 255)
        val disabled = Color.rgb(143, 124, 184)
        val content = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(24), dp(32), dp(24), dp(32))
        }
        val page = ScrollView(context).apply {
            isFillViewport = true
            setBackgroundColor(stage)
            addView(content)
        }
        fun label(value: String, size: Float) = TextView(context).apply {
            text = value
            textSize = size
            gravity = Gravity.CENTER
            setTextColor(paper)
            setPadding(0, dp(12), 0, dp(12))
        }
        content.addView(label("Take a breath", 38f).apply {
            typeface = Typeface.create("sans-serif", Typeface.BOLD)
        })
        val circle = label("$seconds", 28f).apply {
            setTextColor(highlight)
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.rgb(60, 36, 108))
                setStroke(dp(2), highlight)
            }
        }
        content.addView(circle, LinearLayout.LayoutParams(dp(124), dp(124)).apply {
            topMargin = dp(24)
            bottomMargin = dp(24)
        })
        val prompt = label("Why are you opening $app?", 22f)
        content.addView(prompt)
        fun button(title: String, primary: Boolean) = Button(context).apply {
            text = title
            isAllCaps = false
            textSize = 16f
            minHeight = dp(52)
            minimumHeight = dp(52)
            setTextColor(if (primary) stage else paper)
            val pill = GradientDrawable().apply {
                cornerRadius = dp(26).toFloat()
                if (primary) {
                    setColor(ColorStateList(
                        arrayOf(intArrayOf(-android.R.attr.state_enabled), intArrayOf()),
                        intArrayOf(disabled, highlight)
                    ))
                } else {
                    setColor(stage)
                    setStroke(dp(1), disabled)
                }
            }
            background = RippleDrawable(ColorStateList.valueOf(0x22FFFFFF), pill, null)
        }
        content.addView(button("Close app", primary = false).apply {
            setOnClickListener {
                if (onClose()) dismiss() else prompt.text = "Couldn’t open the Home screen. Try again."
            }
        }, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(16) })
        val proceed = button("Continue for $minutes min", primary = true).apply {
            isEnabled = false
            setOnClickListener {
                onContinue()
                dismiss()
            }
        }
        content.addView(proceed, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(10) })

        try {
            windows.addView(page, WindowManager.LayoutParams(
                -1, -1, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                0, PixelFormat.OPAQUE
            ))
        } catch (error: RuntimeException) {
            Log.w("AppBlocker", "Unable to attach the pause overlay", error)
            return
        }
        root = page
        animation = ObjectAnimator.ofPropertyValuesHolder(
            circle,
            PropertyValuesHolder.ofFloat(View.SCALE_X, 0.87f, 1f),
            PropertyValuesHolder.ofFloat(View.SCALE_Y, 0.87f, 1f)
        ).apply {
            duration = 2500
            repeatCount = ValueAnimator.INFINITE
            repeatMode = ValueAnimator.REVERSE
            start()
        }
        timer = object : CountDownTimer(seconds * 1000L, 100L) {
            override fun onTick(remaining: Long) {
                circle.text = ((remaining + 999) / 1000).toString()
            }

            override fun onFinish() {
                circle.text = "Ready"
                animation?.cancel()
                proceed.isEnabled = true
            }
        }.start()
    }

    fun dismiss() {
        timer?.cancel()
        timer = null
        animation?.cancel()
        animation = null
        root?.let { windows.removeViewImmediate(it) }
        root = null
    }
}
