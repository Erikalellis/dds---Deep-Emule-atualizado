/**
 * Download automático de Overlays do Libretro
 * Baixa arquivos .cfg e imagens de gamepads
 */

package com.deepdarkness.deepemule.controls

import android.content.Context
import android.util.Log
import kotlinx.coroutines.*
import java.io.File
import java.io.FileOutputStream
import java.net.URL
import java.util.zip.ZipInputStream

class OverlayDownloader(private val context: Context) {
    companion object {
        private const val TAG = "OverlayDownloader"

        // Repositório официальный do Libretro
        private const val LIBRETRO_OVERLAYS_BASE = "https://github.com/libretro/overlay-archives/raw/master"

        // Overlays por console (URL)
        private val CONSOLE_OVERLAYS = mapOf(
            "NES" to "$LIBRETRO_OVERLAYS_BASE/NES_SNES/Nintendo-Entertainment-System.zip",
            "SNES" to "$LIBRETRO_OVERLAYS_BASE/NES_SNES/Super-Nintendo-Entertainment-System.zip",
            "N64" to "$LIBRETRO_OVERLAYS_BASE/Nintendo-64.zip",
            "GB" to "$LIBRETRO_OVERLAYS_BASE/Game-Boy.zip",
            "GBC" to "$LIBRETRO_OVERLAYS_BASE/Game-Boy-Color.zip",
            "PS1" to "$LIBRETRO_OVERLAYS_BASE/Sony-PlayStation.zip",
            "MegaDrive" to "$LIBRETRO_OVERLAYS_BASE/Sega-Genesis.zip",
            "MasterSystem" to "$LIBRETRO_OVERLAYS_BASE/Sega-Master-System.zip",
            "GameGear" to "$LIBRETRO_OVERLAYS_BASE/Game-Gear.zip",
            "NeoGeo" to "$LIBRETRO_OVERLAYS_BASE/Neo-Geo.zip"
        )
    }

    private val overlaysDir = File(context.getExternalFilesDir(null), "overlays")
    private val scope = CoroutineScope(Dispatchers.IO + Job())

    init {
        if (!overlaysDir.exists()) {
            overlaysDir.mkdirs()
        }
    }

    /**
     * Download todos os overlays para um console específico
     */
    fun downloadOverlaysForConsole(
        consoleName: String,
        onProgress: (Int) -> Unit = {},
        onSuccess: (List<File>) -> Unit = {},
        onError: (String) -> Unit = {}
    ) {
        scope.launch {
            try {
                val url = CONSOLE_OVERLAYS[consoleName]
                if (url == null) {
                    onError("Console $consoleName não suportado")
                    return@launch
                }

                Log.d(TAG, "Iniciando download: $url")
                onProgress(10)

                val zipFile = downloadFile(url, "$consoleName-overlays.zip")
                onProgress(50)

                val extractedCount = extractZip(zipFile, consoleName)
                onProgress(90)

                val cfgFiles = findConfigFiles(consoleName)
                onProgress(100)

                zipFile.delete()
                Log.d(TAG, "Download concluído: ${cfgFiles.size} overlays para $consoleName")
                onSuccess(cfgFiles)

            } catch (e: Exception) {
                Log.e(TAG, "Erro ao baixar overlays: $e")
                onError(e.message ?: "Erro desconhecido")
            }
        }
    }

    /**
     * Download todos os overlays
     */
    fun downloadAllOverlays(
        onProgress: (current: Int, total: Int) -> Unit = { _, _ -> },
        onSuccess: () -> Unit = {},
        onError: (String) -> Unit = {}
    ) {
        scope.launch {
            try {
                val totalConsoles = CONSOLE_OVERLAYS.size
                var current = 0

                for ((consoleName, url) in CONSOLE_OVERLAYS) {
                    try {
                        Log.d(TAG, "Baixando: $consoleName")
                        val zipFile = downloadFile(url, "$consoleName-overlays.zip")
                        extractZip(zipFile, consoleName)
                        zipFile.delete()
                        current++
                        onProgress(current, totalConsoles)
                    } catch (e: Exception) {
                        Log.w(TAG, "Erro ao baixar $consoleName: ${e.message}")
                        // Continuar com próximo console
                    }
                }

                Log.d(TAG, "Todos os overlays baixados com sucesso")
                onSuccess()

            } catch (e: Exception) {
                Log.e(TAG, "Erro fatal ao baixar overlays: $e")
                onError(e.message ?: "Erro desconhecido")
            }
        }
    }

    /**
     * Download arquivo de URL
     */
    private fun downloadFile(urlString: String, filename: String): File {
        val outputFile = File(overlaysDir, filename)
        val url = URL(urlString)
        val connection = url.openConnection()
        connection.connectTimeout = 30000
        connection.readTimeout = 30000

        connection.inputStream.use { input ->
            FileOutputStream(outputFile).use { output ->
                input.copyTo(output)
            }
        }

        return outputFile
    }

    /**
     * Extrai ZIP e retorna número de arquivos extraídos
     */
    private fun extractZip(zipFile: File, consoleName: String): Int {
        val consoleDir = File(overlaysDir, consoleName)
        if (!consoleDir.exists()) {
            consoleDir.mkdirs()
        }

        var count = 0
        zipFile.inputStream().use { fileInputStream ->
            ZipInputStream(fileInputStream).use { zipInputStream ->
                var entry = zipInputStream.nextEntry
                while (entry != null) {
                    if (!entry.isDirectory) {
                        val file = File(consoleDir, entry.name.substringAfterLast("/"))
                        FileOutputStream(file).use { output ->
                            zipInputStream.copyTo(output)
                        }
                        count++
                    }
                    entry = zipInputStream.nextEntry
                }
            }
        }

        return count
    }

    /**
     * Encontra todos os arquivos .cfg para um console
     */
    fun findConfigFiles(consoleName: String): List<File> {
        val consoleDir = File(overlaysDir, consoleName)
        if (!consoleDir.exists()) return emptyList()

        return consoleDir.listFiles { file ->
            file.isFile && file.extension == "cfg"
        }?.toList() ?: emptyList()
    }

    /**
     * Encontra arquivo de imagem correspondente ao .cfg
     */
    fun findImageFile(configFile: File): File? {
        val baseName = configFile.nameWithoutExtension
        val parentDir = configFile.parentFile ?: return null

        val possibleExtensions = listOf("png", "jpg", "jpeg", "bmp")
        for (ext in possibleExtensions) {
            val imageFile = File(parentDir, "$baseName.$ext")
            if (imageFile.exists()) {
                return imageFile
            }
        }

        return null
    }

    /**
     * Carrega e parseia todos os overlays de um console
     */
    fun loadConsoleOverlays(consoleName: String): List<OverlayParser.OverlayConfig> {
        val configs = mutableListOf<OverlayParser.OverlayConfig>()
        val parser = OverlayParser()

        val cfgFiles = findConfigFiles(consoleName)
        for (cfgFile in cfgFiles) {
            try {
                val overlay = parser.parseConfigFile(cfgFile)
                if (overlay != null) {
                    configs.add(overlay)
                    Log.d(TAG, "Overlay carregado: ${overlay.name}")
                }
            } catch (e: Exception) {
                Log.w(TAG, "Erro ao carregar ${cfgFile.name}: ${e.message}")
            }
        }

        return configs
    }

    /**
     * Limpa todos os overlays baixados
     */
    fun clearAllOverlays() {
        overlaysDir.deleteRecursively()
        overlaysDir.mkdirs()
        Log.d(TAG, "Overlays limpos")
    }

    fun shutdown() {
        scope.cancel()
    }
}

