/**
 * Gerenciador de Orientação de Tela para Emulação
 * Força Landscape ao iniciar jogo, volta Portrait ao sair
 */

package com.deepdarkness.deepemule.controls

import android.app.Activity
import android.content.pm.ActivityInfo
import android.util.Log

class OrientationManager(private val activity: Activity) {
    companion object {
        private const val TAG = "OrientationManager"
    }

    /**
     * Força orientação Landscape para emulação
     */
    fun setLandscapeMode() {
        try {
            activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
            Log.d(TAG, "Tela rotacionada para Landscape")
        } catch (e: Exception) {
            Log.e(TAG, "Erro ao rotacionar tela: $e")
        }
    }

    /**
     * Força orientação Portrait
     */
    fun setPortraitMode() {
        try {
            activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
            Log.d(TAG, "Tela rotacionada para Portrait")
        } catch (e: Exception) {
            Log.e(TAG, "Erro ao rotacionar tela: $e")
        }
    }

    /**
     * Libera rotação automática (sem forçar)
     */
    fun setAutoRotation() {
        try {
            activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR
            Log.d(TAG, "Rotação automática ativada")
        } catch (e: Exception) {
            Log.e(TAG, "Erro ao ativar rotação automática: $e")
        }
    }

    /**
     * Retorna à rotação padrão
     */
    fun setDefaultOrientation() {
        try {
            activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            Log.d(TAG, "Orientação padrão restaurada")
        } catch (e: Exception) {
            Log.e(TAG, "Erro ao restaurar orientação: $e")
        }
    }

    /**
     * Obtém a orientação atual
     */
    fun getCurrentOrientation(): Int {
        return activity.requestedOrientation
    }

    /**
     * Verifica se está em Landscape
     */
    fun isLandscape(): Boolean {
        return activity.requestedOrientation == ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
    }

    /**
     * Verifica se está em Portrait
     */
    fun isPortrait(): Boolean {
        return activity.requestedOrientation == ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
    }
}

