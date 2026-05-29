package com.deepdarkness.deepemule

import android.content.Intent
import android.graphics.Bitmap
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.util.Log
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.deepdarkness.deepemule.bluetooth.BluetoothHIDManager
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference
import kotlin.concurrent.thread

class EmuladorLibretroModule(private val appContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(appContext), com.deepdarkness.deepemule.bluetooth.InputCallback {

  companion object {
    private const val TAG = "EmuladorLibretro"
    private const val DOWNLOAD_EVENT = "emuladorDownloadProgress"
    private const val FRAME_INTERVAL_NS = 16_666_667L

    private val CORES_FASE_1 = setOf(
      "fceumm_libretro_android.so",
      "snes9x_libretro_android.so",
      "genesis_plus_gx_libretro_android.so",
      "mgba_libretro_android.so",
      "gambatte_libretro_android.so",
      "pcsx_rearmed_libretro_android.so",
      "mupen64plus_next_gles3_libretro_android.so",
    )

    private val executando = AtomicBoolean(false)
    private val pausado = AtomicBoolean(false)
    private val estadoExecucao = AtomicReference("stopped")
    private var threadEmulacao: Thread? = null
    private var caminhoRomAtual: String? = null
    private var pastaSaves: File? = null

    fun definirInput(botao: Int, pressionado: Boolean) {
      EmuladorLibretroNative.nativeSetInputState(botao, pressionado)
    }

    fun pausarInterno() {
      pausado.set(true)
      estadoExecucao.set("paused")
      try { EmuladorLibretroNative.nativePause() } catch(e: Exception) {}
    }

    fun retomarInterno() {
      pausado.set(false)
      if (executando.get()) {
          estadoExecucao.set("running")
          try { EmuladorLibretroNative.nativeResume() } catch(e: Exception) {}
      }
    }

    fun pararInterno() {
      executando.set(false)
      pausado.set(false)
      threadEmulacao?.join(1000)
      threadEmulacao = null
      EmuladorLibretroNative.nativeUnloadGame()
      EmuladorLibretroNative.nativeUnloadCore()
      estadoExecucao.set("stopped")
    }

    fun iniciarLoop() {
      if (executando.get()) return
      executando.set(true)
      pausado.set(false)
      estadoExecucao.set("running")

      threadEmulacao = thread(start = true, isDaemon = true, name = "LibretroRunLoop") {
        while (executando.get()) {
          if (pausado.get()) {
            SystemClock.sleep(16)
            continue
          }
          val inicio = System.nanoTime()
          EmuladorLibretroNative.nativeRunFrame()
          val elapsed = System.nanoTime() - inicio
          val sleep = FRAME_INTERVAL_NS - elapsed
          if (sleep > 0) {
              val ms = sleep / 1_000_000
              val ns = (sleep % 1_000_000).toInt()
              Thread.sleep(ms, ns)
          }
        }
      }
    }
  }

  override fun getName(): String = "EmuladorLibretro"

  @ReactMethod
  fun iniciarJogo(caminhoRom: String, caminhoCore: String, consoleType: String, promise: Promise) {
    try {
      pararInterno()
      
      val romFile = resolverArquivo(caminhoRom) ?: throw Exception("Arquivo não encontrado")
      val coreSolicitado = normalizarNomeCore(caminhoCore)
      
      if (!carregarCoreComFailsafe(coreSolicitado, caminhoCore)) {
          throw Exception("Falha ao carregar core $coreSolicitado")
      }

      val systemDir = File(appContext.filesDir, "system").apply { mkdirs() }
      val saveDir = File(appContext.filesDir, "saves").apply { mkdirs() }
      pastaSaves = saveDir
      caminhoRomAtual = romFile.name
      EmuladorLibretroNative.nativeSetDirectories(systemDir.absolutePath, saveDir.absolutePath)

      // Calibração de áudio específica para cores pesados
      if (coreSolicitado.contains("pcsx_rearmed")) {
          EmuladorLibretroNative.nativeCalibrateAudio(0, 4) // 4 bursts para estabilidade extrema no PS1
      } else if (coreSolicitado.contains("mupen64plus")) {
          EmuladorLibretroNative.nativeCalibrateAudio(0, 4) // N64 também precisa de mais buffer
      } else {
          EmuladorLibretroNative.nativeCalibrateAudio(0, 3) // Default 3 bursts para intermediários
      }

      if (!EmuladorLibretroNative.nativeLoadGame(romFile.absolutePath)) {
          throw Exception("Falha ao carregar ROM")
      }

      Log.d(TAG, "Iniciando loop de emulação")
      iniciarLoop()
      BluetoothHIDManager.getInstance(appContext).setInputCallback(this)

      // Lançar Activity Nativa
      Log.d(TAG, "Lançando EmulationActivity para $consoleType")
      val intent = Intent(appContext, EmulationActivity::class.java).apply {
          putExtra("consoleType", consoleType)
          putExtra("romPath", romFile.absolutePath)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
      }
      
      val currentAct = currentActivity
      if (currentAct != null) {
          currentAct.startActivity(intent)
      } else {
          appContext.startActivity(intent)
      }

      promise.resolve(null)
    } catch (e: Exception) {
      Log.e(TAG, "ERRO AO INICIAR JOGO: ${e.message}", e)
      promise.reject("EMULATOR_START_ERROR", e.message)
    }
  }

  @ReactMethod
  fun baixarAssetsFrontend(promise: Promise) {
    thread {
      val ok = LibretroDownloader.downloadFrontendAssets(appContext) { progress ->
        enviarProgressoDownload(progress)
      }
      if (ok) promise.resolve(true) else promise.reject("DOWNLOAD_ERROR", "Falha ao baixar assets frontend")
    }
  }

  @ReactMethod
  fun baixarAssetsSystem(promise: Promise) {
    thread {
      val ok = LibretroDownloader.downloadSystemAssets(appContext) { progress ->
        enviarProgressoDownload(progress)
      }
      if (ok) promise.resolve(true) else promise.reject("DOWNLOAD_ERROR", "Falha ao baixar assets system")
    }
  }

  @ReactMethod
  fun baixarCore(coreName: String, promise: Promise) {
    thread {
      val file = LibretroDownloader.downloadCore(appContext, coreName) { progress ->
        enviarProgressoDownload(progress)
      }
      if (file != null) promise.resolve(file.absolutePath) 
      else promise.reject("DOWNLOAD_ERROR", "Falha ao baixar core $coreName")
    }
  }

  private fun enviarProgressoDownload(progress: LibretroDownloader.DownloadProgress) {
    val map = Arguments.createMap().apply {
      putString("taskType", progress.taskType)
      putString("item", progress.item)
      putString("phase", progress.phase)
      putInt("percent", progress.percent)
      putDouble("downloadedBytes", progress.downloadedBytes.toDouble())
      putDouble("totalBytes", progress.totalBytes.toDouble())
      putBoolean("indeterminate", progress.indeterminate)
      putString("message", progress.message)
    }
    appContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(DOWNLOAD_EVENT, map)
  }

  @ReactMethod
  fun pausar() = pausarInterno()

  @ReactMethod
  fun retomar() = retomarInterno()

  fun parar() = pararInterno()

  @ReactMethod
  fun setCaptureMode(enabled: Boolean) {
      BluetoothHIDManager.getInstance(appContext).setCaptureMode(enabled)
  }

  @ReactMethod
  fun salvarEstado(slot: Int, promise: Promise) {
    caminhoRomAtual?.let { rom ->
      val saveFile = File(pastaSaves, "${rom}.state${slot}")
      if (EmuladorLibretroNative.nativeSaveState(saveFile.absolutePath)) {
          promise.resolve(saveFile.absolutePath)
      } else {
          promise.reject("SAVE_ERROR", "Falha ao salvar estado")
      }
    } ?: promise.reject("NO_GAME", "Nenhum jogo carregado")
  }

  @ReactMethod
  fun carregarEstado(slot: Int, promise: Promise) {
    caminhoRomAtual?.let { rom ->
      val saveFile = File(pastaSaves, "${rom}.state${slot}")
      if (saveFile.exists()) {
        if (EmuladorLibretroNative.nativeLoadState(saveFile.absolutePath)) {
            promise.resolve(true)
        } else {
            promise.reject("LOAD_ERROR", "Falha ao carregar estado")
        }
      } else {
          promise.reject("NOT_FOUND", "Arquivo de save não encontrado")
      }
    } ?: promise.reject("NO_GAME", "Nenhum jogo carregado")
  }

  @ReactMethod
  fun enviarInput(botao: String, pressionado: Boolean) {
      // Mapeamento simples para bridge legada
      val id = try { botao.toInt() } catch(e: Exception) { -1 }
      if (id != -1) definirInput(id, pressionado)
  }

  private fun resolverArquivo(caminho: String): File? {
    if (caminho.startsWith("content://")) {
        return try {
            val uri = Uri.parse(caminho)
            val fileName = "temp_rom_${System.currentTimeMillis()}"
            val tempFile = File(appContext.cacheDir, fileName)
            appContext.contentResolver.openInputStream(uri)?.use { input ->
                tempFile.outputStream().use { output ->
                    input.copyTo(output)
                }
            }
            tempFile
        } catch (e: Exception) {
            Log.e("EmuladorLibretro", "Falha ao resolver content URI", e)
            null
        }
    }
    
    return if (caminho.startsWith("file://")) {
      Uri.parse(caminho).path?.let { File(it) }
    } else {
      File(caminho)
    }
  }

  private fun normalizarNomeCore(entrada: String): String {
    val name = if (entrada.contains("/")) entrada.substringAfterLast("/") else entrada
    return if (name.endsWith(".so")) name else "$name.so"
  }

  private fun carregarCoreComFailsafe(nomeCore: String, entradaCore: String): Boolean {
    // 1. Tentar carregar da pasta de cores baixados (files/cores)
    val externalCore = File(appContext.filesDir, "cores/$nomeCore")
    if (externalCore.exists()) {
        try {
            if (EmuladorLibretroNative.nativeLoadCore(externalCore.absolutePath)) return true
        } catch (e: Exception) {
            Log.e(TAG, "Falha ao carregar core externo: ${externalCore.absolutePath}", e)
        }
    }

    // 2. Tentar Embedded (apenas se existir no APK)
    if (CORES_FASE_1.contains(nomeCore)) {
        try {
            val libName = nomeCore.removeSuffix(".so")
            val cleanLibName = if (libName.startsWith("lib")) libName.substring(3) else libName
            System.loadLibrary(cleanLibName)
            if (EmuladorLibretroNative.nativeLoadCoreFromLibraryName("lib$cleanLibName.so")) return true
        } catch (e: Exception) {
            Log.e(TAG, "Falha ao carregar core embutido: $nomeCore", e)
        }
    }
    
    // 3. Tentar caminho direto fornecido
    return EmuladorLibretroNative.nativeLoadCore(resolverArquivo(entradaCore)?.absolutePath ?: entradaCore)
  }

  override fun onRawKeyEvent(keyCode: Int, scanCode: Int) {
    val map = Arguments.createMap().apply {
      putInt("keyCode", keyCode)
      putInt("scanCode", scanCode)
    }
    appContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("gamepadRawKey", map)
  }

  override fun onButtonPress(buttonId: Int, pressed: Boolean) {
    definirInput(buttonId, pressed)
  }

  override fun onAnalogMove(stickId: Int, axis: Int, value: Float) {
    EmuladorLibretroNative.nativeSetAnalogAxis(stickId, axis, value)
  }

  @ReactMethod
  fun addListener(n: String) {}
  @ReactMethod
  fun removeListeners(i: Int) {}
}
