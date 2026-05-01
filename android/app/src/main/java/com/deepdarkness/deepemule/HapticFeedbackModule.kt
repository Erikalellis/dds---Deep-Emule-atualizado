package com.deepdarkness.deepemule

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class HapticFeedbackModule(private val appContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(appContext) {

  override fun getName(): String = "HapticFeedback"

  @ReactMethod
  fun vibrate(type: String) {
    val vibrator = appContext.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
    if (!vibrator.hasVibrator()) {
      return
    }

    when (type.lowercase()) {
      "click" -> vibrateOneShot(vibrator, 20L, 50)
      "heavy" -> vibrateOneShot(vibrator, 40L, 200)
      "success" -> vibrateWaveform(vibrator, longArrayOf(0, 30, 50, 30))
      "error" -> vibrateWaveform(vibrator, longArrayOf(0, 22, 34, 22))
      else -> vibrateOneShot(vibrator, 14L, 40)
    }
  }

  private fun vibrateOneShot(vibrator: Vibrator, durationMs: Long, amplitude: Int) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      vibrator.vibrate(VibrationEffect.createOneShot(durationMs, amplitude))
    } else {
      @Suppress("DEPRECATION")
      vibrator.vibrate(durationMs)
    }
  }

  private fun vibrateWaveform(vibrator: Vibrator, pattern: LongArray) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1))
    } else {
      @Suppress("DEPRECATION")
      vibrator.vibrate(pattern, -1)
    }
  }
}

