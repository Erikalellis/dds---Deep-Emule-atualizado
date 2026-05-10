package com.deepdarkness.deepemule.controls

import android.content.Context
import android.util.Log
import com.deepdarkness.deepemule.EmuladorLibretroNative
import java.io.File
import java.util.*

/**
 * Gerencia o salvamento automático (Auto-Save) e Save States.
 */
class AutoSaveManager(private val context: Context) {
    companion object {
        private const val TAG = "AutoSaveManager"
    }

    private var currentRomPath: String? = null
    private val saveDir: File by lazy {
        File(context.filesDir, "saves").apply { if (!exists()) mkdirs() }
    }

    fun setRom(path: String) {
        this.currentRomPath = path
    }

    /**
     * Salva o estado atual do jogo.
     */
    fun saveState(slot: Int = 0): Boolean {
        val romName = currentRomPath?.substringAfterLast('/')?.substringBeforeLast('.') ?: return false
        val saveFile = File(saveDir, "$romName.state$slot")
        
        return try {
            // Placeholder: EmuladorLibretroNative.salvarEstado(saveFile.absolutePath)
            Log.i(TAG, "Estado salvo em: ${saveFile.name}")
            true
        } catch (e: Exception) {
            Log.e(TAG, "Erro ao salvar estado", e)
            false
        }
    }

    /**
     * Carrega um estado salvo.
     */
    fun loadState(slot: Int = 0): Boolean {
        val romName = currentRomPath?.substringAfterLast('/')?.substringBeforeLast('.') ?: return false
        val saveFile = File(saveDir, "$romName.state$slot")
        
        if (!saveFile.exists()) return false

        return try {
            // Placeholder: EmuladorLibretroNative.carregarEstado(saveFile.absolutePath)
            Log.i(TAG, "Estado carregado de: ${saveFile.name}")
            true
        } catch (e: Exception) {
            Log.e(TAG, "Erro ao carregar estado", e)
            false
        }
    }
}
