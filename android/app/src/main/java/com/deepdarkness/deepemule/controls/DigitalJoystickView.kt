package com.deepdarkness.deepemule.controls

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.util.AttributeSet
import android.view.MotionEvent
import android.view.View

class DigitalJoystickView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0
) : View(context, attrs, defStyleAttr) {

    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = 0x66000000.toInt()
        style = Paint.Style.FILL
    }
    
    private val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = 0xFFFFFFFF.toInt()
        style = Paint.Style.STROKE
        strokeWidth = 3f
    }
    
    private val upPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xAAFFFFFF.toInt() }
    private val downPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xAAFFFFFF.toInt() }
    private val leftPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xAAFFFFFF.toInt() }
    private val rightPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xAAFFFFFF.toInt() }

    private var widthSize = 0
    private var heightSize = 0
    private var isUpPressed = false
    private var isDownPressed = false
    private var isLeftPressed = false
    private var isRightPressed = false
    private var listener: DirectionListener? = null

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        widthSize = w
        heightSize = h
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        val x = event.x
        val y = event.y
        val thirdW = widthSize / 3
        val thirdH = heightSize / 3
        
        when (event.action) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> {
                val newUp = y < thirdH
                val newDown = y > 2 * thirdH
                val newLeft = x < thirdW
                val newRight = x > 2 * thirdW
                
                if (newUp != isUpPressed) { isUpPressed = newUp; listener?.onUp(isUpPressed) }
                if (newDown != isDownPressed) { isDownPressed = newDown; listener?.onDown(isDownPressed) }
                if (newLeft != isLeftPressed) { isLeftPressed = newLeft; listener?.onLeft(isLeftPressed) }
                if (newRight != isRightPressed) { isRightPressed = newRight; listener?.onRight(isRightPressed) }
                
                updatePaintColors()
                invalidate()
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                isUpPressed = false; isDownPressed = false; isLeftPressed = false; isRightPressed = false
                listener?.onUp(false); listener?.onDown(false); listener?.onLeft(false); listener?.onRight(false)
                updatePaintColors()
                invalidate()
            }
        }
        return true
    }

    private fun updatePaintColors() {
        upPaint.color = if (isUpPressed) 0xFF00FF00.toInt() else 0xAAFFFFFF.toInt()
        downPaint.color = if (isDownPressed) 0xFF00FF00.toInt() else 0xAAFFFFFF.toInt()
        leftPaint.color = if (isLeftPressed) 0xFF00FF00.toInt() else 0xAAFFFFFF.toInt()
        rightPaint.color = if (isRightPressed) 0xFF00FF00.toInt() else 0xAAFFFFFF.toInt()
    }

    override fun onDraw(canvas: Canvas) {
        val w = widthSize.toFloat()
        val h = heightSize.toFloat()
        val thirdW = w / 3
        val thirdH = h / 3
        
        canvas.drawRoundRect(0f, 0f, w, h, 20f, 20f, bgPaint)
        canvas.drawRoundRect(0f, 0f, w, h, 20f, 20f, borderPaint)
        
        // Seta para cima
        val upPath = Path().apply {
            moveTo(thirdW, thirdH)
            lineTo(w / 2, 10f)
            lineTo(2 * thirdW, thirdH)
            close()
        }
        canvas.drawPath(upPath, upPaint)
        
        // Seta para baixo
        val downPath = Path().apply {
            moveTo(thirdW, 2 * thirdH)
            lineTo(w / 2, h - 10f)
            lineTo(2 * thirdW, 2 * thirdH)
            close()
        }
        canvas.drawPath(downPath, downPaint)
        
        // Seta para esquerda
        val leftPath = Path().apply {
            moveTo(thirdW, thirdH)
            lineTo(10f, h / 2)
            lineTo(thirdW, 2 * thirdH)
            close()
        }
        canvas.drawPath(leftPath, leftPaint)
        
        // Seta para direita
        val rightPath = Path().apply {
            moveTo(2 * thirdW, thirdH)
            lineTo(w - 10f, h / 2)
            lineTo(2 * thirdW, 2 * thirdH)
            close()
        }
        canvas.drawPath(rightPath, rightPaint)
    }

    interface DirectionListener {
        fun onUp(pressed: Boolean)
        fun onDown(pressed: Boolean)
        fun onLeft(pressed: Boolean)
        fun onRight(pressed: Boolean)
    }

    fun setDirectionListener(listener: DirectionListener) {
        this.listener = listener
    }
}
