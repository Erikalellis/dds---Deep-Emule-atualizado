package com.deepdarkness.deepemule.controls

import android.content.Context
import android.view.LayoutInflater
import android.view.View
import com.deepdarkness.deepemule.R

object ControlsFactory {

    fun createControls(context: Context, consoleType: String): View {
        val layoutId = when (consoleType.uppercase()) {
            "NES" -> R.layout.controls_nes
            "SNES" -> R.layout.controls_snes
            "N64" -> R.layout.controls_n64
            "GBA", "GB", "GBC" -> R.layout.controls_gameboy
            "PS1" -> R.layout.controls_ps1
            "MD", "GENESIS", "SEGACD" -> R.layout.controls_megadrive
            "GG" -> R.layout.controls_gamegear
            "MS", "MASTERSYSTEM" -> R.layout.controls_mastersystem
            "NEOGEO" -> R.layout.controls_neogeo
            else -> R.layout.controls_snes // Default
        }
        
        return LayoutInflater.from(context).inflate(layoutId, null)
    }
}
