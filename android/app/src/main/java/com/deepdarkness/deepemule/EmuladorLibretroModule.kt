package com.deepdarkness.deepemule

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
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference
import kotlin.concurrent.thread

class EmuladorLibretroModule(private val appContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(appContext) {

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
    private var threadAudio: Thread? = null
    private var audioTrack: AudioTrack? = null
    private var caminhoRomAtual: String? = null
    private var pastaSaves: File? = null

    fun emulacaoAtiva(): Boolean = executando.get()

    fun definirInput(botao: Int, pressionado: Boolean) {
      EmuladorLibretroNative.nativeSetInputState(botao, pressionado)
    }

    fun pausarInterno() {
      Log.i(TAG, "[LIFECYCLE_PAUSE]")
      pausado.set(true)
      estadoExecucao.set("paused")
    }

    fun retomarInterno() {
      Log.i(TAG, "[LIFECYCLE_RESUME]")
      pausado.set(false)
      if (executando.get()) {
        estadoExecucao.set("running")
      }
    }

    fun pararInterno() {
      Log.i(TAG, "[LIFECYCLE_STOP]")
      executando.set(false)
      pausado.set(false)

      threadEmulacao?.join(1500)
      threadEmulacao = null

      threadAudio?.join(1500)
      threadAudio = null

      audioTrack?.apply {
        stop()
        release()
      }
      audioTrack = null

      EmuladorLibretroNative.nativeUnloadGame()
      EmuladorLibretroNative.nativeUnloadCore()
      estadoExecucao.set("stopped")
      Log.i(TAG, "[LIFECYCLE_STOPPED]")
    }

    private fun iniciarLoop() {
      Log.i(TAG, "[LIFECYCLE_START]")
      executando.set(true)
      pausado.set(false)
      estadoExecucao.set("running")

      // Audio agora é gerenciado pelo Oboe no C++ para latência ultra-baixa
      // iniciarAudio()

      threadEmulacao = thread(start = true, isDaemon = true, name = "LibretroRunLoop") {
        val frameTime = FRAME_INTERVAL_NS
        var frame = 0L
        while (executando.get()) {
          if (pausado.get()) {
            SystemClock.sleep(12)
            continue
          }

          val inicio = System.nanoTime()
          EmuladorLibretroNative.nativeRunFrame()
          frame += 1
          val elapsed = System.nanoTime() - inicio
          val sleep = frameTime - elapsed

          if (sleep > 0L) {
            Thread.sleep(sleep / 1_000_000L)
          }

          if (frame % 300L == 0L) {
            Log.i(TAG, "[FRAME_TIME_MS] ${(elapsed / 1_000_000.0)} frame=$frame")
          }
        }
      }
    }

    private fun iniciarAudio() {
      val sampleRate = EmuladorLibretroNative.nativeGetAudioSampleRate().coerceAtLeast(22050)
      val minBuffer = AudioTrack.getMinBufferSize(
        sampleRate,
        AudioFormat.CHANNEL_OUT_STEREO,
        AudioFormat.ENCODING_PCM_16BIT
      )

      audioTrack = AudioTrack.Builder()
        .setAudioAttributes(
          AudioAttributes.Builder()
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .setUsage(AudioAttributes.USAGE_GAME)
            .build()
        )
        .setAudioFormat(
          AudioFormat.Builder()
            .setSampleRate(sampleRate)
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO)
            .build()
        )
        .setBufferSizeInBytes((minBuffer * 4).coerceAtLeast(4096))
        .setTransferMode(AudioTrack.MODE_STREAM)
        .build()

      audioTrack?.play()

      threadAudio = thread(start = true, isDaemon = true, name = "LibretroAudio") {
        val buffer = ShortArray(4096)
        while (executando.get()) {
          if (pausado.get()) {
            SystemClock.sleep(16)
            continue
          }
          val samples = EmuladorLibretroNative.nativeReadAudioSamples(buffer, buffer.size)
          if (samples > 0) {
            if (samples >= 2048) {
              Log.v(TAG, "[AUDIO_CALLBACK] samples=$samples")
            }
            audioTrack?.write(buffer, 0, samples, AudioTrack.WRITE_BLOCKING)
          } else {
            Thread.sleep(4)
          }
        }
      }
    }
  }

  override fun getName(): String = "EmuladorLibretro"

  @ReactMethod
  fun iniciarJogo(caminhoRom: String, caminhoCore: String, promise: Promise) {
    try {
      pararInterno()
      Log.d("ABI", Build.SUPPORTED_ABIS.joinToString())
      Log.i(TAG, "[ABI] ${getDeviceAbi()}")
      Log.i(TAG, "[ABI_DETECTED] ${getDeviceAbi()}")

      val romFile = resolverArquivo(caminhoRom)
      if (romFile == null || !romFile.exists() || !romFile.isFile) {
        promise.reject("ROM_NOT_FOUND", "ROM não encontrada: $caminhoRom")
        return
      }

      val coreSolicitado = normalizarNomeCore(caminhoCore)
      val carregouCore = carregarCoreComFailsafe(coreSolicitado, caminhoCore)

      if (!carregouCore) {
        Log.e(TAG, "[CORE_LOAD_FAILED] core=$coreSolicitado requested=$caminhoCore")
        promise.reject("CORE_LOAD_ERROR", "Falha ao carregar core: $coreSolicitado")
        return
      }

      val systemDir = File(appContext.filesDir, "system").apply { mkdirs() }
      File(appContext.filesDir, "autoconfig").mkdirs()
      File(appContext.filesDir, "shaders").mkdirs()
      val saveDir = File(appContext.filesDir, "saves").apply { mkdirs() }
      pastaSaves = saveDir
      caminhoRomAtual = romFile.name
      EmuladorLibretroNative.nativeSetDirectories(systemDir.absolutePath, saveDir.absolutePath)

      val carregouJogo = EmuladorLibretroNative.nativeLoadGame(romFile.absolutePath)
      if (carregouJogo) {
        Log.i(TAG, "[RETRO_LOAD_GAME_SUCCESS] rom=${romFile.name}")
      } else {
        Log.e(TAG, "[RETRO_LOAD_GAME_FAILED] rom=${romFile.name}")
      }
      if (!carregouJogo) {
        EmuladorLibretroNative.nativeUnloadCore()
        promise.reject("ROM_LOAD_ERROR", "Falha ao carregar ROM: ${romFile.absolutePath}")
        return
      }

      iniciarLoop()

      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("EMULATOR_START_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun baixarAssetsFrontend(promise: Promise) {
    thread(start = true, isDaemon = true, name = "LibretroFrontendAssets") {
      val ok = LibretroDownloader.downloadFrontendAssets(appContext) { progress ->
        emitDownloadProgress(progress)
      }
      if (ok) {
        promise.resolve(true)
      } else {
        promise.reject("ASSET_FRONTEND_DOWNLOAD_ERROR", "Falha ao baixar assets frontend")
      }
    }
  }

  @ReactMethod
  fun baixarAssetsSystem(promise: Promise) {
    thread(start = true, isDaemon = true, name = "LibretroSystemAssets") {
      val ok = LibretroDownloader.downloadSystemAssets(appContext) { progress ->
        emitDownloadProgress(progress)
      }
      if (ok) {
        promise.resolve(true)
      } else {
        promise.reject("ASSET_SYSTEM_DOWNLOAD_ERROR", "Falha ao baixar assets system")
      }
    }
  }

  @ReactMethod
  fun baixarCore(coreName: String, promise: Promise) {
    thread(start = true, isDaemon = true, name = "LibretroCoreDownload") {
      val file = LibretroDownloader.downloadCore(appContext, coreName) { progress ->
        emitDownloadProgress(progress)
      }
      if (file != null && file.exists()) {
        promise.resolve(file.absolutePath)
      } else {
        promise.reject("CORE_DOWNLOAD_ERROR", "Falha ao baixar core $coreName")
      }
    }
  }

  @ReactMethod
  fun pausar() {
    pausarInterno()
  }

  @ReactMethod
  fun retomar() {
    retomarInterno()
  }

  @ReactMethod
  fun parar() {
    pararInterno()
  }

  @ReactMethod
  fun salvarEstado(slot: Int, promise: Promise) {
    val romName = caminhoRomAtual
    val dir = pastaSaves
    if (romName == null || dir == null) {
      promise.reject("SAVE_STATE_ERROR", "Nenhum jogo em execução")
      return
    }

    val stateFile = File(dir, "${romName}.state$slot")
    val ok = EmuladorLibretroNative.nativeSaveState(stateFile.absolutePath)
    if (ok) {
      // Capturar miniatura
      try {
        val width = EmuladorLibretroNative.nativeGetVideoWidth()
        val height = EmuladorLibretroNative.nativeGetVideoHeight()
        if (width > 0 && height > 0) {
          val pixels = IntArray(width * height)
          if (EmuladorLibretroNative.nativeCopyVideoFrame(pixels)) {
            val bmp = Bitmap.createBitmap(pixels, width, height, Bitmap.Config.ARGB_8888)
            val thumbFile = File(dir, "${romName}.thumb$slot.jpg")
            val out = FileOutputStream(thumbFile)
            bmp.compress(Bitmap.CompressFormat.JPEG, 70, out)
            out.flush()
            out.close()
          }
        }
      } catch (e: Exception) {
        Log.e(TAG, "Falha ao salvar miniatura", e)
      }
      promise.resolve(stateFile.absolutePath)
    } else {
      promise.reject("SAVE_STATE_ERROR", "Falha ao gravar arquivo de estado")
    }
  }

  @ReactMethod
  fun obterInformacoesSave(slot: Int, promise: Promise) {
    val romName = caminhoRomAtual
    val dir = pastaSaves
    if (romName == null || dir == null) {
      promise.resolve(null)
      return
    }

    val stateFile = File(dir, "${romName}.state$slot")
    if (!stateFile.exists()) {
      promise.resolve(null)
      return
    }

    val thumbFile = File(dir, "${romName}.thumb$slot.jpg")
    val map = Arguments.createMap()
    map.putString("path", stateFile.absolutePath)
    map.putDouble("timestamp", stateFile.lastModified().toDouble())
    if (thumbFile.exists()) {
      map.putString("thumbnail", "file://${thumbFile.absolutePath}")
    }
    promise.resolve(map)
  }

  @ReactMethod
  fun configurarFiltro(nome: String, ativo: Boolean) {
    EmuladorLibretroNative.nativeSetFilter(nome, ativo)
  }

  @ReactMethod
  fun configurarPluginVideo(modo: Int) {
    EmuladorLibretroNative.nativeSetVideoPlugin(modo)
  }

  @ReactMethod
  fun verificarBiosStatus(promise: Promise) {
    try {
      val systemDir = File(appContext.filesDir, "system")
      if (!systemDir.exists()) systemDir.mkdirs()

      val biosList = listOf(
        mapOf("id" to "ps1_jp", "name" to "PlayStation (JP)", "file" to "scph5500.bin", "required" to true),
        mapOf("id" to "ps1_us", "name" to "PlayStation (US)", "file" to "scph5501.bin", "required" to true),
        mapOf("id" to "ps1_eu", "name" to "PlayStation (EU)", "file" to "scph5502.bin", "required" to true),
        mapOf("id" to "gba", "name" to "Game Boy Advance", "file" to "gba_bios.bin", "required" to false),
        mapOf("id" to "fds", "name" to "Famicom Disk System", "file" to "disksys.rom", "required" to false),
        mapOf("id" to "segacd_us", "name" to "Sega CD (US)", "file" to "bios_CD_U.bin", "required" to false),
        mapOf("id" to "segacd_eu", "name" to "Sega CD (EU)", "file" to "bios_CD_E.bin", "required" to false),
        mapOf("id" to "segacd_jp", "name" to "Sega CD (JP)", "file" to "bios_CD_J.bin", "required" to false)
      )

      val result = Arguments.createArray()
      for (bios in biosList) {
        val file = File(systemDir, bios["file"] as String)
        val item = Arguments.createMap()
        item.putString("id", bios["id"] as String)
        item.putString("name", bios["name"] as String)
        item.putString("file", bios["file"] as String)
        item.putBoolean("exists", file.exists())
        item.putBoolean("required", bios["required"] as Boolean)
        result.pushMap(item)
      }
      promise.resolve(result)
    } catch (e: Exception) {
      promise.reject("BIOS_CHECK_ERROR", e.message)
    }
  }

  @ReactMethod
  fun importarBios(uriStr: String, fileName: String, promise: Promise) {
    try {
      val systemDir = File(appContext.filesDir, "system")
      if (!systemDir.exists()) systemDir.mkdirs()

      val sourceUri = Uri.parse(uriStr)
      // Garantir nome de arquivo limpo
      val safeFileName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
      val destFile = File(systemDir, safeFileName)

      appContext.contentResolver.openInputStream(sourceUri)?.use { input ->
        destFile.outputStream().use { output ->
          input.copyTo(output)
        }
      }
      
      Log.i(TAG, "BIOS importada: $safeFileName")
      promise.resolve(true)
    } catch (e: Exception) {
      Log.e(TAG, "Erro ao importar BIOS: ${e.message}")
      promise.reject("BIOS_IMPORT_ERROR", e.message)
    }
  }

  @ReactMethod
  fun carregarEstado(slot: Int, promise: Promise) {
    val romName = caminhoRomAtual
    val dir = pastaSaves
    if (romName == null || dir == null) {
      promise.reject("LOAD_STATE_ERROR", "Nenhum jogo em execução")
      return
    }

    val stateFile = File(dir, "${romName}.state$slot")
    if (!stateFile.exists()) {
      promise.reject("LOAD_STATE_ERROR", "Arquivo de save não encontrado para o slot $slot")
      return
    }

    val ok = EmuladorLibretroNative.nativeLoadState(stateFile.absolutePath)
    if (ok) {
      promise.resolve(null)
    } else {
      promise.reject("LOAD_STATE_ERROR", "Falha ao carregar arquivo de estado")
    }
  }

  @ReactMethod
  fun enviarInput(botao: String, pressionado: Boolean) {
    val idBotao = when (botao.uppercase()) {
      "A" -> 8
      "B" -> 0
      "X" -> 9
      "Y" -> 1
      "L" -> 10
      "R" -> 11
      "START" -> 3
      "SELECT" -> 2
      "DPAD_UP" -> 4
      "DPAD_DOWN" -> 5
      "DPAD_LEFT" -> 6
      "DPAD_RIGHT" -> 7
      else -> -1
    }

    if (idBotao >= 0) {
      definirInput(idBotao, pressionado)
    }
  }

  @ReactMethod
  fun addListener(_eventName: String) {
    // Necessário para NativeEventEmitter no React Native.
  }

  @ReactMethod
  fun removeListeners(_count: Int) {
    // Necessário para NativeEventEmitter no React Native.
  }

  override fun invalidate() {
    pararInterno()
    super.invalidate()
  }

  private fun resolverArquivo(caminho: String): File? {
    return if (caminho.startsWith("file://")) {
      val uri = Uri.parse(caminho)
      uri.path?.let { File(it) }
    } else {
      File(caminho)
    }
  }

  private fun normalizarNomeCore(entrada: String): String {
    val semEspacos = entrada.trim()
    val nomeCru = if (semEspacos.contains('/') || semEspacos.startsWith("file://")) {
      resolverArquivo(semEspacos)?.name ?: semEspacos
    } else {
      semEspacos
    }

    return if (nomeCru.endsWith(".so")) nomeCru else "$nomeCru.so"
  }

  private fun getDeviceAbi(): String {
    val abi = Build.SUPPORTED_ABIS.firstOrNull() ?: "arm64-v8a"
    return when {
      abi.contains("arm64") -> "arm64-v8a"
      abi.contains("armeabi") -> "armeabi-v7a"
      abi.contains("x86_64") -> "x86_64"
      abi.contains("x86") -> "x86"
      else -> "arm64-v8a"
    }
  }

  private fun carregarCoreComFailsafe(nomeCore: String, entradaCore: String): Boolean {
    Log.i(TAG, "[CORE_LOAD_ATTEMPT] core=$nomeCore")

    if (carregarCoreEmbedded(nomeCore)) {
      Log.i(TAG, "[CORE_SOURCE: EMBEDDED] core=$nomeCore")
      return true
    }

    if (carregarCoreExterno(entradaCore)) {
      Log.i(TAG, "[CORE_SOURCE: EXTERNAL] core=$nomeCore")
      return true
    }

    Log.i(TAG, "[DOWNLOAD_START] core=$nomeCore")
    val downloadedCore = LibretroDownloader.downloadCore(appContext, nomeCore)
    if (downloadedCore != null && carregarCoreExterno(downloadedCore.absolutePath)) {
      Log.i(TAG, "[DOWNLOAD_SUCCESS] core=$nomeCore path=${downloadedCore.absolutePath}")
      Log.i(TAG, "[CORE_SOURCE: EXTERNAL] core=$nomeCore")
      return true
    }

    Log.e(TAG, "[DOWNLOAD_FAIL] core=$nomeCore")
    return false
  }

  private fun carregarCoreEmbedded(nomeCore: String): Boolean {
    val fase1 = CORES_FASE_1.contains(nomeCore)
    if (!fase1) {
      return false
    }

    val nomeBiblioteca = nomeCore.removePrefix("lib").removeSuffix(".so")
    val nomeArquivoBiblioteca = "lib$nomeBiblioteca.so"

    try {
      System.loadLibrary(nomeBiblioteca)
      val carregouEmbedded = EmuladorLibretroNative.nativeLoadCoreFromLibraryName(nomeArquivoBiblioteca)
      Log.i(TAG, "[CORE_LOAD_ATTEMPT] embedded_lib=$nomeArquivoBiblioteca")
      if (carregouEmbedded) {
        Log.i(TAG, "[CORE_LOADED_EMBEDDED] core=$nomeCore lib=$nomeArquivoBiblioteca")
        return true
      }
    } catch (e: UnsatisfiedLinkError) {
      Log.w(TAG, "[CORE_LOAD_FAILED] embedded_lib=$nomeArquivoBiblioteca reason=${e.message}", e)
    }
    return false
  }

  private fun carregarCoreExterno(caminhoCore: String): Boolean {
    val coreFile = resolverArquivo(caminhoCore)
    if (coreFile == null || !coreFile.exists() || !coreFile.isFile) {
      Log.w(TAG, "[CORE_LOAD_FAILED] external_path_invalid=$caminhoCore")
      return false
    }

    if (!coreFile.canExecute()) {
      coreFile.setExecutable(true, true)
    }

    Log.i(TAG, "[CORE_LOAD_ATTEMPT] external_path=${coreFile.absolutePath}")
    val ok = EmuladorLibretroNative.nativeLoadCore(coreFile.absolutePath)
    if (ok) {
      Log.i(TAG, "[CORE_LOADED_EXTERNAL] path=${coreFile.absolutePath}")
    } else {
      Log.e(TAG, "[CORE_LOAD_FAILED] external_path=${coreFile.absolutePath}")
    }
    return ok
  }

  private fun emitDownloadProgress(progress: LibretroDownloader.DownloadProgress) {
    val payload = Arguments.createMap().apply {
      putString("taskType", progress.taskType)
      putString("item", progress.item)
      putString("phase", progress.phase)
      putInt("percent", progress.percent)
      putDouble("downloadedBytes", progress.downloadedBytes.toDouble())
      putDouble("totalBytes", progress.totalBytes.toDouble())
      putBoolean("indeterminate", progress.indeterminate)
      putString("message", progress.message)
    }

    appContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(DOWNLOAD_EVENT, payload)
  }
}

