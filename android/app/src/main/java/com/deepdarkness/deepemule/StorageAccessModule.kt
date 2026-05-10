/**
 * Deep Emule 2026 - Módulo de Acesso a Armazenamento (SAF)
 * @module StorageAccessModule
 * @description Gerencia acesso a arquivos via Storage Access Framework (Android 5.0+)
 * @version 3.0.0
 * 
 * Deep Darkness Studios - Erika Lellis
 * "Where shadows become games"
 */

package com.deepdarkness.deepemule

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.DocumentsContract
import android.util.Log
import androidx.documentfile.provider.DocumentFile
import com.facebook.react.bridge.*
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.util.*
import kotlin.collections.Map
import kotlin.coroutines.suspendCoroutine
import kotlinx.coroutines.*

class StorageAccessModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  companion object {
    private const val TAG = "StorageAccess"
    private const val REQUEST_OPEN_TREE = 4812
    private const val REQUEST_PICK_FILE = 4813
    private const val REQUEST_PICK_MULTIPLE_FILES = 4814
    private const val PREFS_NAME = "deep_emule_storage"
    private const val KEY_ROMS_TREE_URI = "roms_tree_uri"
    private const val KEY_ROMS_BACKUP_URI = "roms_backup_uri"

    // Extensões de ROM suportadas (expandido)
    val EXTENSOES_ROM = setOf(
      // Nintendo
      "nes", "fds", "unif", "unf", "sfc", "smc", "swc", "fig", "n64", "z64", "v64",
      "gb", "gbc", "gba", "nds", "3ds", "cia",
      // Sega
      "md", "gen", "bin", "sms", "gg", "32x", "sg", "scd",
      // Sony
      "cue", "chd", "pbp", "iso", "bin", "img", "ecm",
      // SNK
      "neo", "ngc", "ngp", "ngpc",
      // Outros
      "pce", "sgx", "col", "a26", "a78", "lnx", "vb", "wsc", "ws",
      // Compactados
      "zip", "7z", "rar"
    )

    // Mapeamento de extensão para console padrão
    val EXTENSAO_PARA_CONSOLE = mapOf(
      "nes" to "NES",
      "fds" to "NES",
      "sfc" to "SNES",
      "smc" to "SNES",
      "n64" to "N64",
      "z64" to "N64",
      "v64" to "N64",
      "gb" to "GB",
      "gbc" to "GBC",
      "gba" to "GBA",
      "md" to "MegaDrive",
      "gen" to "MegaDrive",
      "sms" to "MasterSystem",
      "gg" to "GameGear",
      "cue" to "PS1",
      "iso" to "PS1",
      "neo" to "NeoGeo"
    )
  }

  private var pendingPromise: Promise? = null
  private var pendingRequestCode: Int = 0
  private val scope = CoroutineScope(Dispatchers.IO + SupervisorJob())
  private val cacheDocs = mutableMapOf<String, DocumentFile>()

  private val activityEventListener: ActivityEventListener = object : BaseActivityEventListener() {
    override fun onActivityResult(activity: Activity?, requestCode: Int, resultCode: Int, data: Intent?) {
      val promise = pendingPromise
      if (promise == null || requestCode != pendingRequestCode) return

      pendingPromise = null
      pendingRequestCode = 0

      if (resultCode != Activity.RESULT_OK || data == null) {
        promise.reject("CANCELLED", "Operação cancelada pelo usuário")
        return
      }

      when (requestCode) {
        REQUEST_OPEN_TREE -> handleDirectoryResult(promise, data)
        REQUEST_PICK_FILE -> handleSingleFileResult(promise, data)
        REQUEST_PICK_MULTIPLE_FILES -> handleMultipleFilesResult(promise, data)
      }
    }
  }

  init {
    reactContext.addActivityEventListener(activityEventListener)
  }

  override fun getName(): String = "StorageAccess"

  // ==================== MÉTODOS PÚBLICOS ====================

  /**
   * Abre seletor para escolher diretório de ROMs
   */
  @ReactMethod
  fun selectRomsDirectory(promise: Promise) {
    val activity = currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Activity não disponível")
      return
    }

    if (pendingPromise != null) {
      promise.reject("IN_PROGRESS", "Operação em andamento")
      return
    }

    pendingPromise = promise
    pendingRequestCode = REQUEST_OPEN_TREE

    try {
      val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        addFlags(Intent.FLAG_GRANT_PREFIX_URI_PERMISSION)

        // URI inicial persistida
        getPersistedTreeUri()?.let {
          putExtra(DocumentsContract.EXTRA_INITIAL_URI, Uri.parse(it))
        }
      }
      activity.startActivityForResult(intent, REQUEST_OPEN_TREE)
      Log.i(TAG, "Seletor de diretório aberto")
    } catch (e: Exception) {
      pendingPromise = null
      promise.reject("OPEN_FAILED", "Falha ao abrir seletor", e)
    }
  }

  /**
   * Abre seletor para escolher um arquivo
   */
  @ReactMethod
  fun pickFile(promise: Promise) {
    val activity = currentActivity ?: run {
      promise.reject("NO_ACTIVITY", "Activity não disponível")
      return
    }

    if (pendingPromise != null) {
      promise.reject("IN_PROGRESS", "Operação em andamento")
      return
    }

    pendingPromise = promise
    pendingRequestCode = REQUEST_PICK_FILE

    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "*/*"
      putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/octet-stream", "*/*"))
    }
    activity.startActivityForResult(intent, REQUEST_PICK_FILE)
  }

  /**
   * Abre seletor para escolher múltiplos arquivos
   */
  @ReactMethod
  fun pickMultipleFiles(promise: Promise) {
    val activity = currentActivity ?: run {
      promise.reject("NO_ACTIVITY", "Activity não disponível")
      return
    }

    if (pendingPromise != null) {
      promise.reject("IN_PROGRESS", "Operação em andamento")
      return
    }

    pendingPromise = promise
    pendingRequestCode = REQUEST_PICK_MULTIPLE_FILES

    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "*/*"
      putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
      putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/octet-stream", "*/*"))
    }
    activity.startActivityForResult(intent, REQUEST_PICK_MULTIPLE_FILES)
  }

  /**
   * Obtém URI do diretório de ROMs selecionado
   */
  @ReactMethod
  fun getSelectedRomsDirectory(promise: Promise) {
    val uri = getPersistedTreeUri()
    promise.resolve(uri)
  }

  /**
   * Lista todas as ROMs no diretório selecionado
   */
  @ReactMethod
  fun listRomsInSelectedDirectory(promise: Promise) {
    scope.launch {
      try {
        val result = listRomsRecursivo()
        withContext(Dispatchers.Main) {
          promise.resolve(result)
        }
      } catch (e: Exception) {
        withContext(Dispatchers.Main) {
          promise.reject("LIST_FAILED", "Falha ao listar ROMs", e)
        }
      }
    }
  }

  /**
   * Lista ROMs em uma URI específica
   */
  @ReactMethod
  fun listRomsInUri(uriString: String, promise: Promise) {
    scope.launch {
      try {
        val uri = Uri.parse(uriString)
        val result = listRomsInUriRecursivo(uri)
        withContext(Dispatchers.Main) {
          promise.resolve(result)
        }
      } catch (e: Exception) {
        withContext(Dispatchers.Main) {
          promise.reject("LIST_FAILED", "Falha ao listar ROMs", e)
        }
      }
    }
  }

  /**
   * Importa URI para armazenamento interno
   */
  @ReactMethod
  fun importUriToInternal(sourceUri: String, preferredName: String?, promise: Promise) {
    scope.launch {
      try {
        val uri = Uri.parse(sourceUri)
        val fileName = preferredName?.takeIf { it.isNotBlank() }
          ?: resolveFileName(uri)
          ?: "rom_${System.currentTimeMillis()}"

        val sanitizedName = sanitizeFileName(fileName)
        val destFile = File(reactContext.filesDir, "roms/$sanitizedName")

        // Criar diretório se não existir
        destFile.parentFile?.mkdirs()

        // Copiar arquivo
        if (!destFile.exists()) {
          copyUriToFile(uri, destFile)
        }

        val destUri = "file://${destFile.absolutePath}"
        Log.i(TAG, "ROM importada: $destUri")

        withContext(Dispatchers.Main) {
          promise.resolve(destUri)
        }
      } catch (e: Exception) {
        Log.e(TAG, "Erro ao importar ROM", e)
        withContext(Dispatchers.Main) {
          promise.reject("IMPORT_FAILED", "Falha ao importar ROM", e)
        }
      }
    }
  }

  /**
   * Lê asset como texto
   */
  @ReactMethod
  fun readAssetAsText(assetPath: String, promise: Promise) {
    try {
      val text = reactContext.assets.open(assetPath).use { input ->
        input.bufferedReader().readText()
      }
      promise.resolve(text)
    } catch (e: Exception) {
      promise.reject("ASSET_ERROR", "Falha ao ler asset: $assetPath", e)
    }
  }

  /**
   * Verifica se uma URI é uma ROM
   */
  @ReactMethod
  fun isRomFile(uriString: String, promise: Promise) {
    try {
      val uri = Uri.parse(uriString)
      val fileName = DocumentFile.fromSingleUri(reactContext, uri)?.name
        ?: uri.lastPathSegment ?: ""
      val extension = fileName.substringAfterLast('.', "").lowercase()
      val isRom = EXTENSOES_ROM.contains(extension)
      promise.resolve(isRom)
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }

  /**
   * Obtém informações detalhadas de um arquivo
   */
  @ReactMethod
  fun getFileInfo(uriString: String, promise: Promise) {
    try {
      val uri = Uri.parse(uriString)
      val docFile = DocumentFile.fromSingleUri(reactContext, uri)

      if (docFile == null || !docFile.exists()) {
        promise.reject("FILE_NOT_FOUND", "Arquivo não encontrado")
        return
      }

      val extension = docFile.name?.substringAfterLast('.', "")?.lowercase() ?: ""
      val console = EXTENSAO_PARA_CONSOLE[extension] ?: "Desconhecido"

      val result = Arguments.createMap().apply {
        putString("uri", uriString)
        putString("name", docFile.name)
        putBoolean("isDirectory", docFile.isDirectory)
        putBoolean("isFile", docFile.isFile)
        putBoolean("canRead", docFile.canRead())
        putBoolean("canWrite", docFile.canWrite())
        putDouble("size", docFile.length().toDouble())
        putString("extension", extension)
        putString("console", console)
        putDouble("lastModified", docFile.lastModified().toDouble())
      }
      promise.resolve(result)
    } catch (e: Exception) {
      promise.reject("INFO_ERROR", "Falha ao obter info do arquivo", e)
    }
  }

  /**
   * Limpa cache de documentos
   */
  @ReactMethod
  fun clearCache(promise: Promise) {
    cacheDocs.clear()
    promise.resolve(true)
  }

  // ==================== MÉTODOS PRIVADOS ====================

  private fun handleDirectoryResult(promise: Promise, data: Intent) {
    val treeUri = data.data ?: run {
      promise.reject("NO_URI", "URI não fornecida")
      return
    }

    try {
      // Persistir permissão
      val flags = data.flags and (Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
      reactContext.contentResolver.takePersistableUriPermission(treeUri, flags)
      persistTreeUri(treeUri.toString())

      Log.i(TAG, "Diretório selecionado: $treeUri")
      promise.resolve(treeUri.toString())
    } catch (e: Exception) {
      promise.reject("PERMISSION_ERROR", "Falha ao persistir permissão", e)
    }
  }

  private fun handleSingleFileResult(promise: Promise, data: Intent) {
    val uri = data.data ?: run {
      promise.reject("NO_URI", "URI não fornecida")
      return
    }
    promise.resolve(uri.toString())
  }

  private fun handleMultipleFilesResult(promise: Promise, data: Intent) {
    val uris = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN_MR2) {
      data.clipData?.let { clipData ->
        (0 until clipData.itemCount).map { clipData.getItemAt(it).uri.toString() }
      } ?: data.data?.let { listOf(it.toString()) } ?: emptyList()
    } else {
      data.data?.let { listOf(it.toString()) } ?: emptyList()
    }

    val result = Arguments.createArray()
    uris.forEach { result.pushString(it) }
    promise.resolve(result)
  }

  private suspend fun listRomsRecursivo(): WritableArray = withContext(Dispatchers.IO) {
    val result = Arguments.createArray()
    val treeUriStr = getPersistedTreeUri() ?: return@withContext result

    try {
      val treeUri = Uri.parse(treeUriStr)
      val rootDoc = getDocumentFile(treeUri)

      if (rootDoc != null && rootDoc.exists()) {
        scanDirectory(rootDoc, result)
      }

      Log.i(TAG, "Scan concluído: ${result.size()} ROMs encontradas")
    } catch (e: Exception) {
      Log.e(TAG, "Erro no scan", e)
    }

    return@withContext result
  }

  private suspend fun listRomsInUriRecursivo(uri: Uri): WritableArray = withContext(Dispatchers.IO) {
    val result = Arguments.createArray()
    val docFile = getDocumentFile(uri)

    if (docFile != null && docFile.exists()) {
      scanDirectory(docFile, result)
    }

    return@withContext result
  }

  private fun scanDirectory(docFile: DocumentFile, result: WritableArray) {
    for (child in docFile.listFiles()) {
      try {
        if (child.isDirectory) {
          scanDirectory(child, result)
        } else {
          val name = child.name ?: continue
          val extension = name.substringAfterLast('.', "").lowercase()

          if (EXTENSOES_ROM.contains(extension)) {
            val map = Arguments.createMap().apply {
              putString("uri", child.uri.toString())
              putString("name", name)
              putString("extension", extension)
              putString("console", EXTENSAO_PARA_CONSOLE[extension] ?: "Desconhecido")
              putDouble("size", child.length().toDouble())
              putDouble("lastModified", child.lastModified().toDouble())
            }
            result.pushMap(map)
          }
        }
      } catch (e: Exception) {
        Log.w(TAG, "Erro ao processar: ${child.name}", e)
      }
    }
  }

  private fun getDocumentFile(uri: Uri): DocumentFile? {
    val key = uri.toString()
    if (cacheDocs.containsKey(key)) {
      return cacheDocs[key]
    }

    val docFile = DocumentFile.fromTreeUri(reactContext, uri)
      ?: DocumentFile.fromSingleUri(reactContext, uri)

    if (docFile != null) {
      cacheDocs[key] = docFile
    }

    return docFile
  }

  private fun copyUriToFile(sourceUri: Uri, destFile: File) {
    reactContext.contentResolver.openInputStream(sourceUri).use { input ->
      if (input == null) {
        throw IllegalStateException("Não foi possível abrir InputStream para $sourceUri")
      }
      FileOutputStream(destFile).use { output ->
        copyStream(input, output)
      }
    }
  }

  private fun copyStream(input: InputStream, output: FileOutputStream) {
    val buffer = ByteArray(8192)
    var bytesRead: Int
    while (input.read(buffer).also { bytesRead = it } != -1) {
      output.write(buffer, 0, bytesRead)
    }
    output.flush()
  }

  private fun resolveFileName(uri: Uri): String? {
    return DocumentFile.fromSingleUri(reactContext, uri)?.name
      ?: uri.lastPathSegment?.substringAfterLast('/')
  }

  private fun sanitizeFileName(fileName: String): String {
    return fileName
      .replace(Regex("[^a-zA-Z0-9._-]"), "_")
      .replace(Regex("_+"), "_")
      .trim('_')
  }

  private fun getPersistedTreeUri(): String? {
    return reactContext.getSharedPreferences(PREFS_NAME, 0)
      .getString(KEY_ROMS_TREE_URI, null)
  }

  private fun persistTreeUri(uri: String) {
    reactContext.getSharedPreferences(PREFS_NAME, 0)
      .edit()
      .putString(KEY_ROMS_TREE_URI, uri)
      .apply()
  }
}