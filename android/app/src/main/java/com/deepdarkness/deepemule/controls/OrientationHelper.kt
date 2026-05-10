package com.deepdarkness.deepemule.controls

import android.content.res.Configuration
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout

class OrientationHelper {

    fun adjustLayout(rootView: ViewGroup, orientation: Int, gameView: View, controlsView: View) {
        if (orientation == Configuration.ORIENTATION_LANDSCAPE) {
            // Deitado: controles sobrepostos
            if (rootView is LinearLayout) {
                rootView.orientation = LinearLayout.HORIZONTAL
            }
            // Logic for overlapping in landscape
        } else {
            // Em pé: vertical split
            if (rootView is LinearLayout) {
                rootView.orientation = LinearLayout.VERTICAL
            }
        }
    }
}
