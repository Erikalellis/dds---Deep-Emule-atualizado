package com.deepdarkness.deepemule.controls

import android.content.Context
import android.util.Log
import java.io.BufferedReader
import java.io.File
import java.io.FileReader
import java.io.InputStreamReader

/**
 * OverlayParser - Lê arquivos .cfg do Libretro e extrai as coordenadas dos botões
 */
class OverlayParser {
    companion object {
        private const val TAG = "OverlayParser"
    }

    data class ButtonCoord(
        val id: String,
        val x: Float,     // Normalizado 0.0 - 1.0
        val y: Float,     // Normalizado 0.0 - 1.0
        val width: Float,
        val height: Float,
        val shape: String = "circle"
    )

    data class OverlayConfig(
        val name: String,
        val image: String,
        val buttons: List<ButtonCoord>
    )

    /**
     * Parse do arquivo .cfg (pode estar no assets ou no storage)
     */
    fun parseConfigFile(file: File): OverlayConfig? {
        return try {
            val reader = BufferedReader(FileReader(file))
            parseFromReader(reader, file.nameWithoutExtension)
        } catch (e: Exception) {
            Log.e(TAG, "Error parsing overlay .cfg: ${file.path}", e)
            null
        }
    }

    fun parseFromAssets(context: Context, assetPath: String): OverlayConfig? {
        return try {
            val inputStream = context.assets.open(assetPath)
            val reader = BufferedReader(InputStreamReader(inputStream))
            parseFromReader(reader, assetPath.substringAfterLast("/").substringBeforeLast("."))
        } catch (e: Exception) {
            Log.e(TAG, "Error parsing asset overlay .cfg: $assetPath", e)
            null
        }
    }

    private fun parseFromReader(reader: BufferedReader, name: String): OverlayConfig {
        val buttons = mutableListOf<ButtonCoord>()
        var image = ""

        reader.forEachLine { line ->
            val cleanLine = line.trim()
            if (cleanLine.startsWith("overlay0_overlay")) {
                image = cleanLine.split("=").last().trim().replace("\"", "")
            } else if (cleanLine.startsWith("overlay0_desc")) {
                // Exemplo: overlay0_desc0 = "a,0.85,0.7,circle,0.05,0.05"
                val content = cleanLine.split("=").last().trim().replace("\"", "")
                val parts = content.split(",")
                if (parts.size >= 6) {
                    buttons.add(ButtonCoord(
                        id = parts[0],
                        x = parts[1].toFloat(),
                        y = parts[2].toFloat(),
                        shape = parts[3],
                        width = parts[4].toFloat(),
                        height = parts[5].toFloat()
                    ))
                }
            }
        }
        return OverlayConfig(name, image, buttons)
    }
}
