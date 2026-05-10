#include <jni.h>
#include <dlfcn.h>
#include <android/log.h>
#include <android/native_window.h>
#include <android/native_window_jni.h>
#include <oboe/Oboe.h>
#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <mutex>
#include <string>
#include <vector>
#include <array>

#define LOG_TAG "LibretroBridge"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

// libretro constants
static constexpr unsigned RETRO_ENVIRONMENT_SET_PIXEL_FORMAT = 10;
static constexpr unsigned RETRO_ENVIRONMENT_GET_SYSTEM_DIRECTORY = 9;
static constexpr unsigned RETRO_ENVIRONMENT_GET_SAVE_DIRECTORY = 31;
static constexpr unsigned RETRO_ENVIRONMENT_GET_CAN_DUPE = 7;
static constexpr unsigned RETRO_ENVIRONMENT_SET_GEOMETRY = 37;

static constexpr unsigned RETRO_DEVICE_JOYPAD = 1;
static constexpr unsigned RETRO_DEVICE_ANALOG = 5;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_B = 0;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_Y = 1;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_SELECT = 2;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_START = 3;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_UP = 4;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_DOWN = 5;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_LEFT = 6;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_RIGHT = 7;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_A = 8;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_X = 9;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_L = 10;
static constexpr unsigned RETRO_DEVICE_ID_JOYPAD_R = 11;

enum retro_pixel_format {
  RETRO_PIXEL_FORMAT_0RGB1555 = 0,
  RETRO_PIXEL_FORMAT_XRGB8888 = 1,
  RETRO_PIXEL_FORMAT_RGB565 = 2,
};

struct retro_game_info {
  const char* path;
  const void* data;
  size_t size;
  const char* meta;
};

struct retro_game_geometry {
  unsigned base_width;
  unsigned base_height;
  unsigned max_width;
  unsigned max_height;
  float aspect_ratio;
};

struct retro_system_timing {
  double fps;
  double sample_rate;
};

struct retro_system_av_info {
  retro_game_geometry geometry;
  retro_system_timing timing;
};

using retro_environment_t = bool (*)(unsigned, void*);
using retro_video_refresh_t = void (*)(const void*, unsigned, unsigned, size_t);
using retro_audio_sample_t = void (*)(int16_t, int16_t);
using retro_audio_sample_batch_t = size_t (*)(const int16_t*, size_t);
using retro_input_poll_t = void (*)();
using retro_input_state_t = int16_t (*)(unsigned, unsigned, unsigned, unsigned);

using retro_set_environment_t = void (*)(retro_environment_t);
using retro_set_video_refresh_t = void (*)(retro_video_refresh_t);
using retro_set_audio_sample_t = void (*)(retro_audio_sample_t);
using retro_set_audio_sample_batch_t = void (*)(retro_audio_sample_batch_t);
using retro_set_input_poll_t = void (*)(retro_input_poll_t);
using retro_set_input_state_t = void (*)(retro_input_state_t);
using retro_init_t = void (*)();
using retro_deinit_t = void (*)();
using retro_load_game_t = bool (*)(const retro_game_info*);
using retro_unload_game_t = void (*)();
using retro_run_t = void (*)();
using retro_get_system_av_info_t = void (*)(retro_system_av_info*);
using retro_serialize_size_t = size_t (*)();
using retro_serialize_t = bool (*)(void*, size_t);
using retro_unserialize_t = bool (*)(const void*, size_t);

static void* g_coreHandle = nullptr;
static ANativeWindow* g_nativeWindow = nullptr;
static std::string g_systemDir = "";
static std::string g_saveDir = "";

static retro_set_environment_t g_setEnvironment = nullptr;
static retro_set_video_refresh_t g_setVideoRefresh = nullptr;
static retro_set_audio_sample_t g_setAudioSample = nullptr;
static retro_set_audio_sample_batch_t g_setAudioSampleBatch = nullptr;
static retro_set_input_poll_t g_setInputPoll = nullptr;
static retro_set_input_state_t g_setInputState = nullptr;
static retro_init_t g_retroInit = nullptr;
static retro_deinit_t g_retroDeinit = nullptr;
static retro_load_game_t g_retroLoadGame = nullptr;
static retro_unload_game_t g_retroUnloadGame = nullptr;
static retro_run_t g_retroRun = nullptr;
static retro_get_system_av_info_t g_retroGetSystemAvInfo = nullptr;
static retro_serialize_size_t g_retroSerializeSize = nullptr;
static retro_serialize_t g_retroSerialize = nullptr;
static retro_unserialize_t g_retroUnserialize = nullptr;

static std::mutex g_coreMutex;
static std::mutex g_videoMutex;
static std::mutex g_audioMutex;
static std::mutex g_inputMutex;

static bool g_isPaused = false;
static bool g_isFastForward = false;

static unsigned g_videoWidth = 0;
static unsigned g_videoHeight = 0;
static retro_pixel_format g_pixelFormat = RETRO_PIXEL_FORMAT_XRGB8888;
static std::vector<uint32_t> g_argbFrame;
static bool g_hasNewFrame = false;
static bool g_applyScanlines = false;

enum VideoPluginMode {
    PLUGIN_NONE = 0,
    PLUGIN_VIVID = 1,
    PLUGIN_CRT = 2,
    PLUGIN_BW = 3,
    PLUGIN_COLOR_CORRECT = 4
};
static VideoPluginMode g_activePlugin = PLUGIN_COLOR_CORRECT;

static int g_audioSampleRate = 44100;
static std::deque<int16_t> g_audioQueue;
static constexpr size_t MAX_AUDIO_QUEUE_SAMPLES = 48000 * 2;

static std::array<int16_t, 16> g_inputState{};
static std::array<int16_t, 4> g_analogState{}; // Left X, Left Y, Right X, Right Y

static int32_t g_audioFramesPerBurst = 0;
static int32_t g_audioBufferSizeInBursts = 3; // Aumentado para 3 por padrão para melhor sincronia

class LibretroAudioEngine : public oboe::AudioStreamDataCallback, public oboe::AudioStreamErrorCallback {
public:
    oboe::Result start(int sampleRate) {
        std::lock_guard<std::mutex> lock(mMutex);
        oboe::AudioStreamBuilder builder;
        builder.setDirection(oboe::Direction::Output);
        builder.setPerformanceMode(oboe::PerformanceMode::LowLatency);
        builder.setSharingMode(oboe::SharingMode::Exclusive);
        builder.setFormat(oboe::AudioFormat::I16);
        builder.setChannelCount(oboe::ChannelCount::Stereo);
        builder.setSampleRate(sampleRate);
        builder.setDataCallback(this);
        builder.setErrorCallback(this);

        if (g_audioFramesPerBurst > 0) {
            builder.setFramesPerCallback(g_audioFramesPerBurst);
        }

        oboe::Result result = builder.openStream(mStream);
        if (result == oboe::Result::OK && mStream) {
            // Buffer adaptativo para eliminar estalos em dispositivos variados
            int32_t burstSize = mStream->getFramesPerBurst();
            int32_t targetSize = burstSize * (g_audioBufferSizeInBursts > 0 ? g_audioBufferSizeInBursts : 3);
            mStream->setBufferSizeInFrames(targetSize);
            mStream->requestStart();
            LOGI("Oboe started: burst=%d, buffer=%d", burstSize, targetSize);
        }
        return result;
    }

    void stop() {
        std::lock_guard<std::mutex> lock(mMutex);
        if (mStream) {
            mStream->stop();
            mStream->close();
            mStream.reset();
        }
    }

    void onErrorAfterClose(oboe::AudioStream *oboeStream, oboe::Result error) override {
        if (error == oboe::Result::ErrorDisconnected) {
            LOGI("Audio device disconnected, restarting stream...");
            start(g_audioSampleRate);
        }
    }

    oboe::DataCallbackResult onAudioReady(oboe::AudioStream *oboeStream, void *audioData, int32_t numFrames) override {
        int16_t *output = static_cast<int16_t *>(audioData);
        int32_t samplesNeeded = numFrames * 2;

        std::lock_guard<std::mutex> lock(g_audioMutex);
        int32_t available = static_cast<int32_t>(g_audioQueue.size());
        int32_t toRead = std::min(samplesNeeded, available);

        for (int32_t i = 0; i < toRead; i++) {
            output[i] = g_audioQueue.front();
            g_audioQueue.pop_front();
        }

        // Fill remaining with silence if underrun
        for (int32_t i = toRead; i < samplesNeeded; i++) {
            output[i] = 0;
        }

        return oboe::DataCallbackResult::Continue;
    }

private:
    std::shared_ptr<oboe::AudioStream> mStream;
    std::mutex mMutex;
};

static LibretroAudioEngine g_audioEngine;

static std::array<std::vector<uint8_t>, 10> g_saveSlots;
static uint64_t g_videoCallbackCount = 0;
static uint64_t g_audioCallbackCount = 0;

static bool environmentCallback(unsigned cmd, void* data) {
  switch (cmd) {
    case RETRO_ENVIRONMENT_SET_PIXEL_FORMAT:
      if (data != nullptr) {
        g_pixelFormat = *reinterpret_cast<retro_pixel_format*>(data);
        return true;
      }
      break;
    case RETRO_ENVIRONMENT_GET_SYSTEM_DIRECTORY:
    case RETRO_ENVIRONMENT_GET_SAVE_DIRECTORY:
      if (data != nullptr) {
        *reinterpret_cast<const char**>(data) = (cmd == RETRO_ENVIRONMENT_GET_SYSTEM_DIRECTORY) ? g_systemDir.c_str() : g_saveDir.c_str();
        return true;
      }
      break;
    case RETRO_ENVIRONMENT_GET_CAN_DUPE:
      if (data != nullptr) {
        *reinterpret_cast<bool*>(data) = true;
        return true;
      }
      break;
  }
  return false;
}

static uint32_t rgb565ToArgb(uint16_t p) {
  const uint8_t r = static_cast<uint8_t>(((p >> 11) & 0x1F) * 255 / 31);
  const uint8_t g = static_cast<uint8_t>(((p >> 5) & 0x3F) * 255 / 63);
  const uint8_t b = static_cast<uint8_t>((p & 0x1F) * 255 / 31);
  return 0xFF000000u | (static_cast<uint32_t>(r) << 16) | (static_cast<uint32_t>(g) << 8) | static_cast<uint32_t>(b);
}

static uint32_t rgb1555ToArgb(uint16_t p) {
  const uint8_t r = static_cast<uint8_t>(((p >> 10) & 0x1F) * 255 / 31);
  const uint8_t g = static_cast<uint8_t>(((p >> 5) & 0x1F) * 255 / 31);
  const uint8_t b = static_cast<uint8_t>((p & 0x1F) * 255 / 31);
  return 0xFF000000u | (static_cast<uint32_t>(r) << 16) | (static_cast<uint32_t>(g) << 8) | static_cast<uint32_t>(b);
}

static void videoRefreshCallback(const void* data, unsigned width, unsigned height, size_t pitch) {
  if (data == nullptr) {
    return;
  }

  std::lock_guard<std::mutex> lock(g_videoMutex);

  // Auto-ajuste de geometria do buffer nativo
  if (g_nativeWindow != nullptr && (g_videoWidth != width || g_videoHeight != height)) {
      ANativeWindow_setBuffersGeometry(g_nativeWindow, width, height, WINDOW_FORMAT_RGBA_8888);
  }

  g_videoWidth = width;
  g_videoHeight = height;

  if (g_nativeWindow != nullptr) {
    ANativeWindow_Buffer buffer;
    if (ANativeWindow_lock(g_nativeWindow, &buffer, nullptr) == 0) {
        const auto* src8 = reinterpret_cast<const uint8_t*>(data);
        auto* dst8 = reinterpret_cast<uint8_t*>(buffer.bits);

        // Conversão de alta performance Libretro -> Android Native
        for (unsigned y = 0; y < height; y++) {
          auto* dstLine = reinterpret_cast<uint32_t*>(dst8 + y * buffer.stride * 4);
          if (g_pixelFormat == RETRO_PIXEL_FORMAT_XRGB8888) {
            const auto* srcLine = reinterpret_cast<const uint32_t*>(src8 + y * pitch);
            bool isScanlineRow = (g_activePlugin == PLUGIN_CRT || g_applyScanlines) && (y % 2 != 0);
            for (unsigned x = 0; x < width; x++) {
              uint32_t p = srcLine[x];

              // Extração direta de componentes para evitar inversão de cores
              uint8_t r = (p >> 16) & 0xFF;
              uint8_t g = (p >> 8) & 0xFF;
              uint8_t b = p & 0xFF;

              // Aplicação de Plugins de Vídeo (Otimizado)
              if (g_activePlugin == PLUGIN_VIVID) {
                  r = std::min(255, r + (r / 4));
                  g = std::min(255, g + (g / 4));
                  b = std::min(255, b + (b / 4));
              } else if (g_activePlugin == PLUGIN_BW) {
                  uint8_t gray = static_cast<uint8_t>(r * 0.299 + g * 0.587 + b * 0.114);
                  r = g = b = gray;
              }

              if (isScanlineRow) { r >>= 1; g >>= 1; b >>= 1; }

              // Pack para formato RGBA (Little Endian: [RR, GG, BB, AA])
              dstLine[x] = (0xFFu << 24) | (static_cast<uint32_t>(b) << 16) | (static_cast<uint32_t>(g) << 8) | r;
            }
          } else if (g_pixelFormat == RETRO_PIXEL_FORMAT_RGB565) {
            const auto* srcLine = reinterpret_cast<const uint16_t*>(src8 + y * pitch);
            for (unsigned x = 0; x < width; x++) {
              uint16_t p = srcLine[x];
              uint8_t r = ((p >> 11) & 0x1F) << 3;
              uint8_t g = ((p >> 5) & 0x3F) << 2;
              uint8_t b = (p & 0x1F) << 3;
              dstLine[x] = (0xFFu << 24) | (static_cast<uint32_t>(b) << 16) | (static_cast<uint32_t>(g) << 8) | r;
            }
          } else if (g_pixelFormat == RETRO_PIXEL_FORMAT_0RGB1555) {
            const auto* srcLine = reinterpret_cast<const uint16_t*>(src8 + y * pitch);
            for (unsigned x = 0; x < width; x++) {
              dstLine[x] = rgb1555ToArgb(srcLine[x]);
            }
          }
        }
      ANativeWindow_unlockAndPost(g_nativeWindow);
    }
  }

  // Cópia para miniatura (apenas se necessário para economizar CPU)
  if (g_videoCallbackCount % 60 == 0) {
      g_argbFrame.resize(static_cast<size_t>(width) * static_cast<size_t>(height));
      const auto* src8 = reinterpret_cast<const uint8_t*>(data);
      for (unsigned y = 0; y < height; y++) {
          const auto* line = reinterpret_cast<const uint32_t*>(src8 + y * pitch);
          std::copy(line, line + width, g_argbFrame.begin() + y * width);
      }
      g_hasNewFrame = true;
  }

  g_videoCallbackCount++;
  if (g_videoCallbackCount % 300 == 0) {
    LOGI("[VIDEO_CALLBACK] count=%llu size=%ux%u", static_cast<unsigned long long>(g_videoCallbackCount), width, height);
  }
}

static void audioSampleCallback(int16_t left, int16_t right) {
  std::lock_guard<std::mutex> lock(g_audioMutex);
  if (g_audioQueue.size() + 2 > MAX_AUDIO_QUEUE_SAMPLES) {
    g_audioQueue.pop_front();
    g_audioQueue.pop_front();
  }
  g_audioQueue.push_back(left);
  g_audioQueue.push_back(right);
}

static size_t audioSampleBatchCallback(const int16_t* data, size_t frames) {
  if (data == nullptr || frames == 0) {
    return 0;
  }

  std::lock_guard<std::mutex> lock(g_audioMutex);
  const size_t totalSamples = frames * 2;
  for (size_t i = 0; i < totalSamples; i++) {
    if (g_audioQueue.size() >= MAX_AUDIO_QUEUE_SAMPLES) {
      g_audioQueue.pop_front();
    }
    g_audioQueue.push_back(data[i]);
  }
  g_audioCallbackCount++;
  if (g_audioCallbackCount % 200 == 0) {
    LOGI("[AUDIO_CALLBACK] count=%llu frames=%zu", static_cast<unsigned long long>(g_audioCallbackCount), frames);
  }
  return frames;
}

static void inputPollCallback() {
}

static int16_t inputStateCallback(unsigned port, unsigned device, unsigned index, unsigned id) {
  if (port != 0) return 0;

  if (device == RETRO_DEVICE_JOYPAD) {
    if (id >= g_inputState.size()) return 0;
    std::lock_guard<std::mutex> lock(g_inputMutex);
    return g_inputState[id];
  }

  if (device == RETRO_DEVICE_ANALOG) {
    // index 0: Left Stick, index 1: Right Stick
    // id 0: X axis, id 1: Y axis
    unsigned stateIdx = (index * 2) + id;
    if (stateIdx >= g_analogState.size()) return 0;
    std::lock_guard<std::mutex> lock(g_inputMutex);
    return g_analogState[stateIdx];
  }

  return 0;
}

static void clearPointers() {
  g_setEnvironment = nullptr;
  g_setVideoRefresh = nullptr;
  g_setAudioSample = nullptr;
  g_setAudioSampleBatch = nullptr;
  g_setInputPoll = nullptr;
  g_setInputState = nullptr;
  g_retroInit = nullptr;
  g_retroDeinit = nullptr;
  g_retroLoadGame = nullptr;
  g_retroUnloadGame = nullptr;
  g_retroRun = nullptr;
  g_retroGetSystemAvInfo = nullptr;
  g_retroSerializeSize = nullptr;
  g_retroSerialize = nullptr;
  g_retroUnserialize = nullptr;
}

static bool bindCoreSymbolsAndInit(const char* loadSource) {
  g_setEnvironment = reinterpret_cast<retro_set_environment_t>(dlsym(g_coreHandle, "retro_set_environment"));
  g_setVideoRefresh = reinterpret_cast<retro_set_video_refresh_t>(dlsym(g_coreHandle, "retro_set_video_refresh"));
  g_setAudioSample = reinterpret_cast<retro_set_audio_sample_t>(dlsym(g_coreHandle, "retro_set_audio_sample"));
  g_setAudioSampleBatch = reinterpret_cast<retro_set_audio_sample_batch_t>(dlsym(g_coreHandle, "retro_set_audio_sample_batch"));
  g_setInputPoll = reinterpret_cast<retro_set_input_poll_t>(dlsym(g_coreHandle, "retro_set_input_poll"));
  g_setInputState = reinterpret_cast<retro_set_input_state_t>(dlsym(g_coreHandle, "retro_set_input_state"));
  g_retroInit = reinterpret_cast<retro_init_t>(dlsym(g_coreHandle, "retro_init"));
  g_retroDeinit = reinterpret_cast<retro_deinit_t>(dlsym(g_coreHandle, "retro_deinit"));
  g_retroLoadGame = reinterpret_cast<retro_load_game_t>(dlsym(g_coreHandle, "retro_load_game"));
  g_retroUnloadGame = reinterpret_cast<retro_unload_game_t>(dlsym(g_coreHandle, "retro_unload_game"));
  g_retroRun = reinterpret_cast<retro_run_t>(dlsym(g_coreHandle, "retro_run"));
  g_retroGetSystemAvInfo = reinterpret_cast<retro_get_system_av_info_t>(dlsym(g_coreHandle, "retro_get_system_av_info"));
  g_retroSerializeSize = reinterpret_cast<retro_serialize_size_t>(dlsym(g_coreHandle, "retro_serialize_size"));
  g_retroSerialize = reinterpret_cast<retro_serialize_t>(dlsym(g_coreHandle, "retro_serialize"));
  g_retroUnserialize = reinterpret_cast<retro_unserialize_t>(dlsym(g_coreHandle, "retro_unserialize"));

  if (!g_setEnvironment || !g_setVideoRefresh || !g_setAudioSample || !g_setAudioSampleBatch ||
      !g_setInputPoll || !g_setInputState || !g_retroInit || !g_retroDeinit || !g_retroLoadGame ||
      !g_retroUnloadGame || !g_retroRun || !g_retroGetSystemAvInfo) {
    LOGE("Core sem simbolos libretro obrigatorios source=%s", loadSource);
    dlclose(g_coreHandle);
    g_coreHandle = nullptr;
    clearPointers();
    return false;
  }

  g_setEnvironment(environmentCallback);
  g_setVideoRefresh(videoRefreshCallback);
  g_setAudioSample(audioSampleCallback);
  g_setAudioSampleBatch(audioSampleBatchCallback);
  g_setInputPoll(inputPollCallback);
  g_setInputState(inputStateCallback);
  g_retroInit();

  retro_system_av_info avInfo{};
  g_retroGetSystemAvInfo(&avInfo);
  {
    std::lock_guard<std::mutex> videoLock(g_videoMutex);
    g_videoWidth = avInfo.geometry.base_width;
    g_videoHeight = avInfo.geometry.base_height;
    g_argbFrame.assign(static_cast<size_t>(g_videoWidth) * static_cast<size_t>(g_videoHeight), 0xFF000000u);
    g_hasNewFrame = false;
  }
  g_audioSampleRate = static_cast<int>(avInfo.timing.sample_rate > 1000.0 ? avInfo.timing.sample_rate : 44100.0);
  g_videoCallbackCount = 0;
  g_audioCallbackCount = 0;

  g_audioEngine.start(g_audioSampleRate);

  LOGI("Core carregado source=%s width=%u height=%u sampleRate=%d", loadSource, g_videoWidth, g_videoHeight, g_audioSampleRate);
  return true;
}

static bool loadCoreByDlopen(const char* libraryOrPath, const char* loadSource, int flags) {
  LOGI("[CORE_LOAD_ATTEMPT] source=%s target=%s", loadSource, libraryOrPath);
  g_coreHandle = dlopen(libraryOrPath, flags);
  if (g_coreHandle == nullptr) {
    const char* error = dlerror();
      LOGE("[CORE_LOAD_FAILED] source=%s target=%s error=%s", loadSource, libraryOrPath, error != nullptr ? error : "unknown");
    LOGE("Falha no dlopen source=%s target=%s error=%s", loadSource, libraryOrPath, error != nullptr ? error : "unknown");
    clearPointers();
    return false;
  }

  if (!bindCoreSymbolsAndInit(loadSource)) {
    LOGE("[CORE_LOAD_FAILED] source=%s target=%s reason=bind_symbols", loadSource, libraryOrPath);
    return false;
  }

  if (std::string(loadSource).find("embedded") != std::string::npos) {
    LOGI("[CORE_LOADED_EMBEDDED] source=%s target=%s", loadSource, libraryOrPath);
  } else {
    LOGI("[CORE_LOADED_EXTERNAL] source=%s target=%s", loadSource, libraryOrPath);
  }

  return true;
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeLoadCore(
    JNIEnv* env,
    jobject,
    jstring corePath) {
  std::lock_guard<std::mutex> lock(g_coreMutex);

  if (g_coreHandle != nullptr) {
    return JNI_FALSE;
  }

  const char* corePathChars = env->GetStringUTFChars(corePath, nullptr);
  const bool ok = loadCoreByDlopen(corePathChars, "external-path", RTLD_NOW);
  env->ReleaseStringUTFChars(corePath, corePathChars);

  return ok ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeLoadCoreFromLibraryName(
    JNIEnv* env,
    jobject,
    jstring coreLibraryFileName) {
  std::lock_guard<std::mutex> lock(g_coreMutex);

  if (g_coreHandle != nullptr) {
    return JNI_FALSE;
  }

  const char* libNameChars = env->GetStringUTFChars(coreLibraryFileName, nullptr);

#ifdef RTLD_NOLOAD
  bool ok = loadCoreByDlopen(libNameChars, "embedded-noload", RTLD_NOW | RTLD_NOLOAD);
  if (!ok) {
    ok = loadCoreByDlopen(libNameChars, "embedded-load", RTLD_NOW);
  }
#else
  const bool ok = loadCoreByDlopen(libNameChars, "embedded-load", RTLD_NOW);
#endif

  env->ReleaseStringUTFChars(coreLibraryFileName, libNameChars);
  return ok ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSetDirectories(
    JNIEnv* env,
    jobject,
    jstring systemDir,
    jstring saveDir) {
  const char* systemDirChars = env->GetStringUTFChars(systemDir, nullptr);
  const char* saveDirChars = env->GetStringUTFChars(saveDir, nullptr);

  g_systemDir = systemDirChars;
  g_saveDir = saveDirChars;

  env->ReleaseStringUTFChars(systemDir, systemDirChars);
  env->ReleaseStringUTFChars(saveDir, saveDirChars);
  LOGI("Directories set: system=%s, save=%s", g_systemDir.c_str(), g_saveDir.c_str());
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeLoadGame(
    JNIEnv* env,
    jobject,
    jstring romPath) {
  std::lock_guard<std::mutex> lock(g_coreMutex);

  if (g_coreHandle == nullptr || g_retroLoadGame == nullptr) {
    return JNI_FALSE;
  }

  const char* romPathChars = env->GetStringUTFChars(romPath, nullptr);
  retro_game_info game{};
  game.path = romPathChars;
  game.data = nullptr;
  game.size = 0;
  game.meta = nullptr;

  const bool ok = g_retroLoadGame(&game);
  env->ReleaseStringUTFChars(romPath, romPathChars);
  if (ok) {
    LOGI("[RETRO_LOAD_GAME_SUCCESS]");
  } else {
    LOGE("[RETRO_LOAD_GAME_FAILED]");
  }
  return ok ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeUnloadGame(
    JNIEnv*,
    jobject) {
  std::lock_guard<std::mutex> lock(g_coreMutex);
  if (g_retroUnloadGame != nullptr) {
    LOGI("retro_unload_game start");
    g_retroUnloadGame();
    LOGI("retro_unload_game done");
  }
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeRunFrame(
    JNIEnv*,
    jobject) {
  std::lock_guard<std::mutex> lock(g_coreMutex);
  if (g_coreHandle != nullptr && g_retroRun != nullptr) {
    g_retroRun();
  }
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSetSurface(
    JNIEnv* env,
    jobject,
    jobject surface) {
  std::lock_guard<std::mutex> lock(g_videoMutex);

  if (g_nativeWindow != nullptr) {
    ANativeWindow_release(g_nativeWindow);
    g_nativeWindow = nullptr;
  }

  if (surface != nullptr) {
    g_nativeWindow = ANativeWindow_fromSurface(env, surface);
    if (g_nativeWindow != nullptr) {
      if (g_videoWidth > 0 && g_videoHeight > 0) {
        ANativeWindow_setBuffersGeometry(g_nativeWindow, g_videoWidth, g_videoHeight, WINDOW_FORMAT_RGBA_8888);
      }
      LOGI("NativeWindow set successfully");
      return JNI_TRUE;
    }
  }

  return JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeUnloadCore(
    JNIEnv*,
    jobject) {
  std::lock_guard<std::mutex> lock(g_coreMutex);

  if (g_retroDeinit != nullptr) {
    LOGI("retro_deinit start");
    g_retroDeinit();
    LOGI("retro_deinit done");
  }
  if (g_coreHandle != nullptr) {
    dlclose(g_coreHandle);
  }

  g_audioEngine.stop();

  g_coreHandle = nullptr;
  clearPointers();

  {
    std::lock_guard<std::mutex> videoLock(g_videoMutex);
    if (g_nativeWindow != nullptr) {
      ANativeWindow_release(g_nativeWindow);
      g_nativeWindow = nullptr;
    }
    g_videoWidth = 0;
    g_videoHeight = 0;
    g_argbFrame.clear();
    g_hasNewFrame = false;
  }
  {
    std::lock_guard<std::mutex> audioLock(g_audioMutex);
    g_audioQueue.clear();
  }
  {
    std::lock_guard<std::mutex> inputLock(g_inputMutex);
    g_inputState.fill(0);
  }
}

extern "C" JNIEXPORT jint JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeGetVideoWidth(
    JNIEnv*, jobject) {
  std::lock_guard<std::mutex> lock(g_videoMutex);
  return static_cast<jint>(g_videoWidth);
}

extern "C" JNIEXPORT jint JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeGetVideoHeight(
    JNIEnv*, jobject) {
  std::lock_guard<std::mutex> lock(g_videoMutex);
  return static_cast<jint>(g_videoHeight);
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeCopyVideoFrame(
    JNIEnv* env,
    jobject,
    jintArray outPixels) {
  std::lock_guard<std::mutex> lock(g_videoMutex);
  if (!g_hasNewFrame || g_argbFrame.empty()) {
    return JNI_FALSE;
  }

  const jsize required = static_cast<jsize>(g_argbFrame.size());
  if (env->GetArrayLength(outPixels) < required) {
    return JNI_FALSE;
  }

  env->SetIntArrayRegion(outPixels, 0, required, reinterpret_cast<const jint*>(g_argbFrame.data()));
  g_hasNewFrame = false;
  return JNI_TRUE;
}

extern "C" JNIEXPORT jint JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeGetAudioSampleRate(
    JNIEnv*, jobject) {
  return static_cast<jint>(g_audioSampleRate);
}

extern "C" JNIEXPORT jint JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeReadAudioSamples(
    JNIEnv* env,
    jobject,
    jshortArray outSamples,
    jint maxSamples) {
  if (maxSamples <= 0) {
    return 0;
  }

  std::vector<int16_t> chunk;
  chunk.reserve(static_cast<size_t>(maxSamples));

  {
    std::lock_guard<std::mutex> lock(g_audioMutex);
    const size_t toRead = std::min(static_cast<size_t>(maxSamples), g_audioQueue.size());
    for (size_t i = 0; i < toRead; i++) {
      chunk.push_back(g_audioQueue.front());
      g_audioQueue.pop_front();
    }
  }

  if (chunk.empty()) {
    return 0;
  }

  const jsize writable = std::min<jsize>(static_cast<jsize>(chunk.size()), env->GetArrayLength(outSamples));
  env->SetShortArrayRegion(outSamples, 0, writable, reinterpret_cast<const jshort*>(chunk.data()));
  return writable;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSetInputState(
    JNIEnv*,
    jobject,
    jint button,
    jboolean pressed) {
  if (button < 0 || button >= static_cast<jint>(g_inputState.size())) {
    return;
  }

  std::lock_guard<std::mutex> lock(g_inputMutex);
  g_inputState[button] = pressed ? 1 : 0;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeBatchSetInputState(
    JNIEnv* env,
    jobject,
    jbooleanArray states,
    jintArray ids) {
    jsize len = env->GetArrayLength(states);
    if (len != env->GetArrayLength(ids)) return;

    jboolean* statesPtr = env->GetBooleanArrayElements(states, nullptr);
    jint* idsPtr = env->GetIntArrayElements(ids, nullptr);

    std::lock_guard<std::mutex> lock(g_inputMutex);
    for (jsize i = 0; i < len; i++) {
        int button = idsPtr[i];
        if (button >= 0 && button < static_cast<jint>(g_inputState.size())) {
            g_inputState[button] = statesPtr[i] ? 1 : 0;
        }
    }

    env->ReleaseBooleanArrayElements(states, statesPtr, JNI_ABORT);
    env->ReleaseIntArrayElements(ids, idsPtr, JNI_ABORT);
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSetAnalogAxis(
    JNIEnv*,
    jobject,
    jint stick,
    jint axis,
    jfloat value) {
  // stick: 0 (Left), 1 (Right)
  // axis: 0 (X), 1 (Y)
  // value: -1.0 to 1.0
  unsigned stateIdx = (stick * 2) + axis;
  if (stateIdx >= g_analogState.size()) return;

  // Libretro expects -32768 to 32767 for analog
  int16_t result = static_cast<int16_t>(value * 32767.0f);
  std::lock_guard<std::mutex> lock(g_inputMutex);
  g_analogState[stateIdx] = result;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSetPressureSensitivity(
    JNIEnv*,
    jobject,
    jint button,
    jint pressure) {
    if (button < 0 || button >= static_cast<jint>(g_inputState.size())) return;
    std::lock_guard<std::mutex> lock(g_inputMutex);
    g_inputState[button] = (pressure > 10) ? 1 : 0;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSetFilter(
    JNIEnv*,
    jobject,
    jstring filterName,
    jboolean enabled) {
    g_applyScanlines = enabled;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSetVideoPlugin(
    JNIEnv*,
    jobject,
    jint pluginMode) {
    g_activePlugin = static_cast<VideoPluginMode>(pluginMode);
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeCalibrateAudio(
    JNIEnv*,
    jobject,
    jint framesPerBurst,
    jint bufferSizeInBursts) {
    g_audioFramesPerBurst = framesPerBurst;
    g_audioBufferSizeInBursts = bufferSizeInBursts;
    LOGI("Audio calibrated: framesPerBurst=%d, bufferSizeInBursts=%d", framesPerBurst, bufferSizeInBursts);
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSaveState(
    JNIEnv* env,
    jobject,
    jstring filePath) {
  std::lock_guard<std::mutex> lock(g_coreMutex);
  if (g_coreHandle == nullptr || g_retroSerializeSize == nullptr || g_retroSerialize == nullptr) {
    return JNI_FALSE;
  }

  const size_t size = g_retroSerializeSize();
  if (size == 0) {
    return JNI_FALSE;
  }

  std::vector<uint8_t> buffer(size);
  if (!g_retroSerialize(buffer.data(), size)) {
    return JNI_FALSE;
  }

  const char* pathChars = env->GetStringUTFChars(filePath, nullptr);
  FILE* f = fopen(pathChars, "wb");
  if (f == nullptr) {
    env->ReleaseStringUTFChars(filePath, pathChars);
    return JNI_FALSE;
  }

  fwrite(buffer.data(), 1, size, f);
  fclose(f);

  env->ReleaseStringUTFChars(filePath, pathChars);
  LOGI("State saved to: %s", pathChars);
  return JNI_TRUE;
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeLoadState(
    JNIEnv* env,
    jobject,
    jstring filePath) {
  std::lock_guard<std::mutex> lock(g_coreMutex);
  if (g_coreHandle == nullptr || g_retroUnserialize == nullptr) {
    return JNI_FALSE;
  }

  const char* pathChars = env->GetStringUTFChars(filePath, nullptr);
  FILE* f = fopen(pathChars, "rb");
  if (f == nullptr) {
    env->ReleaseStringUTFChars(filePath, pathChars);
    return JNI_FALSE;
  }

  fseek(f, 0, SEEK_END);
  size_t size = ftell(f);
  fseek(f, 0, SEEK_SET);

  if (size == 0) {
      fclose(f);
      env->ReleaseStringUTFChars(filePath, pathChars);
      return JNI_FALSE;
  }

  std::vector<uint8_t> buffer(size);
  fread(buffer.data(), 1, size, f);
  fclose(f);

  bool ok = g_retroUnserialize(buffer.data(), size);
  env->ReleaseStringUTFChars(filePath, pathChars);
  if (ok) {
    LOGI("State loaded from: %s", pathChars);
  } else {
    LOGE("Failed to unserialize state from: %s", pathChars);
  }
  return ok ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT jbyteArray JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSaveStateData(
    JNIEnv* env,
    jobject) {
    std::lock_guard<std::mutex> lock(g_coreMutex);
    if (g_coreHandle == nullptr || g_retroSerializeSize == nullptr || g_retroSerialize == nullptr) return nullptr;

    size_t size = g_retroSerializeSize();
    if (size == 0) return nullptr;

    std::vector<uint8_t> buffer(size);
    if (!g_retroSerialize(buffer.data(), size)) return nullptr;

    jbyteArray result = env->NewByteArray(static_cast<jsize>(size));
    env->SetByteArrayRegion(result, 0, static_cast<jsize>(size), reinterpret_cast<const jbyte*>(buffer.data()));
    return result;
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeLoadStateData(
    JNIEnv* env,
    jobject,
    jbyteArray data) {
    std::lock_guard<std::mutex> lock(g_coreMutex);
    if (g_coreHandle == nullptr || g_retroUnserialize == nullptr) return JNI_FALSE;

    jsize size = env->GetArrayLength(data);
    std::vector<uint8_t> buffer(static_cast<size_t>(size));
    env->GetByteArrayRegion(data, 0, size, reinterpret_cast<jbyte*>(buffer.data()));

    bool ok = g_retroUnserialize(buffer.data(), static_cast<size_t>(size));
    return ok ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeReset(
    JNIEnv*,
    jobject) {
    std::lock_guard<std::mutex> lock(g_coreMutex);
    if (g_retroInit) {
        g_retroDeinit();
        g_retroInit();
    }
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativePause(
    JNIEnv*,
    jobject) {
    g_isPaused = true;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeResume(
    JNIEnv*,
    jobject) {
    g_isPaused = false;
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeShutdown(
    JNIEnv*,
    jobject) {
    // Unload core ja faz a maior parte
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeOnSurfaceChanged(
    JNIEnv*,
    jobject,
    jint width,
    jint height) {
    // ANativeWindow_setBuffersGeometry ja trata isso no callback de video
}

extern "C" JNIEXPORT void JNICALL
Java_com_deepdarkness_deepemule_EmuladorLibretroNative_nativeSetFastForward(
    JNIEnv*,
    jobject,
    jboolean enabled) {
    g_isFastForward = enabled;
}

