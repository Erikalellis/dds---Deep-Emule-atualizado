package com.deepdarkness.deepemule

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class EmuladorLibretroPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
    return listOf(
      EmuladorLibretroModule(reactContext),
      StorageAccessModule(reactContext),
      HapticFeedbackModule(reactContext),
      VisualEffectsModule(reactContext),
      DeepEmuleSplashModule(reactContext),
    )
  }

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
    return listOf(LibretroViewManager())
  }
}

