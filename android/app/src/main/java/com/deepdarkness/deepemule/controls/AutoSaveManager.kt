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
            val success = EmuladorLibretroNative.nativeSaveState(saveFile.absolutePath)
            if (success) {
                Log.i(TAG, "Estado salvo com sucesso em: ${saveFile.name} (Slot $slot)")
            } else {
                Log.e(TAG, "Falha ao salvar estado (Libretro retornou false)")
            }
            success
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
        
        if (!saveFile.exists()) {
            Log.w(TAG, "Tentativa de carregar save inexistente: ${saveFile.name}")
            return false
        }

        return try {
            val success = EmuladorLibretroNative.nativeLoadState(saveFile.absolutePath)
            if (success) {
                Log.i(TAG, "Estado carregado com sucesso de: ${saveFile.name}")
            } else {
                Log.e(TAG, "Falha ao carregar estado (Libretro retornou false)")
            }
            success
        } catch (e: Exception) {
            Log.e(TAG, "Erro ao carregar estado", e)
            false
        }
    }

    /**
     * Verifica se existe um save para o slot especificado.
     */
    fun hasSaveState(slot: Int = 0): Boolean {
        val romName = currentRomPath?.substringAfterLast('/')?.substringBeforeLast('.') ?: return false
        return File(saveDir, "$romName.state$slot").exists()
    }
}
