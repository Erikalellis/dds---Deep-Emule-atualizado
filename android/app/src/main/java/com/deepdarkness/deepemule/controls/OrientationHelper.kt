package com.deepdarkness.deepemule.controls

import android.content.Context
import android.content.res.Configuration
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout

class OrientationHelper(private val context: Context) {

    fun applyLayout(rootView: ViewGroup, orientation: Int, gameView: View, controlsView: View) {
        rootView.removeAllViews()
        
        if (orientation == Configuration.ORIENTATION_LANDSCAPE) {
            // Landscape: Overlaid controls
            rootView.addView(gameView, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            rootView.addView(controlsView, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            controlsView.alpha = 0.6f
        } else {
            // Portrait: Stacked
            val container = LinearLayout(context).apply {
                this.orientation = LinearLayout.VERTICAL
            }
            
            val gameParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 0.4f)
            container.addView(gameView, gameParams)
            
            val controlsParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 0.6f)
            container.addView(controlsView, controlsParams)
            
            rootView.addView(container, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            controlsView.alpha = 1.0f
        }
    }
}
