package com.deepdarkness.deepemule

import android.content.res.Configuration
import android.os.Bundle
import android.view.SurfaceView
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.appcompat.app.AppCompatActivity
import com.deepdarkness.deepemule.controls.ControlsFactory
import com.deepdarkness.deepemule.controls.OrientationHelper

class EmulationActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var gameView: SurfaceView
    private lateinit var controlsContainer: FrameLayout
    private lateinit var orientationHelper: OrientationHelper
    
    private var consoleType: String = "SNES"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        rootContainer = FrameLayout(this)
        setContentView(rootContainer)
        
        consoleType = intent.getStringExtra("consoleType") ?: "SNES"
        
        gameView = SurfaceView(this)
        controlsContainer = FrameLayout(this)
        
        val controlsView = ControlsFactory.createControls(this, consoleType)
        controlsContainer.addView(controlsView)
        
        orientationHelper = OrientationHelper(this)
        updateLayout(resources.configuration.orientation)
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        updateLayout(newConfig.orientation)
    }

    private fun updateLayout(orientation: Int) {
        orientationHelper.applyLayout(rootContainer, orientation, gameView, controlsContainer)
    }
}
