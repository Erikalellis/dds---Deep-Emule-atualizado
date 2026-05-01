package com.deepdarkness.deepemule

import android.content.Context
import android.graphics.Color
import android.view.Gravity
import android.view.MotionEvent
import android.widget.Button
import android.widget.FrameLayout

class OverlayView(context: Context) : FrameLayout(context) {

  init {
    setBackgroundColor(Color.TRANSPARENT)
    isClickable = false
    isFocusable = false
    setupButtons()
  }

  private fun setupButtons() {
    addDirectionalButton("UP", Gravity.BOTTOM or Gravity.START, 82, 120, "DPAD_UP")
    addDirectionalButton("DOWN", Gravity.BOTTOM or Gravity.START, 82, 12, "DPAD_DOWN")
    addDirectionalButton("LEFT", Gravity.BOTTOM or Gravity.START, 20, 66, "DPAD_LEFT")
    addDirectionalButton("RIGHT", Gravity.BOTTOM or Gravity.START, 144, 66, "DPAD_RIGHT")

    addActionButton("Y", Gravity.BOTTOM or Gravity.END, 144, 98, "Y")
    addActionButton("X", Gravity.BOTTOM or Gravity.END, 82, 144, "X")
    addActionButton("B", Gravity.BOTTOM or Gravity.END, 82, 50, "B")
    addActionButton("A", Gravity.BOTTOM or Gravity.END, 20, 98, "A")

    addSmallButton("SELECT", Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL, 50, "SELECT", marginEnd = 52)
    addSmallButton("START", Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL, 50, "START", marginStart = 52)
  }

  private fun addDirectionalButton(label: String, gravity: Int, marginStart: Int, marginBottom: Int, inputKey: String) {
    val button = buildButton(label)
    val params = LayoutParams(dp(54), dp(54)).apply {
      this.gravity = gravity
      this.marginStart = dp(marginStart)
      this.bottomMargin = dp(marginBottom)
    }
    button.layoutParams = params
    bindInput(button, inputKey)
    addView(button)
  }

  private fun addActionButton(label: String, gravity: Int, marginEnd: Int, marginBottom: Int, inputKey: String) {
    val button = buildButton(label)
    val params = LayoutParams(dp(56), dp(56)).apply {
      this.gravity = gravity
      this.marginEnd = dp(marginEnd)
      this.bottomMargin = dp(marginBottom)
    }
    button.layoutParams = params
    bindInput(button, inputKey)
    addView(button)
  }

  private fun addSmallButton(label: String, gravity: Int, marginBottom: Int, inputKey: String, marginStart: Int = 0, marginEnd: Int = 0) {
    val button = buildButton(label)
    val params = LayoutParams(dp(72), dp(30)).apply {
      this.gravity = gravity
      this.bottomMargin = dp(marginBottom)
      if (marginStart > 0) this.marginStart = dp(marginStart)
      if (marginEnd > 0) this.marginEnd = dp(marginEnd)
    }
    button.layoutParams = params
    bindInput(button, inputKey)
    addView(button)
  }

  private fun buildButton(label: String): Button {
    return Button(context).apply {
      text = label
      textSize = 10f
      setTextColor(Color.WHITE)
      setBackgroundColor(Color.parseColor("#66323232"))
      alpha = 0.9f
      isAllCaps = true
    }
  }

  private fun bindInput(button: Button, inputKey: String) {
    button.setOnTouchListener { _, event ->
      when (event.actionMasked) {
        MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> {
          EmuladorLibretroModule.definirInput(mapInput(inputKey), true)
          true
        }
        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL, MotionEvent.ACTION_POINTER_UP -> {
          EmuladorLibretroModule.definirInput(mapInput(inputKey), false)
          true
        }
        else -> false
      }
    }
  }

  private fun mapInput(inputKey: String): Int {
    return when (inputKey) {
      "B" -> 0
      "Y" -> 1
      "SELECT" -> 2
      "START" -> 3
      "DPAD_UP" -> 4
      "DPAD_DOWN" -> 5
      "DPAD_LEFT" -> 6
      "DPAD_RIGHT" -> 7
      "A" -> 8
      "X" -> 9
      else -> -1
    }
  }

  private fun dp(value: Int): Int {
    val density = resources.displayMetrics.density
    return (value * density).toInt()
  }
}

