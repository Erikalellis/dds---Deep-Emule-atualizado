package com.deepdarkness.deepemule

import android.content.Context
import android.os.Build
import android.util.Log
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.ZipInputStream

object LibretroDownloader {
  data class DownloadProgress(
    val taskType: String,
    val item: String,
    val phase: String,
    val percent: Int,
    val downloadedBytes: Long,
    val totalBytes: Long,
    val indeterminate: Boolean,
    val message: String,
  )

  private const val TAG = "EmuladorLibretro"
  private const val CONNECT_TIMEOUT_MS = 20_000
  private const val READ_TIMEOUT_MS = 60_000
  private const val BASE_CORES_URL = "https://buildbot.libretro.com/nightly/android/latest"
  private const val BASE_FRONTEND_URL = "https://buildbot.libretro.com/assets/frontend"
  private const val BASE_SYSTEM_URL = "https://buildbot.libretro.com/assets/system"

  fun getDeviceAbi(): String {
    val abi = Build.SUPPORTED_ABIS.firstOrNull() ?: "arm64-v8a"
    return when {
      abi.contains("arm64") -> "arm64-v8a"
      abi.contains("armeabi") -> "armeabi-v7a"
      abi.contains("x86_64") -> "x86_64"
      abi.contains("x86") -> "x86"
      else -> "arm64-v8a"
    }
  }

  fun downloadCore(
    context: Context,
    coreName: String,
    onProgress: ((DownloadProgress) -> Unit)? = null,
  ): File? {
    val normalizedCore = normalizeCoreName(coreName)
    val abi = getDeviceAbi()
    val coresDir = File(context.filesDir, "cores").apply { mkdirs() }
    val tempDir = File(context.cacheDir, "libretro-temp").apply { mkdirs() }
    val zipFile = File(tempDir, "$normalizedCore.zip")
    val url = "$BASE_CORES_URL/$abi/$normalizedCore.zip"

    Log.i(TAG, "[ABI] $abi")
    Log.i(TAG, "[ABI_DETECTED] $abi")
    Log.i(TAG, "[DOWNLOAD_START] core=$normalizedCore url=$url")
    reportProgress(onProgress, "core", normalizedCore, "start", 0, 0, -1, true, "Iniciando download do core")

    return try {
      if (!downloadFile(url, zipFile) { downloaded, total ->
          val knownSize = total > 0
          val percent = if (knownSize) ((downloaded * 100L) / total).toInt().coerceIn(0, 100) else 0
          reportProgress(
            onProgress,
            "core",
            normalizedCore,
            "download",
            percent,
            downloaded,
            total,
            !knownSize,
            "Baixando core $normalizedCore",
          )
        }
      ) {
        Log.e(TAG, "[DOWNLOAD_FAIL] core=$normalizedCore url=$url")
        reportProgress(onProgress, "core", normalizedCore, "failed", 0, 0, -1, true, "Falha no download do core")
        null
      } else {
        val extracted = unzipCore(zipFile, coresDir)
        if (extracted == null) {
          Log.e(TAG, "[DOWNLOAD_FAIL] core=$normalizedCore unzip_failed=true")
          reportProgress(onProgress, "core", normalizedCore, "failed", 99, 0, -1, true, "Falha ao extrair core")
        } else {
          Log.i(TAG, "[DOWNLOAD_SUCCESS] core=$normalizedCore path=${extracted.absolutePath}")
          reportProgress(onProgress, "core", normalizedCore, "completed", 100, 0, -1, false, "Core atualizado com sucesso")
        }
        extracted
      }
    } catch (t: Throwable) {
      Log.e(TAG, "[DOWNLOAD_FAIL] core=$normalizedCore reason=${t.message}", t)
      reportProgress(onProgress, "core", normalizedCore, "failed", 0, 0, -1, true, "Erro: ${t.message ?: "desconhecido"}")
      null
    } finally {
      if (zipFile.exists()) {
        zipFile.delete()
      }
    }
  }

  fun unzipCore(zipFile: File, outputDir: File): File? {
    if (!zipFile.exists()) {
      return null
    }

    outputDir.mkdirs()

    var extractedCore: File? = null
    ZipInputStream(zipFile.inputStream().buffered()).use { zis ->
      var entry = zis.nextEntry
      while (entry != null) {
        if (!entry.isDirectory) {
          val fileName = entry.name.substringAfterLast('/').trim()
          if (fileName.endsWith(".so")) {
            val outFile = File(outputDir, fileName)
            FileOutputStream(outFile).use { fos ->
              zis.copyTo(fos)
            }
            outFile.setReadable(true, false)
            outFile.setExecutable(true, false)
            extractedCore = outFile
            break
          }
        }
        zis.closeEntry()
        entry = zis.nextEntry
      }
    }

    return extractedCore
  }

  fun downloadFrontendAssets(
    context: Context,
    onProgress: ((DownloadProgress) -> Unit)? = null,
  ): Boolean {
    val autoconfigDir = File(context.filesDir, "autoconfig").apply { mkdirs() }
    val shadersDir = File(context.filesDir, "shaders").apply { mkdirs() }
    val fallbackDir = File(context.filesDir, "frontend").apply { mkdirs() }
    val taskType = "frontend"

    val ok = downloadDirectory(
      taskType = taskType,
      taskItem = "frontend_assets",
      indexUrl = "$BASE_FRONTEND_URL/",
      rootUrl = "$BASE_FRONTEND_URL/",
      mapping = mapOf(
        "autoconfig/" to autoconfigDir,
        "shaders/" to shadersDir,
      ),
      fallbackDir = fallbackDir,
      maxDepth = 3,
      onProgress = onProgress,
    )

    if (ok) {
      Log.i(TAG, "[DOWNLOAD_SUCCESS] frontend_assets=true")
      reportProgress(onProgress, taskType, "frontend_assets", "completed", 100, 0, -1, false, "Assets de controles baixados")
    } else {
      Log.e(TAG, "[DOWNLOAD_FAIL] frontend_assets=true")
      reportProgress(onProgress, taskType, "frontend_assets", "failed", 0, 0, -1, true, "Falha ao baixar assets de controles")
    }
    return ok
  }

  fun downloadSystemAssets(
    context: Context,
    onProgress: ((DownloadProgress) -> Unit)? = null,
  ): Boolean {
    val systemDir = File(context.filesDir, "system").apply { mkdirs() }
    val taskType = "system"

    val ok = downloadDirectory(
      taskType = taskType,
      taskItem = "system_assets",
      indexUrl = "$BASE_SYSTEM_URL/",
      rootUrl = "$BASE_SYSTEM_URL/",
      mapping = mapOf("" to systemDir),
      fallbackDir = systemDir,
      maxDepth = 2,
      onProgress = onProgress,
    )

    if (ok) {
      Log.i(TAG, "[DOWNLOAD_SUCCESS] system_assets=true")
      reportProgress(onProgress, taskType, "system_assets", "completed", 100, 0, -1, false, "Assets BIOS/System baixados")
    } else {
      Log.e(TAG, "[DOWNLOAD_FAIL] system_assets=true")
      reportProgress(onProgress, taskType, "system_assets", "failed", 0, 0, -1, true, "Falha ao baixar BIOS/System")
    }
    return ok
  }

  private fun normalizeCoreName(coreName: String): String {
    val name = coreName.trim().substringAfterLast('/')
    return if (name.endsWith(".so")) name else "$name.so"
  }

  private fun downloadDirectory(
    taskType: String,
    taskItem: String,
    indexUrl: String,
    rootUrl: String,
    mapping: Map<String, File>,
    fallbackDir: File,
    maxDepth: Int,
    onProgress: ((DownloadProgress) -> Unit)? = null,
  ): Boolean {
    reportProgress(onProgress, taskType, taskItem, "start", 0, 0, -1, true, "Lendo lista de arquivos")
    val allFiles = collectDirectoryFiles(indexUrl, rootUrl, maxDepth)
    if (allFiles.isEmpty()) {
      return false
    }

    val totalFiles = allFiles.size
    var success = true
    allFiles.forEachIndexed { index, fullUrl ->
      val relativePath = fullUrl.removePrefix(rootUrl).trimStart('/')
      val mappingEntry = mapping.entries.firstOrNull { relativePath.startsWith(it.key) }
      val destinationRoot = mappingEntry?.value ?: fallbackDir
      val relativeInsideRoot = if (mappingEntry != null && mappingEntry.key.isNotEmpty()) {
        relativePath.removePrefix(mappingEntry.key).trimStart('/')
      } else {
        relativePath
      }
      val destinationFile = File(destinationRoot, relativeInsideRoot)
      destinationFile.parentFile?.mkdirs()

      val downloaded = downloadFile(fullUrl, destinationFile) { downloadedBytes, totalBytes ->
        val knownSize = totalBytes > 0
        val fileFraction = if (knownSize) downloadedBytes.toDouble() / totalBytes.toDouble() else 0.0
        val progress = (((index.toDouble() + fileFraction) / totalFiles.toDouble()) * 100.0).toInt().coerceIn(0, 100)
        reportProgress(
          onProgress,
          taskType,
          taskItem,
          "download",
          progress,
          downloadedBytes,
          totalBytes,
          !knownSize,
          "Baixando $relativePath",
        )
      }
      success = success && downloaded
      val completedProgress = (((index + 1).toDouble() / totalFiles.toDouble()) * 100.0).toInt().coerceIn(0, 100)
      reportProgress(
        onProgress,
        taskType,
        taskItem,
        "download",
        completedProgress,
        0,
        -1,
        false,
        "Arquivos baixados: ${index + 1}/$totalFiles",
      )
    }

    return success
  }

  private fun collectDirectoryFiles(
    indexUrl: String,
    rootUrl: String,
    maxDepth: Int,
  ): List<String> {
    if (maxDepth < 0) {
      return emptyList()
    }

    val html = getText(indexUrl) ?: return emptyList()
    val links = extractLinks(html)
    val result = mutableListOf<String>()

    for (href in links) {
      if (href == "../" || href.startsWith("?")) {
        continue
      }

      val fullUrl = URL(URL(indexUrl), href).toString()
      if (!fullUrl.startsWith(rootUrl)) {
        continue
      }

      if (href.endsWith("/")) {
        if (maxDepth > 0) {
          result.addAll(collectDirectoryFiles(fullUrl, rootUrl, maxDepth - 1))
        }
        continue
      }

      result.add(fullUrl)
    }

    return result.distinct()
  }

  private fun extractLinks(html: String): List<String> {
    val regex = Regex("href=\"([^\"]+)\"", RegexOption.IGNORE_CASE)
    return regex.findAll(html).map { it.groupValues[1] }.toList()
  }

  private fun getText(url: String): String? {
    val connection = (URL(url).openConnection() as HttpURLConnection).apply {
      requestMethod = "GET"
      connectTimeout = CONNECT_TIMEOUT_MS
      readTimeout = READ_TIMEOUT_MS
      instanceFollowRedirects = true
      setRequestProperty("User-Agent", "DeepEmule/1.0")
    }

    return try {
      if (connection.responseCode !in 200..299) {
        null
      } else {
        connection.inputStream.bufferedReader().use { it.readText() }
      }
    } catch (_: Exception) {
      null
    } finally {
      connection.disconnect()
    }
  }

  private fun downloadFile(
    url: String,
    destination: File,
    onProgress: ((downloadedBytes: Long, totalBytes: Long) -> Unit)? = null,
  ): Boolean {
    val connection = (URL(url).openConnection() as HttpURLConnection).apply {
      requestMethod = "GET"
      connectTimeout = CONNECT_TIMEOUT_MS
      readTimeout = READ_TIMEOUT_MS
      instanceFollowRedirects = true
      setRequestProperty("User-Agent", "DeepEmule/1.0")
    }

    return try {
      if (connection.responseCode !in 200..299) {
        false
      } else {
        destination.parentFile?.mkdirs()
        val totalBytes = connection.contentLengthLong
        var downloadedBytes = 0L
        connection.inputStream.use { input ->
          FileOutputStream(destination).use { output ->
            val buffer = ByteArray(64 * 1024)
            while (true) {
              val read = input.read(buffer)
              if (read <= 0) break
              output.write(buffer, 0, read)
              downloadedBytes += read
              onProgress?.invoke(downloadedBytes, totalBytes)
            }
          }
        }
        onProgress?.invoke(downloadedBytes, totalBytes)
        true
      }
    } catch (_: Exception) {
      false
    } finally {
      connection.disconnect()
    }
  }

  private fun reportProgress(
    onProgress: ((DownloadProgress) -> Unit)?,
    taskType: String,
    item: String,
    phase: String,
    percent: Int,
    downloadedBytes: Long,
    totalBytes: Long,
    indeterminate: Boolean,
    message: String,
  ) {
    onProgress?.invoke(
      DownloadProgress(
        taskType = taskType,
        item = item,
        phase = phase,
        percent = percent.coerceIn(0, 100),
        downloadedBytes = downloadedBytes,
        totalBytes = totalBytes,
        indeterminate = indeterminate,
        message = message,
      )
    )
  }
}

