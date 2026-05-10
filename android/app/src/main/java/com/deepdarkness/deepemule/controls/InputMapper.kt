/**
 * Deep Emule 2026 - Sistema Avançado de Mapeamento de Inputs
 * @module InputMapper
 * @description Sistema completo de mapeamento de controles para Libretro com suporte multi-console
 * @version 3.0.0
 * @since 2026-05-07
 */

package com.deepdarkness.deepemule.controls

import android.util.Log
import android.view.MotionEvent
import kotlin.math.*

// ==================== TIPOS AVANÇADOS ====================

/**
 * Enum completo com todos os botões suportados do Libretro
 */
enum class LibretroButton(
    val id: Int,
    val displayName: String,
    val defaultBindings: List<String> = emptyList(),
    val isAnalog: Boolean = false
) {
    // Botões principais (JOYPAD)
    B(0, "B", listOf("b", "circle", "button_b"), false),
    Y(1, "Y", listOf("y", "triangle", "button_y"), false),
    SELECT(2, "Select", listOf("select", "back", "minus", "-"), false),
    START(3, "Start", listOf("start", "forward", "plus", "+"), false),
    UP(4, "Up", listOf("up", "button_up", "dpad_up"), false),
    DOWN(5, "Down", listOf("down", "button_down", "dpad_down"), false),
    LEFT(6, "Left", listOf("left", "button_left", "dpad_left"), false),
    RIGHT(7, "Right", listOf("right", "button_right", "dpad_right"), false),
    A(8, "A", listOf("a", "cross", "button_a"), false),
    X(9, "X", listOf("x", "square", "button_x"), false),
    L(10, "L", listOf("l", "l1", "shoulder_l", "left_shoulder"), false),
    R(11, "R", listOf("r", "r1", "shoulder_r", "right_shoulder"), false),

    // Botões adicionais (trigger)
    L2(12, "L2", listOf("l2", "left_trigger", "trigger_l"), false),
    R2(13, "R2", listOf("r2", "right_trigger", "trigger_r"), false),
    L3(14, "L3", listOf("l3", "left_stick_button", "left_analog_click"), false),
    R3(15, "R3", listOf("r3", "right_stick_button", "right_analog_click"), false),

    // Sticks analógicos (DEVICE_ANALOG)
    LEFT_STICK_X(16, "LeftStick X", listOf("left_stick_x", "analog_l_x"), true),
    LEFT_STICK_Y(17, "LeftStick Y", listOf("left_stick_y", "analog_l_y"), true),
    RIGHT_STICK_X(18, "RightStick X", listOf("right_stick_x", "analog_r_x"), true),
    RIGHT_STICK_Y(19, "RightStick Y", listOf("right_stick_y", "analog_r_y"), true),

    // Botões especiais
    RESET(20, "Reset", listOf("reset", "hard_reset"), false),
    MENU(21, "Menu", listOf("menu", "pause", "escape"), false),

    // Botões extras para consoles específicos
    C_UP(22, "C-Up", listOf("c_up", "cup", "c-up"), false),
    C_DOWN(23, "C-Down", listOf("c_down", "cdown", "c-down"), false),
    C_LEFT(24, "C-Left", listOf("c_left", "cleft", "c-left"), false),
    C_RIGHT(25, "C-Right", listOf("c_right", "cright", "c-right"), false),
    Z(26, "Z", listOf("z", "button_z"), false);

    companion object {
        private val TAG = "LibretroButton"

        // Cache para busca rápida
        private val aliasMap = mutableMapOf<String, LibretroButton>()

        init {
            // Build reverse mapping
            for (button in values()) {
                button.defaultBindings.forEach { alias ->
                    aliasMap[alias.lowercase()] = button
                }
                aliasMap[button.name.lowercase()] = button
                aliasMap[button.displayName.lowercase()] = button
            }
        }

        fun fromString(name: String): LibretroButton? {
            return try {
                valueOf(name.uppercase().replace("-", "_").replace(" ", "_"))
            } catch (e: Exception) {
                aliasMap[name.lowercase().trim()]
            }
        }

        /**
         * Obtém todos os botões analógicos
         */
        fun getAnalogButtons(): List<LibretroButton> {
            return values().filter { it.isAnalog }
        }

        /**
         * Obtém todos os botões digitais
         */
        fun getDigitalButtons(): List<LibretroButton> {
            return values().filter { !it.isAnalog }
        }
    }
}

/**
 * Configuração de mapeamento para um console específico
 */
data class ConsoleMapping(
    val consoleName: String,
    val buttons: List<LibretroButton>,
    val analogSticks: List<LibretroButton> = emptyList(),
    val dpadButtons: List<LibretroButton> = listOf(
        LibretroButton.UP, LibretroButton.DOWN,
        LibretroButton.LEFT, LibretroButton.RIGHT
    ),
    val hasAnalogSticks: Boolean = false,
    val hasShoulderButtons: Boolean = true,
    val hasTriggerButtons: Boolean = false,
    val buttonLayout: ButtonLayout = ButtonLayout.STANDARD
)

/**
 * Layout de botões por console
 */
enum class ButtonLayout {
    STANDARD,      // A/B/X/Y
    NES_LAYOUT,    // A/B apenas
    N64_LAYOUT,    // + C-buttons
    SEGA_LAYOUT,   // A/B/C layout
    NEOGEO_LAYOUT  // A/B/C/D
}

/**
 * Resultado do processamento de input
 */
sealed class InputResult {
    data class ButtonPress(val button: LibretroButton, val pressed: Boolean) : InputResult()
    data class AnalogMove(val stick: Int, val axis: Int, val value: Float) : InputResult()
    data class MultiTouch(val touches: List<TouchPoint>) : InputResult()
    object Ignored : InputResult()
}

data class TouchPoint(
    val id: Int,
    val x: Float,
    val y: Float,
    val pressure: Float = 1f,
    val size: Float = 0f
)

// ==================== INPUT MAPPER PRINCIPAL ====================

/**
 * Mapeador de inputs avançado com suporte multi-touch e gestos
 */
class InputMapper {

    companion object {
        private const val TAG = "InputMapper"
        private const val DEFAULT_DEAD_ZONE = 0.15f
        private const val MAX_ANALOG_VALUE = 1.0f
        private const val ANALOG_SENSITIVITY = 1.2f

        // Mapeamentos por console pré-configurados
        private val consoleMappings = mapOf(
            "NES" to ConsoleMapping(
                consoleName = "NES",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.NES_LAYOUT
            ),

            "SNES" to ConsoleMapping(
                consoleName = "SNES",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.X, LibretroButton.Y,
                    LibretroButton.SELECT, LibretroButton.START,
                    LibretroButton.L, LibretroButton.R
                ),
                hasShoulderButtons = true,
                buttonLayout = ButtonLayout.STANDARD
            ),

            "N64" to ConsoleMapping(
                consoleName = "N64",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.SELECT, LibretroButton.START,
                    LibretroButton.L, LibretroButton.R,
                    LibretroButton.Z,
                    LibretroButton.C_UP, LibretroButton.C_DOWN,
                    LibretroButton.C_LEFT, LibretroButton.C_RIGHT
                ),
                analogSticks = listOf(LibretroButton.LEFT_STICK_X, LibretroButton.LEFT_STICK_Y),
                hasAnalogSticks = true,
                buttonLayout = ButtonLayout.N64_LAYOUT
            ),

            "PS1" to ConsoleMapping(
                consoleName = "PS1",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.X, LibretroButton.Y,
                    LibretroButton.SELECT, LibretroButton.START,
                    LibretroButton.L, LibretroButton.R,
                    LibretroButton.L2, LibretroButton.R2,
                    LibretroButton.L3, LibretroButton.R3
                ),
                analogSticks = listOf(
                    LibretroButton.LEFT_STICK_X, LibretroButton.LEFT_STICK_Y,
                    LibretroButton.RIGHT_STICK_X, LibretroButton.RIGHT_STICK_Y
                ),
                hasAnalogSticks = true,
                hasTriggerButtons = true,
                buttonLayout = ButtonLayout.STANDARD
            ),

            "GB" to ConsoleMapping(
                consoleName = "GameBoy",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.NES_LAYOUT
            ),
            "GBC" to ConsoleMapping(
                consoleName = "GameBoy",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.NES_LAYOUT
            ),
            "GAMEBOY" to ConsoleMapping(
                consoleName = "GameBoy",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.NES_LAYOUT
            ),

            "MEGADRIVE" to ConsoleMapping(
                consoleName = "MegaDrive",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.X, LibretroButton.Y,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.SEGA_LAYOUT
            ),
            "GENESIS" to ConsoleMapping(
                consoleName = "MegaDrive",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.X, LibretroButton.Y,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.SEGA_LAYOUT
            ),
            "MD" to ConsoleMapping(
                consoleName = "MegaDrive",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.X, LibretroButton.Y,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.SEGA_LAYOUT
            ),

            "MASTERSYSTEM" to ConsoleMapping(
                consoleName = "MasterSystem",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.NES_LAYOUT
            ),
            "SMS" to ConsoleMapping(
                consoleName = "MasterSystem",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.NES_LAYOUT
            ),

            "GAMEGEAR" to ConsoleMapping(
                consoleName = "GameGear",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.NES_LAYOUT
            ),

            "NEOGEO" to ConsoleMapping(
                consoleName = "NeoGeo",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.X, LibretroButton.Y,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.NEOGEO_LAYOUT
            ),

            "SEGACD" to ConsoleMapping(
                consoleName = "SegaCD",
                buttons = listOf(
                    LibretroButton.A, LibretroButton.B,
                    LibretroButton.X, LibretroButton.Y,
                    LibretroButton.SELECT, LibretroButton.START
                ),
                hasShoulderButtons = false,
                buttonLayout = ButtonLayout.SEGA_LAYOUT
            )
        )

        // Cache de configurações
        private val mappingCache = mutableMapOf<String, ConsoleMapping>()

        /**
         * Obtém configuração para um console com cache
         */
        fun getConsoleMapping(consoleName: String): ConsoleMapping {
            val normalizedName = consoleName.uppercase().replace(" ", "")

            return mappingCache.getOrPut(normalizedName) {
                consoleMappings[normalizedName] ?: consoleMappings["SNES"] ?: ConsoleMapping(
                    consoleName = consoleName,
                    buttons = emptyList()
                )
            }
        }

        /**
         * Limpa o cache de mapeamentos
         */
        fun clearCache() {
            mappingCache.clear()
        }
    }

    // Estado atual dos botões
    private val buttonStates = mutableMapOf<LibretroButton, Boolean>()
    private val analogStates = mutableMapOf<Pair<Int, Int>, Float>()
    private var lastProcessedTouch = 0L

    // Gesture detection
    private var lastSwipeTime = 0L
    private var swipeStartPoint: TouchPoint? = null

    // Callbacks
    var onButtonPress: ((LibretroButton, Boolean) -> Unit)? = null
    var onAnalogMove: ((Int, Int, Float) -> Unit)? = null
    var onGesture: ((Gesture) -> Unit)? = null

    /**
     * Tipos de gestos suportados
     */
    enum class Gesture {
        SWIPE_UP, SWIPE_DOWN, SWIPE_LEFT, SWIPE_RIGHT,
        DOUBLE_TAP, LONG_PRESS, PINCH_ZOOM, ROTATE
    }

    // ==================== FUNÇÕES PRINCIPAIS ====================

    /**
     * Processa evento de toque e retorna resultados de input
     */
    fun processTouchEvent(
        event: MotionEvent,
        zones: List<TouchZone>,
        consoleName: String? = null
    ): List<InputResult> {
        val results = mutableListOf<InputResult>()
        val currentTime = System.currentTimeMillis()

        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> {
                val pointerIndex = event.actionIndex
                val pointerId = event.getPointerId(pointerIndex)
                val x = event.getX(pointerIndex)
                val y = event.getY(pointerIndex)
                val pressure = event.getPressure(pointerIndex)

                val touchPoint = TouchPoint(pointerId, x, y, pressure)
                results.addAll(processTouchStart(touchPoint, zones, consoleName))

                // Detecta início de swipe
                swipeStartPoint = touchPoint
            }

            MotionEvent.ACTION_MOVE -> {
                for (i in 0 until event.pointerCount) {
                    val pointerId = event.getPointerId(i)
                    val x = event.getX(i)
                    val y = event.getY(i)
                    val pressure = event.getPressure(i)

                    val touchPoint = TouchPoint(pointerId, x, y, pressure)
                    results.addAll(processTouchMove(touchPoint, zones, consoleName))
                }

                // Detecta swipe se houver movimento significativo
                swipeStartPoint?.let { start ->
                    val end = TouchPoint(0, event.getX(0), event.getY(0))
                    if (currentTime - lastSwipeTime > 500) {
                        detectSwipe(start, end)?.let { gesture ->
                            onGesture?.invoke(gesture)
                            results.add(InputResult.Ignored)
                            lastSwipeTime = currentTime
                        }
                        swipeStartPoint = null
                    }
                }
            }

            MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP, MotionEvent.ACTION_CANCEL -> {
                val pointerIndex = event.actionIndex
                val pointerId = event.getPointerId(pointerIndex)
                val x = event.getX(pointerIndex)
                val y = event.getY(pointerIndex)

                val touchPoint = TouchPoint(pointerId, x, y)
                results.addAll(processTouchEnd(touchPoint, zones, consoleName))

                // Long press detection
                if (event.eventTime - event.downTime > 500) {
                    onGesture?.invoke(Gesture.LONG_PRESS)
                }

                swipeStartPoint = null
            }
        }

        lastProcessedTouch = currentTime
        return results
    }

    /**
     * Processa início de toque
     */
    private fun processTouchStart(
        touch: TouchPoint,
        zones: List<TouchZone>,
        consoleName: String?
    ): List<InputResult> {
        val results = mutableListOf<InputResult>()

        for (zone in zones) {
            if (zone.contains(touch.x, touch.y)) {
                when (zone) {
                    is TouchZone.Button -> {
                        val button = mapButtonName(zone.buttonId, consoleName)
                        button?.let {
                            onButtonPress?.invoke(it, true)
                            results.add(InputResult.ButtonPress(it, true))
                            buttonStates[it] = true
                        }
                    }
                    is TouchZone.AnalogStick -> {
                        val (x, y) = computeAnalogPosition(
                            touch.x, touch.y,
                            zone.centerX, zone.centerY,
                            zone.radius
                        )
                        val normalizedX = normalizeAnalogValue(x, zone.radius, zone.deadZone)
                        val normalizedY = normalizeAnalogValue(y, zone.radius, zone.deadZone)

                        onAnalogMove?.invoke(zone.stickId, 0, normalizedX)
                        onAnalogMove?.invoke(zone.stickId, 1, normalizedY)
                        results.add(InputResult.AnalogMove(zone.stickId, 0, normalizedX))
                        results.add(InputResult.AnalogMove(zone.stickId, 1, normalizedY))
                    }
                }
                break
            }
        }

        return results
    }

    /**
     * Processa movimento de toque
     */
    private fun processTouchMove(
        touch: TouchPoint,
        zones: List<TouchZone>,
        consoleName: String?
    ): List<InputResult> {
        val results = mutableListOf<InputResult>()

        for (zone in zones) {
            if (zone is TouchZone.AnalogStick && zone.contains(touch.x, touch.y)) {
                val (x, y) = computeAnalogPosition(
                    touch.x, touch.y,
                    zone.centerX, zone.centerY,
                    zone.radius
                )
                val normalizedX = normalizeAnalogValue(x, zone.radius, zone.deadZone)
                val normalizedY = normalizeAnalogValue(y, zone.radius, zone.deadZone)

                onAnalogMove?.invoke(zone.stickId, 0, normalizedX)
                onAnalogMove?.invoke(zone.stickId, 1, normalizedY)
                results.add(InputResult.AnalogMove(zone.stickId, 0, normalizedX))
                results.add(InputResult.AnalogMove(zone.stickId, 1, normalizedY))
            }
        }

        return results
    }

    /**
     * Processa fim de toque
     */
    private fun processTouchEnd(
        touch: TouchPoint,
        zones: List<TouchZone>,
        consoleName: String?
    ): List<InputResult> {
        val results = mutableListOf<InputResult>()

        for (zone in zones) {
            if (zone.contains(touch.x, touch.y)) {
                when (zone) {
                    is TouchZone.Button -> {
                        val button = mapButtonName(zone.buttonId, consoleName)
                        button?.let {
                            onButtonPress?.invoke(it, false)
                            results.add(InputResult.ButtonPress(it, false))
                            buttonStates[it] = false
                        }
                    }
                    is TouchZone.AnalogStick -> {
                        // Reset analog stick to center
                        onAnalogMove?.invoke(zone.stickId, 0, 0f)
                        onAnalogMove?.invoke(zone.stickId, 1, 0f)
                        results.add(InputResult.AnalogMove(zone.stickId, 0, 0f))
                        results.add(InputResult.AnalogMove(zone.stickId, 1, 0f))
                    }
                }
                break
            }
        }

        return results
    }

    /**
     * Mapeia nome do botão para LibretroButton com suporte a console
     */
    fun mapButtonName(buttonName: String, consoleName: String? = null): LibretroButton? {
        val normalized = buttonName.lowercase().trim()

        // Busca direta
        LibretroButton.fromString(normalized)?.let { return it }

        // Remove prefixos comuns
        val cleanName = normalized
            .replace("overlay", "")
            .replace("button_", "")
            .replace("_button", "")
            .replace("btn_", "")
            .replace("_btn", "")
            .trim()

        // Busca com nome limpo
        LibretroButton.fromString(cleanName)?.let { return it }

        // Mapeamento específico por console
        consoleName?.let {
            val mapping = getConsoleMapping(it)
            val mapped = mapping.buttons.find { btn ->
                btn.defaultBindings.any { binding -> cleanName.contains(binding) }
            }
            if (mapped != null) return mapped
        }

        Log.w(TAG, "Botão não mapeado: $buttonName (console: $consoleName)")
        return null
    }

    /**
     * Mapeia input de gamepad físico
     */
    fun mapGamepadInput(
        keyCode: Int,
        pressed: Boolean,
        consoleName: String? = null
    ): LibretroButton? {
        // Mapeamento de keycodes Android para Libretro
        val mapping = when (keyCode) {
            android.view.KeyEvent.KEYCODE_BUTTON_A -> LibretroButton.A
            android.view.KeyEvent.KEYCODE_BUTTON_B -> LibretroButton.B
            android.view.KeyEvent.KEYCODE_BUTTON_X -> LibretroButton.X
            android.view.KeyEvent.KEYCODE_BUTTON_Y -> LibretroButton.Y
            android.view.KeyEvent.KEYCODE_BUTTON_L1 -> LibretroButton.L
            android.view.KeyEvent.KEYCODE_BUTTON_R1 -> LibretroButton.R
            android.view.KeyEvent.KEYCODE_BUTTON_L2 -> LibretroButton.L2
            android.view.KeyEvent.KEYCODE_BUTTON_R2 -> LibretroButton.R2
            android.view.KeyEvent.KEYCODE_BUTTON_THUMBL -> LibretroButton.L3
            android.view.KeyEvent.KEYCODE_BUTTON_THUMBR -> LibretroButton.R3
            android.view.KeyEvent.KEYCODE_BUTTON_START -> LibretroButton.START
            android.view.KeyEvent.KEYCODE_BUTTON_SELECT -> LibretroButton.SELECT
            android.view.KeyEvent.KEYCODE_DPAD_UP -> LibretroButton.UP
            android.view.KeyEvent.KEYCODE_DPAD_DOWN -> LibretroButton.DOWN
            android.view.KeyEvent.KEYCODE_DPAD_LEFT -> LibretroButton.LEFT
            android.view.KeyEvent.KEYCODE_DPAD_RIGHT -> LibretroButton.RIGHT
            else -> null
        }

        mapping?.let {
            onButtonPress?.invoke(it, pressed)
            return it
        }

        return null
    }

    /**
     * Configura input analógico para stick
     */
    fun setAnalogInput(
        stickId: Int,
        axis: Int,
        value: Float,
        consoleName: String? = null
    ) {
        val clampedValue = value.coerceIn(-MAX_ANALOG_VALUE, MAX_ANALOG_VALUE)
        val shapedValue = applyResponseCurve(clampedValue)

        onAnalogMove?.invoke(stickId, axis, shapedValue)
        analogStates[Pair(stickId, axis)] = shapedValue

        Log.d(TAG, "Analog input: stick=$stickId, axis=$axis, value=$shapedValue")
    }

    /**
     * Reseta todos os estados de input
     */
    fun reset() {
        // Release all pressed buttons
        buttonStates.keys.toList().forEach { button ->
            if (buttonStates[button] == true) {
                onButtonPress?.invoke(button, false)
                buttonStates[button] = false
            }
        }

        // Reset all analog sticks
        analogStates.keys.toList().forEach { (stick, axis) ->
            onAnalogMove?.invoke(stick, axis, 0f)
            analogStates[Pair(stick, axis)] = 0f
        }

        Log.d(TAG, "Input mapper reset")
    }

    // ==================== FUNÇÕES AUXILIARES ====================

    /**
     * Calcula posição do analog baseado no toque
     */
    private fun computeAnalogPosition(
        touchX: Float,
        touchY: Float,
        centerX: Float,
        centerY: Float,
        radius: Float
    ): Pair<Float, Float> {
        var dx = touchX - centerX
        var dy = touchY - centerY

        // Limitar ao círculo
        val distance = sqrt(dx * dx + dy * dy)
        if (distance > radius) {
            dx = dx / distance * radius
            dy = dy / distance * radius
        }

        return Pair(dx, dy)
    }

    /**
     * Normaliza valor analógico (-1.0 a 1.0)
     */
    private fun normalizeAnalogValue(
        value: Float,
        maxValue: Float,
        deadZone: Float
    ): Float {
        if (abs(value) < maxValue * deadZone) {
            return 0f
        }

        val normalized = (value / maxValue).coerceIn(-1f, 1f)
        val shaped = if (normalized > 0) {
            (normalized - deadZone) / (1 - deadZone)
        } else if (normalized < 0) {
            (normalized + deadZone) / (1 - deadZone)
        } else {
            0f
        }

        return shaped * ANALOG_SENSITIVITY
    }

    /**
     * Aplica curva de resposta ao valor analógico
     */
    private fun applyResponseCurve(value: Float): Float {
        // Curva exponencial para melhor controle
        return if (value >= 0) {
            (1 - exp(-value * 3)) / (1 - exp(-3.0)).toFloat()
        } else {
            -((1 - exp(abs(value) * 3)) / (1 - exp(-3.0)).toFloat())
        }
    }

    /**
     * Detecta gesto de swipe
     */
    private fun detectSwipe(start: TouchPoint, end: TouchPoint): Gesture? {
        val deltaX = end.x - start.x
        val deltaY = end.y - start.y
        val minDistance = 100f

        return when {
            abs(deltaY) > minDistance && abs(deltaY) > abs(deltaX) -> {
                if (deltaY > 0) Gesture.SWIPE_DOWN else Gesture.SWIPE_UP
            }
            abs(deltaX) > minDistance && abs(deltaX) > abs(deltaY) -> {
                if (deltaX > 0) Gesture.SWIPE_RIGHT else Gesture.SWIPE_LEFT
            }
            else -> null
        }
    }

    /**
     * Obtém todos os botões para um console
     */
    fun getConsoleButtons(consoleName: String): List<LibretroButton> {
        return getConsoleMapping(consoleName).buttons
    }

    /**
     * Verifica se um botão é analógico
     */
    fun isAnalogStick(button: LibretroButton): Boolean {
        return button.isAnalog
    }

    /**
     * Calcula valor analógico baseado na distância do centro
     */
    fun computeAnalogValue(
        touchX: Float,
        touchY: Float,
        centerX: Float,
        centerY: Float,
        radius: Float,
        deadZone: Float = DEFAULT_DEAD_ZONE
    ): Float {
        val dx = touchX - centerX
        val dy = touchY - centerY
        val distance = sqrt(dx * dx + dy * dy)

        if (distance < radius * deadZone) {
            return 0f
        }

        val normalized = (distance / radius).coerceIn(0f, 1f)
        return normalized
    }

    /**
     * Obtém ângulo do analog stick em radianos
     */
    fun computeAnalogAngle(
        touchX: Float,
        touchY: Float,
        centerX: Float,
        centerY: Float
    ): Float {
        val dx = touchX - centerX
        val dy = touchY - centerY
        return atan2(dy, dx)
    }
}

// ==================== ZONAS DE TOQUE ====================

/**
 * Interface para zonas de toque na tela
 */
sealed class TouchZone(
    open val id: String,
    open val x: Float,
    open val y: Float,
    open val width: Float,
    open val height: Float
) {
    open fun contains(touchX: Float, touchY: Float): Boolean {
        return touchX in x..(x + width) && touchY in y..(y + height)
    }

    /**
     * Zona de botão
     */
    data class Button(
        override val id: String,
        override val x: Float,
        override val y: Float,
        override val width: Float,
        override val height: Float,
        val buttonId: String
    ) : TouchZone(id, x, y, width, height)

    /**
     * Zona de analog stick
     */
    data class AnalogStick(
        override val id: String,
        override val x: Float,
        override val y: Float,
        override val width: Float,
        override val height: Float,
        val centerX: Float,
        val centerY: Float,
        val radius: Float,
        val stickId: Int,
        val deadZone: Float = DEFAULT_DEAD_ZONE
    ) : TouchZone(id, x, y, width, height) {
        override fun contains(touchX: Float, touchY: Float): Boolean {
            val dx = touchX - centerX
            val dy = touchY - centerY
            val distance = sqrt(dx * dx + dy * dy)
            return distance <= radius
        }
    }

    companion object {
        private const val DEFAULT_DEAD_ZONE = 0.15f
    }
}

// ==================== EXTENSIONS ====================

/**
 * Extension function para criar zonas de toque a partir de layout XML
 */
fun createTouchZonesFromLayout(
    layoutConfig: Map<String, Any>,
    screenWidth: Int,
    screenHeight: Int
): List<TouchZone> {
    val zones = mutableListOf<TouchZone>()

    // Botões
    (layoutConfig["buttons"] as? List<Map<String, Any>>)?.forEach { button ->
        zones.add(
            TouchZone.Button(
                id = button["id"] as String,
                x = (button["x"] as Number).toFloat() * screenWidth,
                y = (button["y"] as Number).toFloat() * screenHeight,
                width = (button["width"] as Number).toFloat() * screenWidth,
                height = (button["height"] as Number).toFloat() * screenHeight,
                buttonId = button["buttonId"] as String
            )
        )
    }

    // Analog sticks
    (layoutConfig["analogSticks"] as? List<Map<String, Any>>)?.forEach { stick ->
        val centerX = (stick["centerX"] as Number).toFloat() * screenWidth
        val centerY = (stick["centerY"] as Number).toFloat() * screenHeight
        val radius = (stick["radius"] as Number).toFloat() * min(screenWidth, screenHeight)

        zones.add(
            TouchZone.AnalogStick(
                id = stick["id"] as String,
                x = centerX - radius,
                y = centerY - radius,
                width = radius * 2,
                height = radius * 2,
                centerX = centerX,
                centerY = centerY,
                radius = radius,
                stickId = stick["stickId"] as Int,
                deadZone = (stick["deadZone"] as? Number)?.toFloat() ?: 0.15f
            )
        )
    }

    return zones
}