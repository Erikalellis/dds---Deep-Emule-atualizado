package com.deepdarkness.deepemule

import android.os.Build
import android.util.Log
import android.view.Gravity
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.View
import android.widget.FrameLayout
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext

class LibretroViewManager : SimpleViewManager<FrameLayout>() {
  companion object {
    private const val TAG = "LibretroViewManager"
  }

  override fun getName(): String = "LibretroView"

  override fun createViewInstance(reactContext: ThemedReactContext): FrameLayout {
    val container = FrameLayout(reactContext)
    val surfaceView = SurfaceView(reactContext)

    surfaceView.layoutParams = FrameLayout.LayoutParams(
      FrameLayout.LayoutParams.MATCH_PARENT,
      FrameLayout.LayoutParams.MATCH_PARENT,
      Gravity.CENTER,
    )

    surfaceView.holder.addCallback(object : SurfaceHolder.Callback {
      override fun surfaceCreated(holder: SurfaceHolder) {
        Log.d(TAG, "surfaceCreated")
        EmuladorLibretroNative.nativeSetSurface(holder.surface)
      }

      override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        EmuladorLibretroNative.nativeSetSurface(holder.surface)
      }

      override fun surfaceDestroyed(holder: SurfaceHolder) {
        Log.d(TAG, "surfaceDestroyed")
        EmuladorLibretroNative.nativeSetSurface(null)
      }
    })

    container.addView(surfaceView)
    return container
  }
}
