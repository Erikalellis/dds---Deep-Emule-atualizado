package com.deepdarkness.deepemule

import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule.RCTDeviceEventEmitter

class DeepEmuleSplashModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        const val NAME = "DeepEmuleSplashModule"
    }

    override fun getName(): String = NAME

    @ReactMethod
    fun startSplash() {
        // Iniciar a splash screen nativa
        // O Kotlin já gerencia a animação de 15 segundos
    }

    @ReactMethod
    fun sendProgress(progress: Int) {
        reactApplicationContext
            .getJSModule(RCTDeviceEventEmitter::class.java)
            .emit("onSplashProgress", Arguments.createMap().apply {
                putInt("progress", progress)
            })
    }

    @ReactMethod
    fun sendComplete() {
        reactApplicationContext
            .getJSModule(RCTDeviceEventEmitter::class.java)
            .emit("onSplashComplete", null)
    }
}