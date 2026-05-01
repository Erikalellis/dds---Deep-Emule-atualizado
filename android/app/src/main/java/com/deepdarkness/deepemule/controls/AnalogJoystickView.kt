package com.deepdarkness.deepemule.controls

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.util.AttributeSet
import android.view.MotionEvent
import android.view.View
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

class AnalogJoystickView @JvmOverloads constructor(
    context: Context, attrs: AttributeSet? = null, defStyleAttr: Int = 0
) : View(context, attrs, defStyleAttr) {

    interface OnMoveListener {
        fun onMove(angle: Double, strength: Float)
    }

    private var centerX = 0f
    private var centerY = 0f
    private var baseRadius = 0f
    private var thumbRadius = 0f
    
    private var currentX = 0f
    private var currentY = 0f

    private val basePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#33FFFFFF")
        style = Paint.Style.FILL
    }

    private val thumbPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#88FFFFFF")
        style = Paint.Style.FILL
    }

    private var moveListener: OnMoveListener? = null
    private var deadZone = 0.15f

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        centerX = w / 2f
        centerY = h / 2f
        baseRadius = min(w, h) / 2.5f
        thumbRadius = baseRadius / 2f
        currentX = centerX
        currentY = centerY
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        canvas.drawCircle(centerX, centerY, baseRadius, basePaint)
        canvas.drawCircle(currentX, currentY, thumbRadius, thumbPaint)
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.action) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> {
                updatePosition(event.x, event.y)
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                resetPosition()
            }
        }
        return true
    }

    private fun updatePosition(x: Float, y: Float) {
        val dx = x - centerX
        val dy = y - centerY
        val distance = sqrt(dx * dx + dy * dy)
        val angle = atan2(dy.toDouble(), dx.toDouble())

        if (distance <= baseRadius) {
            currentX = x
            currentY = y
        } else {
            currentX = centerX + cos(angle).toFloat() * baseRadius
            currentY = centerY + sin(angle).toFloat() * baseRadius
        }

        val strength = min(1f, distance / baseRadius)
        if (strength > deadZone) {
            moveListener?.onMove(Math.toDegrees(angle), strength)
        } else {
            moveListener?.onMove(0.0, 0f)
        }
        
        invalidate()
    }

    private fun resetPosition() {
        currentX = centerX
        currentY = centerY
        moveListener?.onMove(0.0, 0f)
        invalidate()
    }

    fun setOnMoveListener(listener: OnMoveListener) {
        this.moveListener = listener
    }
}
