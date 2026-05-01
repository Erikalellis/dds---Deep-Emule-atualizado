package com.deepdarkness.deepemule

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.SystemClock
import android.util.Log
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.concurrent.thread

object LibretroPlayer {
  private const val TAG = "LibretroPlayer"
  private const val FRAME_INTERVAL_NS = 16_666_667L

  private val running = AtomicBoolean(false)
  private val paused = AtomicBoolean(false)

  private var gameThread: Thread? = null
  private var audioThread: Thread? = null
  private var audioTrack: AudioTrack? = null

  fun startGame(corePath: String, romPath: String, systemDir: String, saveDir: String): Boolean {
    stopGame()

    val loadedCore = if (corePath.endsWith(".so") && !corePath.contains('/')) {
      EmuladorLibretroNative.nativeLoadCoreFromLibraryName(corePath)
    } else {
      EmuladorLibretroNative.nativeLoadCore(corePath)
    }

    if (!loadedCore) {
      Log.e(TAG, "CORE_LOAD_FAIL core=$corePath")
      return false
    }

    EmuladorLibretroNative.nativeSetDirectories(systemDir, saveDir)

    if (!EmuladorLibretroNative.nativeLoadGame(romPath)) {
      Log.e(TAG, "ROM_LOAD_FAIL rom=$romPath")
      EmuladorLibretroNative.nativeUnloadCore()
      return false
    }

    running.set(true)
    paused.set(false)

    startAudioLoop()
    gameThread = thread(start = true, isDaemon = true, name = "LibretroPlayerLoop") {
      while (running.get()) {
        if (paused.get()) {
          SystemClock.sleep(8)
          continue
        }

        val started = System.nanoTime()
        EmuladorLibretroNative.nativeRunFrame()
        val elapsed = System.nanoTime() - started
        val sleepNs = FRAME_INTERVAL_NS - elapsed
        if (sleepNs > 0L) {
          Thread.sleep(sleepNs / 1_000_000L)
        }
      }
    }

    Log.i(TAG, "GAME_STARTED core=$corePath rom=$romPath")
    return true
  }

  fun pauseGame() {
    paused.set(true)
  }

  fun resumeGame() {
    if (running.get()) {
      paused.set(false)
    }
  }

  fun stopGame() {
    running.set(false)
    paused.set(false)

    gameThread?.join(1200)
    gameThread = null

    audioThread?.join(1200)
    audioThread = null

    audioTrack?.apply {
      stop()
      release()
    }
    audioTrack = null

    EmuladorLibretroNative.nativeUnloadGame()
    EmuladorLibretroNative.nativeUnloadCore()
  }

  private fun startAudioLoop() {
    val sampleRate = EmuladorLibretroNative.nativeGetAudioSampleRate().coerceAtLeast(22050)
    val minBuffer = AudioTrack.getMinBufferSize(
      sampleRate,
      AudioFormat.CHANNEL_OUT_STEREO,
      AudioFormat.ENCODING_PCM_16BIT,
    )

    audioTrack = AudioTrack.Builder()
      .setAudioAttributes(
        AudioAttributes.Builder()
          .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
          .setUsage(AudioAttributes.USAGE_GAME)
          .build(),
      )
      .setAudioFormat(
        AudioFormat.Builder()
          .setSampleRate(sampleRate)
          .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
          .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO)
          .build(),
      )
      .setBufferSizeInBytes((minBuffer * 4).coerceAtLeast(4096))
      .setTransferMode(AudioTrack.MODE_STREAM)
      .build()

    audioTrack?.play()

    audioThread = thread(start = true, isDaemon = true, name = "LibretroPlayerAudio") {
      val buffer = ShortArray(4096)
      while (running.get()) {
        if (paused.get()) {
          SystemClock.sleep(8)
          continue
        }

        val samples = EmuladorLibretroNative.nativeReadAudioSamples(buffer, buffer.size)
        if (samples > 0) {
          audioTrack?.write(buffer, 0, samples, AudioTrack.WRITE_BLOCKING)
        } else {
          Thread.sleep(4)
        }
      }
    }
  }
}

