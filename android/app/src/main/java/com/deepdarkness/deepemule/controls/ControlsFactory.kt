package com.deepdarkness.deepemule.controls

import android.content.res.Configuration
import com.deepdarkness.deepemule.R

object ControlsFactory {
    
    enum class ConsoleType {
        NES, SNES, N64, PS1, GAMEBOY, MASTER_SYSTEM, MEGA_DRIVE, GAME_GEAR, NEO_GEO
    }
    
    fun getLayoutResource(console: ConsoleType, orientation: Int): Int {
        return when (console) {
            ConsoleType.NES -> R.layout.controls_nes
            ConsoleType.SNES -> R.layout.controls_snes
            ConsoleType.N64 -> R.layout.controls_n64
            ConsoleType.PS1 -> R.layout.controls_ps1
            ConsoleType.GAMEBOY -> R.layout.controls_gameboy
            ConsoleType.MASTER_SYSTEM -> R.layout.controls_mastersystem
            ConsoleType.MEGA_DRIVE -> R.layout.controls_megadrive
            ConsoleType.GAME_GEAR -> R.layout.controls_gamegear
            ConsoleType.NEO_GEO -> R.layout.controls_neogeo
        }
    }
    
    fun getLayoutResourceLandscape(console: ConsoleType): Int {
        // In this implementation, we use the same layout but the activity handles the logic
        // Alternatively, we could have separate landscape layouts if needed.
        return getLayoutResource(console, Configuration.ORIENTATION_LANDSCAPE)
    }

    fun fromString(type: String): ConsoleType {
        val t = type.uppercase().replace(" ", "_")
        return when {
            t.contains("NES") -> ConsoleType.NES
            t.contains("SNES") || t.contains("SUPER") -> ConsoleType.SNES
            t.contains("N64") -> ConsoleType.N64
            t.contains("PS1") || t.contains("PLAYSTATION") || t.contains("PSX") -> ConsoleType.PS1
            t.contains("GBA") || t.contains("BOY_ADVANCE") -> ConsoleType.GAMEBOY
            t.contains("GB") || t.contains("BOY") -> ConsoleType.GAMEBOY
            t.contains("MEGA") || t.contains("GENESIS") || t.contains("MD") -> ConsoleType.MEGA_DRIVE
            t.contains("MASTER") || t.contains("MS") -> ConsoleType.MASTER_SYSTEM
            t.contains("GEAR") || t.contains("GG") -> ConsoleType.GAME_GEAR
            t.contains("NEO") || t.contains("GEO") -> ConsoleType.NEO_GEO
            else -> ConsoleType.SNES
        }
    }
}
