package com.deepdarkness.deepemule

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.util.Log
import androidx.documentfile.provider.DocumentFile
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream

class StorageAccessModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  companion object {
    private const val TAG = "StorageAccess"
    private const val REQUEST_OPEN_TREE = 4812
    private const val REQUEST_PICK_FILE = 4813
    private const val PREFS_NAME = "deep_emule_storage"
    private const val KEY_ROMS_TREE_URI = "roms_tree_uri"
    private val EXTENSOES_ROM = setOf(
      "nes", "fds", "unif", "unf", "gba", "gb", "gbc", "sfc", "smc", "md", "gen",
      "bin", "sms", "gg", "pce", "cue", "chd", "pbp", "iso", "n64", "z64", "v64", "zip",
      "7z", "32x", "ws", "wsc", "ngp", "ngc"
    )
  }

  private var pendingDirectoryPromise: Promise? = null

  private val activityEventListener: ActivityEventListener = object : BaseActivityEventListener() {
    override fun onActivityResult(activity: Activity?, requestCode: Int, resultCode: Int, data: Intent?) {
      if (requestCode == REQUEST_OPEN_TREE) {
        val promise = pendingDirectoryPromise
        pendingDirectoryPromise = null

        if (promise == null) return

        if (resultCode != Activity.RESULT_OK || data?.data == null) {
          promise.reject("SAF_CANCELLED", "Seleção da pasta de ROMs cancelada.")
          return
        }

        val treeUri = data.data ?: return

        try {
          val flags = data.flags and (Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
          reactContext.contentResolver.takePersistableUriPermission(treeUri, flags)
          salvarTreeUri(treeUri.toString())
          promise.resolve(treeUri.toString())
        } catch (e: Exception) {
          promise.reject("SAF_PERMISSION_ERROR", "Falha ao persistir permissão SAF.", e)
        }
      } else if (requestCode == REQUEST_PICK_FILE) {
        val promise = pendingDirectoryPromise
        pendingDirectoryPromise = null

        if (promise == null) return

        if (resultCode != Activity.RESULT_OK || data?.data == null) {
          promise.reject("PICK_CANCELLED", "Seleção de arquivo cancelada.")
          return
        }

        promise.resolve(data.data.toString())
      }
    }
  }

  init {
    reactContext.addActivityEventListener(activityEventListener)
  }

  override fun getName(): String = "StorageAccess"

  @ReactMethod
  fun selectRomsDirectory(promise: Promise) {
    val activity = currentActivity
    if (activity == null) {
      promise.reject("ACTIVITY_UNAVAILABLE", "Activity atual indisponível para abrir o seletor SAF.")
      return
    }

    if (pendingDirectoryPromise != null) {
      promise.reject("SAF_IN_PROGRESS", "Já existe uma seleção SAF em andamento.")
      return
    }

    pendingDirectoryPromise = promise

    try {
      val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        addFlags(Intent.FLAG_GRANT_PREFIX_URI_PERMISSION)
        val persisted = obterTreeUriPersistida()
        if (persisted != null) {
          putExtra(DocumentsContract.EXTRA_INITIAL_URI, Uri.parse(persisted))
        }
      }
      activity.startActivityForResult(intent, REQUEST_OPEN_TREE)
    } catch (e: Exception) {
      pendingDirectoryPromise = null
      promise.reject("SAF_OPEN_ERROR", "Falha ao abrir seletor SAF.", e)
    }
  }

  @ReactMethod
  fun pickFile(promise: Promise) {
    val activity = currentActivity ?: run {
      promise.reject("ACTIVITY_UNAVAILABLE", "Activity indisponível.")
      return
    }

    pendingDirectoryPromise = promise
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "*/*"
    }
    activity.startActivityForResult(intent, REQUEST_PICK_FILE)
  }

  @ReactMethod
  fun getSelectedRomsDirectory(promise: Promise) {
    promise.resolve(obterTreeUriPersistida())
  }

  @ReactMethod
  fun listRomsInSelectedDirectory(promise: Promise) {
    val treeUriStr = obterTreeUriPersistida()
    if (treeUriStr.isNullOrBlank()) {
      promise.resolve(Arguments.createArray())
      return
    }

    try {
      val treeUri = Uri.parse(treeUriStr)
      val results = Arguments.createArray()
      
      // DocumentFile.fromTreeUri é lento, mas precisamos dele para obter o documentId raiz
      val rootDoc = DocumentFile.fromTreeUri(reactContext, treeUri)
      if (rootDoc == null || !rootDoc.exists()) {
        promise.resolve(results)
        return
      }

      val rootId = DocumentsContract.getTreeDocumentId(treeUri)
      coletarRomsRapido(treeUri, rootId, results)
      
      Log.i(TAG, "SAF_SCAN_COMPLETE games_found=${results.size()}")
      promise.resolve(results)
    } catch (e: Exception) {
      Log.e(TAG, "SAF_SCAN_ERROR", e)
      promise.reject("SAF_SCAN_ERROR", e.message)
    }
  }

  private fun coletarRomsRapido(treeUri: Uri, parentId: String, results: com.facebook.react.bridge.WritableArray) {
    val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentId)
    
    reactContext.contentResolver.query(
      childrenUri,
      arrayOf(
        DocumentsContract.Document.COLUMN_DOCUMENT_ID,
        DocumentsContract.Document.COLUMN_DISPLAY_NAME,
        DocumentsContract.Document.COLUMN_MIME_TYPE
      ),
      null, null, null
    )?.use { cursor ->
      val idIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DOCUMENT_ID)
      val nameIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
      val mimeIdx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_MIME_TYPE)

      while (cursor.moveToNext()) {
        val docId = cursor.getString(idIdx)
        val name = cursor.getString(nameIdx)
        val mime = cursor.getString(mimeIdx)

        if (mime == DocumentsContract.Document.MIME_TYPE_DIR) {
          coletarRomsRapido(treeUri, docId, results)
        } else {
          val ext = name.substringAfterLast('.', "").lowercase()
          if (EXTENSOES_ROM.contains(ext)) {
            val fileUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
            val map = Arguments.createMap().apply {
              putString("uri", fileUri.toString())
              putString("name", name)
              // Dica para o JS sobre a pasta pai (útil para inferir sistema se for ZIP)
              putString("parentId", parentId)
            }
            results.pushMap(map)
          }
        }
      }
    }
  }

  @ReactMethod
  fun importUriToInternal(sourceUri: String, preferredName: String?, promise: Promise) {
    try {
      val origem = Uri.parse(sourceUri)
      val nomeArquivo = sanitizarNome(
        preferredName?.takeIf { it.isNotBlank() }
          ?: resolverNomeArquivo(origem)
          ?: "rom_${System.currentTimeMillis()}"
      )

      val destinoDir = File(reactContext.filesDir, "roms")
      if (!destinoDir.exists()) {
        destinoDir.mkdirs()
      }

      val destino = File(destinoDir, nomeArquivo)
      if (!destino.exists()) {
        copiarUriParaArquivo(origem, destino)
      }

      val destinoUri = "file://${destino.absolutePath.replace('\\', '/')}"
      Log.i(TAG, "ROM_IMPORTED_INTERNAL source=$sourceUri dest=$destinoUri")
      promise.resolve(destinoUri)
    } catch (e: Exception) {
      promise.reject("SAF_IMPORT_ERROR", "Falha ao importar ROM para armazenamento interno.", e)
    }
  }

  private fun obterTreeUriPersistida(): String? {
    return reactContext.getSharedPreferences(PREFS_NAME, 0).getString(KEY_ROMS_TREE_URI, null)
  }

  private fun salvarTreeUri(uri: String) {
    reactContext.getSharedPreferences(PREFS_NAME, 0)
      .edit()
      .putString(KEY_ROMS_TREE_URI, uri)
      .apply()
  }

  private fun coletarRoms(directory: DocumentFile, results: com.facebook.react.bridge.WritableArray) {
    for (entry in directory.listFiles()) {
      try {
        if (entry.isDirectory) {
          coletarRoms(entry, results)
          continue
        }

        val nome = entry.name ?: continue
        val ext = nome.substringAfterLast('.', "").lowercase()
        if (!EXTENSOES_ROM.contains(ext)) {
          continue
        }

        val map = Arguments.createMap().apply {
          putString("uri", entry.uri.toString())
          putString("name", nome)
        }
        results.pushMap(map)
      } catch (e: Exception) {
        Log.w(TAG, "Ignorando entrada SAF inválida: ${entry.uri}", e)
      }
    }
  }

  private fun resolverNomeArquivo(uri: Uri): String? {
    return DocumentFile.fromSingleUri(reactContext, uri)?.name
      ?: uri.lastPathSegment?.substringAfterLast('/')
  }

  private fun copiarUriParaArquivo(origem: Uri, destino: File) {
    reactContext.contentResolver.openInputStream(origem).use { input ->
      if (input == null) {
        throw IllegalStateException("Não foi possível abrir InputStream para $origem")
      }
      FileOutputStream(destino).use { output ->
        copiarStream(input, output)
      }
    }
  }

  private fun copiarStream(input: InputStream, output: FileOutputStream) {
    val buffer = ByteArray(8 * 1024)
    while (true) {
      val read = input.read(buffer)
      if (read <= 0) {
        break
      }
      output.write(buffer, 0, read)
    }
    output.flush()
  }

  private fun sanitizarNome(nome: String): String {
    return nome.replace(Regex("[^a-zA-Z0-9._-]"), "_")
  }
}

