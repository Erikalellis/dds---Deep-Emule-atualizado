package com.deepdarkness.deepemule

object EmuladorLibretroNative {
  init {
    System.loadLibrary("emulador_libretro_bridge")
  }

  external fun nativeLoadCoreFromLibraryName(coreLibraryFileName: String): Boolean
  external fun nativeLoadCore(corePath: String): Boolean
  external fun nativeUnloadCore()

  external fun nativeSetDirectories(systemDir: String, saveDir: String)

  external fun nativeLoadGame(romPath: String): Boolean
  external fun nativeUnloadGame()

  external fun nativeRunFrame()

  external fun nativeSetSurface(surface: Any?): Boolean

  external fun nativeGetVideoWidth(): Int
  external fun nativeGetVideoHeight(): Int
  external fun nativeCopyVideoFrame(outPixels: IntArray): Boolean

  external fun nativeGetAudioSampleRate(): Int
  external fun nativeReadAudioSamples(outSamples: ShortArray, maxSamples: Int): Int

  external fun nativeSetInputState(button: Int, pressed: Boolean)
  external fun nativeSetAnalogAxis(stick: Int, axis: Int, value: Float)
  external fun nativeSetFilter(filterName: String, enabled: Boolean)
  external fun nativeSetVideoPlugin(pluginMode: Int)

  external fun nativeSaveState(filePath: String): Boolean
  external fun nativeLoadState(filePath: String): Boolean
}

