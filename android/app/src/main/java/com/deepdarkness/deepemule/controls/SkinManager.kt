/**
 * Deep Emule 2026 - Sistema Avançado de Skins e Temas
 * @module SkinManager
 * @description Gerenciamento completo de skins para botões com suporte a temas, animações e cache inteligente
 * @version 3.0.0
 * @since 2026-05-07
 */

package com.deepdarkness.deepemule.controls

import android.animation.Animator
import android.animation.AnimatorInflater
import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.*
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.LayerDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.util.JsonReader
import android.util.Log
import android.view.View
import android.view.animation.AccelerateDecelerateInterpolator
import android.widget.ImageButton
import android.widget.ImageView
import androidx.core.content.ContextCompat
import androidx.core.graphics.drawable.DrawableCompat
import androidx.core.view.ViewCompat
import com.bumptech.glide.Glide
import com.bumptech.glide.load.engine.DiskCacheStrategy
import com.bumptech.glide.request.target.CustomTarget
import com.bumptech.glide.request.transition.Transition
import kotlinx.coroutines.*
import java.io.File
import java.io.InputStreamReader
import java.lang.ref.WeakReference
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.locks.ReentrantReadWriteLock
import kotlin.concurrent.read
import kotlin.concurrent.write

// ==================== TIPOS ====================

enum class SkinType {
    LIGHT, DARK, NEON, RETRO, CUSTOM
}

enum class ButtonState {
    NORMAL, PRESSED, DISABLED, SELECTED, HIGHLIGHTED
}

enum class AnimationType {
    NONE, FADE, SCALE, PRESS, RIPPLE, GLOW, BOUNCE
}

data class SkinConfig(
    val name: String = "default",
    val type: SkinType = SkinType.DARK,
    val primaryColor: String = "#FFD700",
    val secondaryColor: String = "#FF4B4B",
    val backgroundColor: String = "#1a1a1a",
    val textColor: String = "#FFFFFF",
    val accentColor: String = "#00FFFF",
    val buttonRadius: Float = 25f,
    val buttonSpacing: Float = 16f,
    val useImages: Boolean = true,
    val enableAnimations: Boolean = true,
    val animationDuration: Long = 150L,
    val hapticFeedback: Boolean = true,
    val soundEffects: Boolean = true
)

data class ButtonSkin(
    val buttonId: String,
    val normalDrawable: String? = null,
    val pressedDrawable: String? = null,
    val disabledDrawable: String? = null,
    val selectedDrawable: String? = null,
    val highlightedDrawable: String? = null,
    val color: String? = null,
    val pressedColor: String? = null,
    val text: String? = null,
    val textSize: Float? = null,
    val animation: AnimationType = AnimationType.PRESS,
    val scale: Float = 0.95f
)

interface SkinLoadListener {
    fun onSkinLoaded(buttonId: String)
    fun onSkinError(buttonId: String, error: String)
    fun onAllSkinsLoaded()
}

// ==================== SKIN MANAGER PREMIUM ====================

class SkinManager(private val context: Context) {

    companion object {
        private const val TAG = "SkinManager"
        private const val SKINS_BASE_PATH = "skins"
        private const val CACHE_SIZE = 50
        private val BUTTON_IDS = listOf(
            "a", "b", "x", "y", "start", "select",
            "l", "r", "l1", "r1", "l2", "r2",
            "up", "down", "left", "right",
            "analog_left", "analog_right", "dpad"
        )
    }

    // ==================== PROPRIEDADES ====================
    private val skinCache = ConcurrentHashMap<String, SkinData>()
    private val bitmapCache = ConcurrentHashMap<String, WeakReference<Bitmap>>()
    private val loadLock = ReentrantReadWriteLock()
    private var currentConsole: String = "generic"
    private var currentConfig: SkinConfig = SkinConfig()
    private var isDisposed = false

    // Coroutines scope
    private val scope = CoroutineScope(Dispatchers.IO + SupervisorJob())

    // State tracking
    private val pressedState = mutableMapOf<String, Boolean>()
    private val buttonAnimations = mutableMapOf<String, AnimatorSet>()

    // Callbacks
    private var loadListeners = mutableListOf<SkinLoadListener>()
    private var onThemeChangeListener: ((SkinConfig) -> Unit)? = null

    // Glide request options
    private val glideOptions = com.bumptech.glide.request.RequestOptions()
        .diskCacheStrategy(DiskCacheStrategy.ALL)
        .centerCrop()

    // ==================== INICIALIZAÇÃO ====================

    init {
        loadDefaultConfig()
        setupPreload()
    }

    private fun loadDefaultConfig() {
        currentConfig = loadConfigFromAssets("config/skin_config.json") ?: SkinConfig()
    }

    private fun setupPreload() {
        // Pré-carregar recursos básicos
        scope.launch {
            BUTTON_IDS.forEach { buttonId ->
                preloadButtonSkin(buttonId)
            }
        }
    }

    // ==================== CONFIGURAÇÃO ====================

    /**
     * Define o console atual e carrega as skins correspondentes
     */
    suspend fun setConsole(consoleName: String): Boolean {
        val normalized = consoleName.lowercase().trim()

        return withContext(Dispatchers.IO) {
            if (currentConsole == normalized) return@withContext true

            loadLock.write {
                clearCache()
                currentConsole = normalized
            }

            // Carregar config específica do console
            val consoleConfig = loadConfigFromAssets("$SKINS_BASE_PATH/$currentConsole/config.json")
            if (consoleConfig != null) {
                currentConfig = consoleConfig
            }

            // Pré-carregar skins
            preloadConsoleSkins()

            withContext(Dispatchers.Main) {
                onThemeChangeListener?.invoke(currentConfig)
            }

            Log.d(TAG, "Skin alterada para: $currentConsole (${currentConfig.type})")
            true
        }
    }

    /**
     * Aplica skin a qualquer View (Button, ImageButton, etc.)
     */
    fun applySkinToView(
        view: View,
        libretroId: String,
        listener: SkinLoadListener? = null
    ) {
        val cleanId = libretroId.lowercase().trim()

        scope.launch(Dispatchers.Main) {
            try {
                val skin = loadButtonSkin(cleanId)

                if (currentConfig.useImages && skin.normalDrawable != null) {
                    loadImageDrawable(skin.normalDrawable) { drawable ->
                        when (view) {
                            is ImageButton -> view.setImageDrawable(drawable)
                            is com.google.android.material.button.MaterialButton -> {
                                view.icon = drawable
                                view.text = "" // Remove texto se houver imagem
                            }
                            else -> view.background = drawable
                        }
                        setupViewAppearance(view, skin, false)
                    }
                } else {
                    // Fallback para cor sólida ou texto
                    setupViewWithColor(view, skin)
                }

                // Configurar ripple e estados
                setupViewStates(view, skin)

                listener?.onSkinLoaded(cleanId)

            } catch (e: Exception) {
                Log.e(TAG, "Erro ao aplicar skin para $cleanId", e)
                setupViewWithColor(view, getDefaultSkin(cleanId))
                listener?.onSkinError(cleanId, e.message ?: "Unknown error")
            }
        }
    }

    /**
     * Mantido para compatibilidade, agora chama applySkinToView
     */
    fun applySkinToButton(
        button: ImageButton,
        libretroId: String,
        listener: SkinLoadListener? = null
    ) {
        applySkinToView(button, libretroId, listener)
    }

    /**
     * Aplica skin com animação
     */
    fun applySkinWithAnimation(
        button: ImageButton,
        libretroId: String,
        animation: AnimationType = AnimationType.SCALE
    ) {
        applySkinToButton(button, libretroId, object : SkinLoadListener {
            override fun onSkinLoaded(buttonId: String) {
                playButtonAnimation(button, animation)
            }

            override fun onSkinError(buttonId: String, error: String) {
                playButtonAnimation(button, AnimationType.NONE)
            }

            override fun onAllSkinsLoaded() {}
        })
    }

    /**
     * Obtém a cor de um botão para um estado específico
     */
    fun getButtonColor(buttonId: String, state: ButtonState = ButtonState.NORMAL): Int {
        val skin = getCachedSkin(buttonId)
        val colorString = when (state) {
            ButtonState.NORMAL -> skin?.color ?: currentConfig.primaryColor
            ButtonState.PRESSED -> skin?.pressedColor ?: currentConfig.secondaryColor
            ButtonState.DISABLED -> "#666666"
            ButtonState.SELECTED -> currentConfig.accentColor
            ButtonState.HIGHLIGHTED -> currentConfig.primaryColor
        }

        return try {
            Color.parseColor(colorString)
        } catch (e: Exception) {
            Color.parseColor("#FFD700")
        }
    }

    // ==================== LOADING DE SKINS ====================

    private suspend fun loadButtonSkin(buttonId: String): ButtonSkin {
        return withContext(Dispatchers.IO) {
            val cacheKey = "${currentConsole}_$buttonId"

            loadLock.read {
                skinCache[cacheKey]?.let { return@withContext it.skin }
            }

            val skin = loadSkinFromAssets(buttonId) ?: getDefaultSkin(buttonId)

            loadLock.write {
                skinCache[cacheKey] = SkinData(skin, System.currentTimeMillis())
                // Limitar tamanho do cache
                if (skinCache.size > CACHE_SIZE) {
                    val oldest = skinCache.minByOrNull { it.value.timestamp }
                    oldest?.let { skinCache.remove(it.key) }
                }
            }

            skin
        }
    }

    private fun loadSkinFromAssets(buttonId: String): ButtonSkin? {
        return try {
            val path = "$SKINS_BASE_PATH/$currentConsole/buttons/$buttonId.json"
            val inputStream = context.assets.open(path)
            JsonReader(InputStreamReader(inputStream)).use { reader ->
                parseButtonSkin(reader, buttonId)
            }
        } catch (e: Exception) {
            null
        }
    }

    private fun loadConfigFromAssets(path: String): SkinConfig? {
        return try {
            val inputStream = context.assets.open(path)
            JsonReader(InputStreamReader(inputStream)).use { reader ->
                parseSkinConfig(reader)
            }
        } catch (e: Exception) {
            null
        }
    }

    private fun parseSkinConfig(reader: JsonReader): SkinConfig? {
        var name = "default"
        var type = SkinType.DARK
        var primaryColor = "#FFD700"
        var secondaryColor = "#FF4B4B"
        var backgroundColor = "#1a1a1a"
        var textColor = "#FFFFFF"
        var accentColor = "#00FFFF"
        var buttonRadius = 25f
        var buttonSpacing = 16f
        var useImages = true
        var enableAnimations = true
        var animationDuration = 150L
        var hapticFeedback = true
        var soundEffects = true

        reader.beginObject()
        while (reader.hasNext()) {
            when (reader.nextName()) {
                "name" -> name = reader.nextString()
                "type" -> type = SkinType.valueOf(reader.nextString().uppercase())
                "primaryColor" -> primaryColor = reader.nextString()
                "secondaryColor" -> secondaryColor = reader.nextString()
                "backgroundColor" -> backgroundColor = reader.nextString()
                "textColor" -> textColor = reader.nextString()
                "accentColor" -> accentColor = reader.nextString()
                "buttonRadius" -> buttonRadius = reader.nextDouble().toFloat()
                "buttonSpacing" -> buttonSpacing = reader.nextDouble().toFloat()
                "useImages" -> useImages = reader.nextBoolean()
                "enableAnimations" -> enableAnimations = reader.nextBoolean()
                "animationDuration" -> animationDuration = reader.nextLong()
                "hapticFeedback" -> hapticFeedback = reader.nextBoolean()
                "soundEffects" -> soundEffects = reader.nextBoolean()
                else -> reader.skipValue()
            }
        }
        reader.endObject()

        return SkinConfig(
            name, type, primaryColor, secondaryColor, backgroundColor,
            textColor, accentColor, buttonRadius, buttonSpacing,
            useImages, enableAnimations, animationDuration, hapticFeedback, soundEffects
        )
    }

    private fun parseButtonSkin(reader: JsonReader, buttonId: String): ButtonSkin {
        var normalDrawable: String? = null
        var pressedDrawable: String? = null
        var disabledDrawable: String? = null
        var selectedDrawable: String? = null
        var highlightedDrawable: String? = null
        var color: String? = null
        var pressedColor: String? = null
        var text: String? = null
        var textSize: Float? = null
        var animation = AnimationType.PRESS
        var scale = 0.95f

        reader.beginObject()
        while (reader.hasNext()) {
            when (reader.nextName()) {
                "normalDrawable" -> normalDrawable = reader.nextString()
                "pressedDrawable" -> pressedDrawable = reader.nextString()
                "disabledDrawable" -> disabledDrawable = reader.nextString()
                "selectedDrawable" -> selectedDrawable = reader.nextString()
                "highlightedDrawable" -> highlightedDrawable = reader.nextString()
                "color" -> color = reader.nextString()
                "pressedColor" -> pressedColor = reader.nextString()
                "text" -> text = reader.nextString()
                "textSize" -> textSize = reader.nextDouble().toFloat()
                "animation" -> animation = AnimationType.valueOf(reader.nextString().uppercase())
                "scale" -> scale = reader.nextDouble().toFloat()
                else -> reader.skipValue()
            }
        }
        reader.endObject()

        return ButtonSkin(
            buttonId, normalDrawable, pressedDrawable, disabledDrawable,
            selectedDrawable, highlightedDrawable, color, pressedColor,
            text, textSize, animation, scale
        )
    }

    private fun getDefaultSkin(buttonId: String): ButtonSkin {
        return ButtonSkin(
            buttonId = buttonId,
            color = currentConfig.primaryColor,
            pressedColor = currentConfig.secondaryColor,
            text = buttonId.uppercase(),
            textSize = 14f,
            animation = AnimationType.PRESS,
            scale = 0.95f
        )
    }

    // ==================== IMAGE LOADING ====================

    private fun loadImageDrawable(
        path: String,
        onLoaded: (Drawable) -> Unit
    ) {
        // Tentar múltiplos caminhos para compatibilidade
        val cleanPath = path.removePrefix("${currentConsole}_btn_")
        val possiblePaths = listOf(
            "$SKINS_BASE_PATH/$currentConsole/images/$path",
            "$SKINS_BASE_PATH/$currentConsole/images/$cleanPath",
            "overlays/gamepads/$currentConsole/img/$path",
            "overlays/gamepads/$currentConsole/img/$cleanPath"
        )

        findAndLoadImage(possiblePaths, 0, onLoaded)
    }

    private fun findAndLoadImage(paths: List<String>, index: Int, onLoaded: (Drawable) -> Unit) {
        if (index >= paths.size) return

        val fullPath = paths[index]

        // Verificar cache
        bitmapCache[fullPath]?.get()?.let { bitmap ->
            onLoaded(BitmapDrawable(context.resources, bitmap))
            return
        }

        // Tentar carregar com Glide
        Glide.with(context)
            .asBitmap()
            .load("file:///android_asset/$fullPath")
            .apply(glideOptions)
            .into(object : CustomTarget<Bitmap>() {
                override fun onResourceReady(resource: Bitmap, transition: Transition<in Bitmap>?) {
                    bitmapCache[fullPath] = WeakReference(resource)
                    onLoaded(BitmapDrawable(context.resources, resource))
                }

                override fun onLoadCleared(placeholder: Drawable?) {
                    // Se falhar, tenta o próximo caminho
                    findAndLoadImage(paths, index + 1, onLoaded)
                }

                override fun onLoadFailed(errorDrawable: Drawable?) {
                    super.onLoadFailed(errorDrawable)
                    // Se falhar, tenta o próximo caminho
                    findAndLoadImage(paths, index + 1, onLoaded)
                }
            })
    }

    // ==================== UI SETUP ====================

    private fun setupViewWithColor(view: View, skin: ButtonSkin) {
        val normalColor = getButtonColor(skin.buttonId, ButtonState.NORMAL)
        val pressedColor = getButtonColor(skin.buttonId, ButtonState.PRESSED)

        val drawable = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(normalColor)
            cornerRadius = currentConfig.buttonRadius
            setStroke(2, Color.parseColor("#FFFFFF").let { Color.argb(80, Color.red(it), Color.green(it), Color.blue(it)) })
        }

        if (view is ImageButton) {
            view.setImageDrawable(null)
        }
        view.background = drawable

        // Muda cor ao pressionar
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            val rippleDrawable = RippleDrawable(
                ColorStateList.valueOf(pressedColor),
                drawable,
                null
            )
            view.background = rippleDrawable
        }
        
        // Se for MaterialButton e tiver texto na skin
        if (view is com.google.android.material.button.MaterialButton) {
            skin.text?.let { view.text = it }
            skin.textSize?.let { view.textSize = it }
        }
    }

    private fun setupViewAppearance(view: View, skin: ButtonSkin, isPressed: Boolean) {
        if (view is ImageView) {
            view.scaleType = ImageView.ScaleType.FIT_CENTER
            view.setPadding(8, 8, 8, 8)
        }

        if (currentConfig.enableAnimations) {
            ViewCompat.setHasTransientState(view, true)
        }
    }

    private fun setupViewStates(view: View, skin: ButtonSkin) {
        val buttonId = skin.buttonId

        view.setOnTouchListener { _, event ->
            when (event.action) {
                android.view.MotionEvent.ACTION_DOWN -> {
                    pressedState[buttonId] = true
                    animateButtonPress(view, skin, true)
                    triggerHapticFeedback(buttonId)
                }
                android.view.MotionEvent.ACTION_UP, android.view.MotionEvent.ACTION_CANCEL -> {
                    pressedState[buttonId] = false
                    animateButtonPress(view, skin, false)
                }
            }
            false
        }
    }

    private fun animateButtonPress(button: View, skin: ButtonSkin, pressed: Boolean) {
        if (!currentConfig.enableAnimations) return

        val animator = when (skin.animation) {
            AnimationType.SCALE -> {
                ObjectAnimator.ofFloat(
                    button,
                    "scaleX",
                    if (pressed) skin.scale else 1f
                ).apply {
                    duration = currentConfig.animationDuration
                    interpolator = AccelerateDecelerateInterpolator()
                }.also { scaleAnim ->
                    ObjectAnimator.ofFloat(
                        button,
                        "scaleY",
                        if (pressed) skin.scale else 1f
                    ).apply {
                        duration = currentConfig.animationDuration
                        interpolator = AccelerateDecelerateInterpolator()
                    }.start()
                }
            }

            AnimationType.FADE -> {
                ObjectAnimator.ofFloat(
                    button,
                    "alpha",
                    if (pressed) 0.7f else 1f
                ).apply {
                    duration = currentConfig.animationDuration
                }
            }

            AnimationType.GLOW -> {
                // Animação de glow via elevation
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    ObjectAnimator.ofFloat(
                        button,
                        "elevation",
                        if (pressed) 20f else 5f
                    ).apply {
                        duration = currentConfig.animationDuration
                        interpolator = AccelerateDecelerateInterpolator()
                    }
                } else {
                    null
                }
            }

            else -> null
        }

        animator?.start()

        // Reset após animação
        if (!pressed) {
            button.postDelayed({
                button.scaleX = 1f
                button.scaleY = 1f
                button.alpha = 1f
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    button.elevation = 5f
                }
            }, currentConfig.animationDuration)
        }
    }

    private fun playButtonAnimation(button: ImageButton, animation: AnimationType) {
        if (!currentConfig.enableAnimations) return

        val anim = when (animation) {
            AnimationType.BOUNCE -> {
                AnimatorSet().apply {
                    val scaleDown = ObjectAnimator.ofFloat(button, "scaleX", 1f, 0.9f, 1f)
                    val scaleDownY = ObjectAnimator.ofFloat(button, "scaleY", 1f, 0.9f, 1f)
                    playTogether(scaleDown, scaleDownY)
                    duration = currentConfig.animationDuration
                    interpolator = AccelerateDecelerateInterpolator()
                }
            }
            AnimationType.RIPPLE -> {
                // Ripple effect via android:background
                null
            }
            else -> null
        }

        anim?.start()
    }

    private fun triggerHapticFeedback(buttonId: String) {
        if (currentConfig.hapticFeedback) {
            // Haptic feedback será gerenciado pelo HapticManager
            Log.d(TAG, "Haptic feedback para: $buttonId")
        }
    }

    // ==================== CACHE MANAGEMENT ====================

    private fun getCachedSkin(buttonId: String): ButtonSkin? {
        val cacheKey = "${currentConsole}_$buttonId"
        return skinCache[cacheKey]?.skin
    }

    private fun preloadConsoleSkins() {
        scope.launch {
            BUTTON_IDS.forEach { buttonId ->
                preloadButtonSkin(buttonId)
            }
        }
    }

    private suspend fun preloadButtonSkin(buttonId: String) {
        try {
            loadButtonSkin(buttonId)
        } catch (e: Exception) {
            Log.w(TAG, "Não foi possível pré-carregar skin para $buttonId")
        }
    }

    fun clearCache() {
        loadLock.write {
            // Reciclar bitmaps
            bitmapCache.values.forEach {
                it.get()?.recycle()
            }
            bitmapCache.clear()
            skinCache.clear()
        }

        // Forçar GC
        System.gc()

        Log.d(TAG, "Cache de skins limpo")
    }

    // ==================== UTILITÁRIOS ====================

    fun addLoadListener(listener: SkinLoadListener) {
        loadListeners.add(listener)
    }

    fun removeLoadListener(listener: SkinLoadListener) {
        loadListeners.remove(listener)
    }

    fun setOnThemeChangeListener(listener: (SkinConfig) -> Unit) {
        onThemeChangeListener = listener
    }

    fun getCurrentConfig(): SkinConfig = currentConfig

    fun getCurrentConsole(): String = currentConsole

    fun isSkinLoaded(buttonId: String): Boolean {
        return skinCache.containsKey("${currentConsole}_$buttonId")
    }

    suspend fun reloadSkin(buttonId: String) {
        val cacheKey = "${currentConsole}_$buttonId"
        loadLock.write {
            skinCache.remove(cacheKey)
        }
        loadButtonSkin(buttonId)
    }

    // ==================== CLEANUP ====================

    fun dispose() {
        isDisposed = true
        scope.cancel()
        clearCache()
        buttonAnimations.values.forEach { it.cancel() }
        buttonAnimations.clear()
        loadListeners.clear()
        onThemeChangeListener = null
    }

    // ==================== DATA CLASSES ====================

    private data class SkinData(
        val skin: ButtonSkin,
        val timestamp: Long
    )
}

// ==================== EXTENSIONS ====================

fun SkinManager.applyBatch(
    buttons: Map<ImageButton, String>,
    onComplete: (() -> Unit)? = null
) {
    var remaining = buttons.size
    val listener = object : SkinLoadListener {
        override fun onSkinLoaded(buttonId: String) {
            remaining--
            if (remaining == 0) {
                onComplete?.invoke()
            }
        }

        override fun onSkinError(buttonId: String, error: String) {
            remaining--
            if (remaining == 0) {
                onComplete?.invoke()
            }
        }

        override fun onAllSkinsLoaded() {}
    }

    buttons.forEach { (button, id) ->
        applySkinToButton(button, id, listener)
    }
}

suspend fun SkinManager.setConsoleAndWait(consoleName: String): Boolean {
    return setConsole(consoleName)
}