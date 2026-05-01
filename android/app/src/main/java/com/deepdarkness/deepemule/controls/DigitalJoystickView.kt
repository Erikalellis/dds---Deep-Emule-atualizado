package com.deepdarkness.deepemule.controls

import android.content.Context
import android.util.AttributeSet
import android.view.LayoutInflater
import android.widget.FrameLayout
import android.widget.ImageButton
import com.deepdarkness.deepemule.R

class DigitalJoystickView @JvmOverloads constructor(
    context: Context, attrs: AttributeSet? = null, defStyleAttr: Int = 0
) : FrameLayout(context, attrs, defStyleAttr) {

    interface OnDirectionListener {
        fun onPress(direction: String, pressed: Boolean)
    }

    private var listener: OnDirectionListener? = null

    init {
        // XML will define the 4 buttons (Up, Down, Left, Right)
    }

    fun setOnDirectionListener(listener: OnDirectionListener) {
        this.listener = listener
    }
    
    // This will be used in N64 layout to simulate the D-Pad below the analog
}
