package com.deepdarkness.deepemule

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.Shader
import android.view.View

/**
 * Spike visual isolado (scanline + vignette) para validar efeito CRT sem tocar no pipeline OpenGL/JNI.
 */
class CrtShaderOverlayView(context: Context) : View(context) {

  private val scanlinePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.FILL
    color = Color.argb(22, 0, 0, 0)
  }

  private val vignettePaint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG)

  init {
    isClickable = false
    isFocusable = false
    alpha = 0.85f
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)

    val w = width.toFloat()
    val h = height.toFloat()
    if (w <= 0f || h <= 0f) {
      return
    }

    // Scanlines horizontais leves.
    var y = 0f
    while (y < h) {
      canvas.drawRect(0f, y, w, y + 2f, scanlinePaint)
      y += 6f
    }

    // Vignette para aspecto de tubo.
    vignettePaint.shader = RadialGradient(
      w / 2f,
      h / 2f,
      (w.coerceAtLeast(h)) * 0.72f,
      intArrayOf(Color.TRANSPARENT, Color.argb(110, 0, 0, 0)),
      floatArrayOf(0.58f, 1f),
      Shader.TileMode.CLAMP,
    )
    canvas.drawRect(0f, 0f, w, h, vignettePaint)

    // Glow superior discreto.
    glowPaint.shader = LinearGradient(
      0f,
      0f,
      0f,
      h,
      intArrayOf(Color.argb(26, 90, 180, 255), Color.TRANSPARENT),
      floatArrayOf(0f, 0.35f),
      Shader.TileMode.CLAMP,
    )
    canvas.drawRect(0f, 0f, w, h, glowPaint)
  }
}

