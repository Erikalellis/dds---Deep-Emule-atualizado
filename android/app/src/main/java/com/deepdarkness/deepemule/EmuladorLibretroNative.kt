package com.deepdarkness.deepemule

import android.view.Surface
import android.util.Log

object EmuladorLibretroNative {
    init {
        try {
            Log.d("EmuladorLibretroNative", "Carregando libemulador_libretro_bridge.so...")
            System.loadLibrary("emulador_libretro_bridge")
            Log.d("EmuladorLibretroNative", "Biblioteca carregada com sucesso.")
        } catch (e: Exception) {
            Log.e("EmuladorLibretroNative", "FALHA CRÍTICA: Não foi possível carregar a ponte nativa!", e)
        }
    }

    // Carregamento de Núcleos e Jogos
    external fun nativeLoadCore(corePath: String): Boolean
    external fun nativeLoadCoreFromLibraryName(libName: String): Boolean
    external fun nativeSetDirectories(systemDir: String, savesDir: String): Unit
    external fun nativeLoadGame(romPath: String): Boolean
    external fun nativeUnloadGame(): Unit
    external fun nativeUnloadCore(): Unit
    
    // Controle de Execução
    external fun nativeRunFrame(): Unit
    external fun nativeReset(): Unit
    external fun nativeStop(): Unit
    external fun nativePause(): Unit
    external fun nativeResume(): Unit
    
    // Vídeo e Áudio
    external fun nativeSetSurface(surface: Surface?): Boolean
    external fun nativeGetVideoWidth(): Int
    external fun nativeGetVideoHeight(): Int
    external fun nativeCopyVideoFrame(outPixels: IntArray): Boolean
    external fun nativeGetAudioSampleRate(): Int
    external fun nativeReadAudioSamples(outSamples: ShortArray, maxSamples: Int): Int
    external fun nativeSetVideoPlugin(pluginMode: Int): Unit
    external fun nativeCalibrateAudio(latencyMs: Int, bursts: Int): Unit
    
    // Entrada de Dados (Controles)
    external fun nativeSetInputState(buttonId: Int, pressed: Boolean): Unit
    external fun nativeSetAnalogAxis(stickId: Int, axisId: Int, value: Float): Unit
    
    // Estados de Jogo (Save States)
    external fun nativeSaveState(filePath: String): Boolean
    external fun nativeLoadState(filePath: String): Boolean

    // Métodos legados ou planejados que podem não estar no .cpp ainda
    // Se não existirem no .cpp, chamá-los causará UnsatisfiedLinkError
    // nativeInit, nativeReset, nativeStop, nativeSetVolume, nativeOnSurfaceChanged, nativeShutdown
}
