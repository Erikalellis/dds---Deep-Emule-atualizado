package com.deepdarkness.deepemule

import android.content.Context
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class VisualEffectsModule(private val appContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(appContext) {

  companion object {
    private const val PREFS = "deep_emule_visual_effects"
    private const val KEY_CRT_SHADER = "crt_shader_enabled"

    fun isCrtShaderEnabled(context: Context): Boolean {
      return context
        .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .getBoolean(KEY_CRT_SHADER, false)
    }
  }

  override fun getName(): String = "VisualEffects"

  @ReactMethod
  fun setCrtShaderEnabled(enabled: Boolean) {
    appContext
      .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putBoolean(KEY_CRT_SHADER, enabled)
      .apply()
  }

  @ReactMethod
  fun getCrtShaderEnabled(promise: Promise) {
    promise.resolve(isCrtShaderEnabled(appContext))
  }
}

