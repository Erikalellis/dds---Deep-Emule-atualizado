/**
 * Deep Emule 2026 - Mapeador Avançado de Controles Bluetooth
 * @module BluetoothHIDMapper
 * @description Converte eventos de hardware (HID) em botões Libretro com suporte a múltiplos perfis
 * @version 3.0.0
 *
 * Deep Darkness Studios - Erika Lellis
 * "Where shadows become games"
 */

package com.deepdarkness.deepemule.bluetooth

import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.util.Log
import com.deepdarkness.deepemule.controls.LibretroButton

/**
 * Data class para resultado analógico
 */
data class AnalogResult(
    val stick: Int,      // 0 = left, 1 = right
    val axis: Int,       // 0 = X, 1 = Y, 2 = L2, 3 = R2
    val value: Float,    // -1.0 a 1.0
    val normalizedValue: Float = value.coerceIn(-1f, 1f)
)

/**
 * Data class para resultado de botão
 */
data class ButtonResult(
    val button: LibretroButton,
    val pressed: Boolean,
    val source: String = "gamepad"
)

/**
 * Perfil de controle para diferentes fabricantes
 */
enum class GamepadProfile(val displayName: String) {
    GENERIC("Genérico"),
    DUALSHOCK_4("DualShock 4"),
    DUALSHOCK_4_V2("DualShock 4 V2"),
    DUALSHOCK_5("DualSense"),
    XBOX_ONE("Xbox One"),
    XBOX_SERIES("Xbox Series"),
    SWITCH_PRO("Switch Pro"),
    SWITCH_JOYCON("Joy-Con"),
    EIGHTBITDO("8BitDo"),
    GAMESIR("GameSir"),
    RAZER_KISHI("Razer Kishi"),
    BACKBONE("Backbone One"),
    UNKNOWN("Desconhecido")
}

/**
 * Classe principal do mapeador Bluetooth HID
 */
class BluetoothHIDMapper {

    companion object {
        private const val TAG = "BluetoothHIDMapper"
        private const val ANALOG_DEADZONE = 0.15f
        private const val TRIGGER_THRESHOLD = 0.3f

        /**
         * Cache de perfis por ID do dispositivo
         */
        private val deviceProfileCache = mutableMapOf<Int, GamepadProfile>()

        /**
         * Mapeia um KeyEvent para um botão Libretro
         */
        @JvmStatic
        @JvmOverloads
        fun mapKeyEvent(event: KeyEvent, deviceId: Int = -1): ButtonResult? {
            val keyCode = event.keyCode
            val action = event.action
            val pressed = action == KeyEvent.ACTION_DOWN

            // Verificar perfil específico do dispositivo
            val profile = if (deviceId != -1) getDeviceProfile(deviceId) else null

            // Mapeamento baseado no perfil
            val button = when {
                profile != null -> mapWithProfile(keyCode, profile)
                else -> mapGenericKeyCode(keyCode)
            }

            if (button != null) {
                val sourceName = profile?.displayName ?: "Gamepad"
                Log.d(TAG, "KeyEvent: ${event.keyCode} -> ${button.displayName} (${if (pressed) "PRESS" else "RELEASE"}) via $sourceName")
                return ButtonResult(button, pressed, sourceName)
            }

            return null
        }

        /**
         * Mapeia com base no perfil do controle
         */
        private fun mapWithProfile(keyCode: Int, profile: GamepadProfile): LibretroButton? {
            return when (profile) {
                GamepadProfile.DUALSHOCK_4, GamepadProfile.DUALSHOCK_4_V2, GamepadProfile.DUALSHOCK_5 -> {
                    mapDualShockKeyCode(keyCode)
                }
                GamepadProfile.XBOX_ONE, GamepadProfile.XBOX_SERIES -> {
                    mapXboxKeyCode(keyCode)
                }
                GamepadProfile.SWITCH_PRO, GamepadProfile.SWITCH_JOYCON -> {
                    mapSwitchProKeyCode(keyCode)
                }
                else -> mapGenericKeyCode(keyCode)
            }
        }

        /**
         * Mapeamento genérico (padrão Android HID)
         */
        private fun mapGenericKeyCode(keyCode: Int): LibretroButton? {
            return when (keyCode) {
                // Face Buttons
                KeyEvent.KEYCODE_BUTTON_A -> LibretroButton.A
                KeyEvent.KEYCODE_BUTTON_B -> LibretroButton.B
                KeyEvent.KEYCODE_BUTTON_X -> LibretroButton.X
                KeyEvent.KEYCODE_BUTTON_Y -> LibretroButton.Y

                // Shoulder Buttons
                KeyEvent.KEYCODE_BUTTON_L1 -> LibretroButton.L
                KeyEvent.KEYCODE_BUTTON_R1 -> LibretroButton.R
                KeyEvent.KEYCODE_BUTTON_L2 -> LibretroButton.L2
                KeyEvent.KEYCODE_BUTTON_R2 -> LibretroButton.R2

                // Stick clicks
                KeyEvent.KEYCODE_BUTTON_THUMBL -> LibretroButton.L3
                KeyEvent.KEYCODE_BUTTON_THUMBR -> LibretroButton.R3

                // D-Pad
                KeyEvent.KEYCODE_DPAD_UP -> LibretroButton.UP
                KeyEvent.KEYCODE_DPAD_DOWN -> LibretroButton.DOWN
                KeyEvent.KEYCODE_DPAD_LEFT -> LibretroButton.LEFT
                KeyEvent.KEYCODE_DPAD_RIGHT -> LibretroButton.RIGHT

                // System Buttons
                KeyEvent.KEYCODE_BUTTON_START -> LibretroButton.START
                KeyEvent.KEYCODE_BUTTON_SELECT -> LibretroButton.SELECT
                KeyEvent.KEYCODE_BUTTON_MODE -> LibretroButton.MENU

                // Navegação
                KeyEvent.KEYCODE_BACK -> LibretroButton.SELECT

                else -> null
            }
        }

        /**
         * Mapeamento para DualShock 4 / DualSense
         */
        private fun mapDualShockKeyCode(keyCode: Int): LibretroButton? {
            return when (keyCode) {
                // Face Buttons (PlayStation layout)
                KeyEvent.KEYCODE_BUTTON_A -> LibretroButton.A      // Cross
                KeyEvent.KEYCODE_BUTTON_B -> LibretroButton.B      // Circle
                KeyEvent.KEYCODE_BUTTON_X -> LibretroButton.X      // Square
                KeyEvent.KEYCODE_BUTTON_Y -> LibretroButton.Y      // Triangle

                // Shoulder Buttons
                KeyEvent.KEYCODE_BUTTON_L1 -> LibretroButton.L
                KeyEvent.KEYCODE_BUTTON_R1 -> LibretroButton.R
                KeyEvent.KEYCODE_BUTTON_L2 -> LibretroButton.L2
                KeyEvent.KEYCODE_BUTTON_R2 -> LibretroButton.R2

                // Touchpad click (opcional)
                KeyEvent.KEYCODE_BUTTON_THUMBL -> LibretroButton.L3

                // Botões extras do DualShock
                KeyEvent.KEYCODE_BUTTON_SELECT -> LibretroButton.SELECT
                KeyEvent.KEYCODE_BUTTON_START -> LibretroButton.START
                KeyEvent.KEYCODE_BUTTON_MODE -> LibretroButton.MENU  // PlayStation button

                else -> mapGenericKeyCode(keyCode)
            }
        }

        /**
         * Mapeamento para Xbox One / Series
         */
        private fun mapXboxKeyCode(keyCode: Int): LibretroButton? {
            return when (keyCode) {
                // Face Buttons (Xbox layout)
                KeyEvent.KEYCODE_BUTTON_A -> LibretroButton.A
                KeyEvent.KEYCODE_BUTTON_B -> LibretroButton.B
                KeyEvent.KEYCODE_BUTTON_X -> LibretroButton.X
                KeyEvent.KEYCODE_BUTTON_Y -> LibretroButton.Y

                // Shoulder Buttons / Triggers
                KeyEvent.KEYCODE_BUTTON_L1 -> LibretroButton.L
                KeyEvent.KEYCODE_BUTTON_R1 -> LibretroButton.R
                KeyEvent.KEYCODE_BUTTON_L2 -> LibretroButton.L2
                KeyEvent.KEYCODE_BUTTON_R2 -> LibretroButton.R2

                // Stick clicks
                KeyEvent.KEYCODE_BUTTON_THUMBL -> LibretroButton.L3
                KeyEvent.KEYCODE_BUTTON_THUMBR -> LibretroButton.R3

                // System Buttons
                KeyEvent.KEYCODE_BUTTON_SELECT -> LibretroButton.SELECT  // View button
                KeyEvent.KEYCODE_BUTTON_START -> LibretroButton.START   // Menu button
                KeyEvent.KEYCODE_BUTTON_MODE -> LibretroButton.MENU      // Xbox button

                else -> mapGenericKeyCode(keyCode)
            }
        }

        /**
         * Mapeamento para Switch Pro Controller / Joy-Con
         */
        private fun mapSwitchProKeyCode(keyCode: Int): LibretroButton? {
            return when (keyCode) {
                // Face Buttons (Nintendo layout - invertido!)
                KeyEvent.KEYCODE_BUTTON_A -> LibretroButton.A
                KeyEvent.KEYCODE_BUTTON_B -> LibretroButton.B
                KeyEvent.KEYCODE_BUTTON_X -> LibretroButton.Y  // Nintendo X = SNES Y
                KeyEvent.KEYCODE_BUTTON_Y -> LibretroButton.X  // Nintendo Y = SNES X

                // Shoulder Buttons
                KeyEvent.KEYCODE_BUTTON_L1 -> LibretroButton.L
                KeyEvent.KEYCODE_BUTTON_R1 -> LibretroButton.R
                KeyEvent.KEYCODE_BUTTON_L2 -> LibretroButton.L2
                KeyEvent.KEYCODE_BUTTON_R2 -> LibretroButton.R2

                // Stick clicks
                KeyEvent.KEYCODE_BUTTON_THUMBL -> LibretroButton.L3
                KeyEvent.KEYCODE_BUTTON_THUMBR -> LibretroButton.R3

                // System Buttons
                KeyEvent.KEYCODE_BUTTON_SELECT -> LibretroButton.SELECT  // Minus button
                KeyEvent.KEYCODE_BUTTON_START -> LibretroButton.START   // Plus button
                KeyEvent.KEYCODE_BUTTON_MODE -> LibretroButton.MENU      // Home button

                else -> mapGenericKeyCode(keyCode)
            }
        }

        /**
         * Mapeia um MotionEvent (Eixos analógicos)
         */
        @JvmStatic
        @JvmOverloads
        fun mapMotionEvent(event: MotionEvent, deviceId: Int = -1): List<AnalogResult> {
            val results = mutableListOf<AnalogResult>()
            val profile = if (deviceId != -1) getDeviceProfile(deviceId) else null

            // Left Stick (AXIS_X, AXIS_Y)
            val lx = applyDeadzone(event.getAxisValue(MotionEvent.AXIS_X))
            val ly = applyDeadzone(event.getAxisValue(MotionEvent.AXIS_Y))
            if (lx != 0f || ly != 0f) {
                results.add(AnalogResult(0, 0, lx))
                results.add(AnalogResult(0, 1, ly))
            }

            // Right Stick
            val rx = applyDeadzone(event.getAxisValue(MotionEvent.AXIS_Z))
            val ry = applyDeadzone(event.getAxisValue(MotionEvent.AXIS_RZ))
            if (rx != 0f || ry != 0f) {
                results.add(AnalogResult(1, 0, rx))
                results.add(AnalogResult(1, 1, ry))
            }

            // Gatilhos Analógicos (L2 / R2)
            val l2 = applyTriggerDeadzone(event.getAxisValue(MotionEvent.AXIS_BRAKE))
            val r2 = applyTriggerDeadzone(event.getAxisValue(MotionEvent.AXIS_GAS))
            if (l2 > 0.1f) {
                val normalizedL2 = (l2 + 1f) / 2f
                results.add(AnalogResult(0, 2, l2, normalizedL2))
            }
            if (r2 > 0.1f) {
                val normalizedR2 = (r2 + 1f) / 2f
                results.add(AnalogResult(1, 2, r2, normalizedR2))
            }

            // D-Pad via HAT axes (convertido para analógico)
            val hatX = event.getAxisValue(MotionEvent.AXIS_HAT_X)
            val hatY = event.getAxisValue(MotionEvent.AXIS_HAT_Y)

            // Opcional: converter HAT para analógico se desejar
            // (normalmente HAT é tratado como botões digitais)

            if (profile != null && results.isNotEmpty()) {
                Log.d(TAG, "MotionEvent: ${results.size} analog axes from ${profile.displayName}")
            }

            return results
        }

        /**
         * Aplica deadzone a valores analógicos
         */
        private fun applyDeadzone(value: Float): Float {
            if (Math.abs(value) < ANALOG_DEADZONE) return 0f
            // Remapear para [-1, 1] excluindo deadzone
            val sign = if (value > 0) 1f else -1f
            val normalized = (Math.abs(value) - ANALOG_DEADZONE) / (1f - ANALOG_DEADZONE)
            return sign * normalized.coerceIn(0f, 1f)
        }

        /**
         * Aplica deadzone para gatilhos (0-1 range)
         */
        private fun applyTriggerDeadzone(value: Float): Float {
            if (value < TRIGGER_THRESHOLD) return 0f
            return value.coerceIn(0f, 1f)
        }

        /**
         * Detecta o perfil do controle pelo ID do dispositivo
         */
        fun detectDeviceProfile(device: InputDevice): GamepadProfile {
            val name = device.name?.toLowerCase() ?: ""
            val descriptor = device.descriptor?.toLowerCase() ?: ""

            return when {
                // DualShock / DualSense
                name.contains("dualshock") || name.contains("wireless controller") ->
                    if (name.contains("dualsense")) GamepadProfile.DUALSHOCK_5
                    else GamepadProfile.DUALSHOCK_4

                // Xbox
                name.contains("xbox") ->
                    if (name.contains("series")) GamepadProfile.XBOX_SERIES
                    else GamepadProfile.XBOX_ONE

                // Nintendo Switch
                name.contains("switch") || name.contains("pro controller") ->
                    GamepadProfile.SWITCH_PRO
                name.contains("joy-con") -> GamepadProfile.SWITCH_JOYCON

                // 8BitDo
                name.contains("8bitdo") -> GamepadProfile.EIGHTBITDO

                // GameSir
                name.contains("gamesir") -> GamepadProfile.GAMESIR

                // Razer Kishi
                name.contains("kishi") -> GamepadProfile.RAZER_KISHI

                // Backbone
                name.contains("backbone") -> GamepadProfile.BACKBONE

                else -> GamepadProfile.GENERIC
            }
        }

        /**
         * Obtém perfil do dispositivo (com cache)
         */
        fun getDeviceProfile(deviceId: Int): GamepadProfile? {
            if (deviceProfileCache.containsKey(deviceId)) {
                return deviceProfileCache[deviceId]
            }

            val device = InputDevice.getDevice(deviceId)
            if (device != null && isGamepadDevice(device)) {
                val profile = detectDeviceProfile(device)
                deviceProfileCache[deviceId] = profile
                Log.i(TAG, "Dispositivo ${device.name} detectado como ${profile.displayName}")
                return profile
            }

            return null
        }

        /**
         * Verifica se um InputDevice é um gamepad
         */
        fun isGamepadDevice(device: InputDevice): Boolean {
            val sources = device.sources
            return (sources and InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD ||
                    (sources and InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK
        }

        /**
         * Limpa o cache de perfis
         */
        fun clearProfileCache() {
            deviceProfileCache.clear()
        }

        /**
         * Converte LibretroButton para string amigável
         */
        fun buttonToString(button: LibretroButton): String {
            return when (button) {
                LibretroButton.A -> "A"
                LibretroButton.B -> "B"
                LibretroButton.X -> "X"
                LibretroButton.Y -> "Y"
                LibretroButton.L -> "L"
                LibretroButton.R -> "R"
                LibretroButton.L2 -> "L2"
                LibretroButton.R2 -> "R2"
                LibretroButton.L3 -> "L3"
                LibretroButton.R3 -> "R3"
                LibretroButton.START -> "Start"
                LibretroButton.SELECT -> "Select"
                LibretroButton.MENU -> "Menu"
                LibretroButton.UP -> "↑"
                LibretroButton.DOWN -> "↓"
                LibretroButton.LEFT -> "←"
                LibretroButton.RIGHT -> "→"
                else -> button.displayName
            }
        }

        /**
         * Debug: lista todos os dispositivos conectados
         */
        fun listConnectedGamepads(): List<Pair<Int, String>> {
            val result = mutableListOf<Pair<Int, String>>()
            val deviceIds = InputDevice.getDeviceIds()

            for (id in deviceIds) {
                val device = InputDevice.getDevice(id)
                if (device != null && isGamepadDevice(device)) {
                    result.add(Pair(id, device.name ?: "Unknown"))
                }
            }

            return result
        }
    }
}