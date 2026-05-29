/**
 * Deep Emule 2026 - Emulation Activity Final
 * @module EmulationActivity
 * @description Activity principal de emulação estabilizada
 * @version 3.0.0
 */

package com.deepdarkness.deepemule

import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.*
import android.view.*
import android.widget.FrameLayout
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.constraintlayout.widget.ConstraintLayout
import androidx.constraintlayout.widget.ConstraintSet
import androidx.lifecycle.lifecycleScope
import com.deepdarkness.deepemule.controls.*
import com.deepdarkness.deepemule.bluetooth.BluetoothHIDMapper
import com.deepdarkness.deepemule.bluetooth.BluetoothHIDManager
import com.deepdarkness.deepemule.bluetooth.InputCallback
import kotlinx.coroutines.*
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.*

class EmulationActivity : AppCompatActivity(),
    SurfaceHolder.Callback,
    View.OnGenericMotionListener,
    View.OnTouchListener {

    companion object {
        private const val TAG = "EmulationActivity"
        private const val JOYSTICK_DEADZONE = 0.15f
        private const val ANALOG_SENSITIVITY = 1.0f
    }

    private lateinit var controlsContainer: FrameLayout
    private lateinit var gameSurfaceContainer: FrameLayout
    private lateinit var rootLayout: ConstraintLayout
    private lateinit var skinManager: SkinManager
    private lateinit var autoSaveManager: AutoSaveManager
    private var bluetoothManager: BluetoothHIDManager? = null

    private var consoleType: ControlsFactory.ConsoleType = ControlsFactory.ConsoleType.SNES
    private var romPath: String? = null
    private var currentControlsView: View? = null
    private var surfaceView: SurfaceView? = null
    private var isHDREnabled = false
    private val isRunning = AtomicBoolean(true)
    private val inputHandler = Handler(Looper.getMainLooper())

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        setupWindowFlags()
        initializeHardware()
        loadConfiguration()
        setupUI()
    }

    private fun setupWindowFlags() {
        requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        enableImmersiveMode()
    }

    private fun enableImmersiveMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.let {
                it.hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                it.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
                View.SYSTEM_UI_FLAG_FULLSCREEN or
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            )
        }
    }

    private fun initializeHardware() {
        bluetoothManager = BluetoothHIDManager.getInstance(this)
        bluetoothManager?.setInputCallback(object : InputCallback {
            override fun onButtonPress(buttonId: Int, pressed: Boolean) {
                sendButtonInput(buttonId, pressed)
            }
            override fun onAnalogMove(stickId: Int, axis: Int, value: Float) {
                sendAnalogInput(stickId, axis, value)
            }
            override fun onRawKeyEvent(keyCode: Int, scanCode: Int) {
                // Durante o jogo não fazemos nada com a tecla bruta,
                // apenas o mapeamento usa isso.
            }
        })
    }

    private fun loadConfiguration() {
        val typeStr = intent.getStringExtra("consoleType") ?: "SNES"
        romPath = intent.getStringExtra("romPath")
        consoleType = ControlsFactory.fromString(typeStr)

        skinManager = SkinManager(this)
        autoSaveManager = AutoSaveManager(this)
        romPath?.let { autoSaveManager.setRom(it) }

        lifecycleScope.launch {
            skinManager.setConsole(typeStr)
        }
    }

    private fun setupUI() {
        setContentView(R.layout.activity_emulation)

        rootLayout = findViewById(R.id.emulation_root)
        controlsContainer = findViewById(R.id.controls_container)
        gameSurfaceContainer = findViewById(R.id.game_surface_container)

        findViewById<View>(R.id.fab_quick_menu)?.setOnClickListener {
            showQuickMenu()
        }

        setupGameSurface()
        adjustLayoutForOrientation(resources.configuration.orientation)
        loadControlsAsync()
    }

    private fun showQuickMenu() {
        val options = arrayOf("Salvar Estado (Slot 0)", "Carregar Estado (Slot 0)", "Reiniciar Jogo", "Sair")
        android.app.AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Menu Rápido - Deep Emule")
            .setItems(options) { _, which ->
                when (which) {
                    0 -> {
                        if (autoSaveManager.saveState(0)) {
                            Toast.makeText(this, "Estado salvo no slot 0", Toast.LENGTH_SHORT).show()
                        }
                    }
                    1 -> {
                        if (autoSaveManager.loadState(0)) {
                            Toast.makeText(this, "Estado carregado do slot 0", Toast.LENGTH_SHORT).show()
                        } else {
                            Toast.makeText(this, "Nenhum save encontrado no slot 0", Toast.LENGTH_SHORT).show()
                        }
                    }
                    2 -> {
                        EmuladorLibretroNative.nativeReset()
                        Toast.makeText(this, "Jogo reiniciado", Toast.LENGTH_SHORT).show()
                    }
                    3 -> finish()
                }
            }
            .show()
    }

    private fun setupGameSurface() {
        surfaceView = SurfaceView(this).apply {
            holder.addCallback(this@EmulationActivity)
            holder.setFormat(if (isHDREnabled) PixelFormat.RGBA_8888 else PixelFormat.RGB_565)
        }
        gameSurfaceContainer.addView(surfaceView)
    }

    private fun loadControlsAsync() {
        lifecycleScope.launch(Dispatchers.Main) {
            val layoutRes = ControlsFactory.getLayoutResource(consoleType, resources.configuration.orientation)
            currentControlsView?.let { controlsContainer.removeView(it) }
            val controlsView = layoutInflater.inflate(layoutRes, controlsContainer, false)
            controlsContainer.addView(controlsView)
            currentControlsView = controlsView
            setupControlsLogic(controlsView)

            // Auto-load state if exists in slot 9 (AutoSave)
            if (autoSaveManager.hasSaveState(9)) {
                Toast.makeText(this@EmulationActivity, "Restaurando progresso automático...", Toast.LENGTH_SHORT).show()
                autoSaveManager.loadState(9)
            }
        }
    }

    private fun setupControlsLogic(view: View) {
        setupAnalogJoysticks(view)
        setupDigitalButtons(view)
        view.setOnTouchListener(this)
    }

    private fun setupAnalogJoysticks(view: View) {
        view.findViewById<AnalogJoystickView>(R.id.joystick_left)?.apply {
            setJoystickListener(object : AnalogJoystickView.JoystickListener {
                override fun onJoystickMoved(angleRadians: Float, intensity: Float) {
                    val x = cos(angleRadians.toDouble()).toFloat() * intensity * ANALOG_SENSITIVITY
                    val y = sin(angleRadians.toDouble()).toFloat() * intensity * ANALOG_SENSITIVITY
                    sendAnalogInput(0, 0, x)
                    sendAnalogInput(0, 1, y)
                }
                override fun onJoystickMoved(x: Float, y: Float, angle: Float, intensity: Float) {
                    sendAnalogInput(0, 0, x * ANALOG_SENSITIVITY)
                    sendAnalogInput(0, 1, y * ANALOG_SENSITIVITY)
                }
            })
        }
    }

    private fun setupDigitalButtons(view: View) {
        val buttonIds = listOf(
            "btn_a", "btn_b", "btn_x", "btn_y",
            "btn_l", "btn_r", "btn_l1", "btn_r1", "btn_l2", "btn_r2",
            "btn_l3", "btn_r3", "btn_start", "btn_select", "btn_pause", "btn_menu",
            "btn_1", "btn_2", "btn_c_up", "btn_c_down", "btn_c_left", "btn_c_right", "btn_z",
            "btn_triangle", "btn_circle", "btn_cross", "btn_square", "btn_analog"
        )

        buttonIds.forEach { idStr ->
            val resId = resources.getIdentifier(idStr, "id", packageName)
            if (resId != 0) {
                val btn = view.findViewById<View>(resId)
                btn?.let {
                    // Aplicar Skin dinamicamente
                    val skinId = idStr.removePrefix("btn_")
                    skinManager.applySkinToView(it, skinId)

                    it.setOnTouchListener { _, event ->
                        val retroId = mapButtonIdToRetro(idStr)
                        when (event.action) {
                            MotionEvent.ACTION_DOWN -> sendButtonInput(retroId, true)
                            MotionEvent.ACTION_UP -> sendButtonInput(retroId, false)
                        }
                        true
                    }
                }
            }
        }

        // Suporte a D-Pad digital se presente
        view.findViewById<DigitalJoystickView>(R.id.dpad)?.setDirectionListener(object : DigitalJoystickView.DirectionListener {
            override fun onUp(pressed: Boolean) = sendButtonInput(4, pressed)
            override fun onDown(pressed: Boolean) = sendButtonInput(5, pressed)
            override fun onLeft(pressed: Boolean) = sendButtonInput(6, pressed)
            override fun onRight(pressed: Boolean) = sendButtonInput(7, pressed)
        })
    }

    private fun mapButtonIdToRetro(id: String): Int {
        val cleanId = id.removePrefix("btn_")
        return LibretroButton.fromString(cleanId)?.id ?: -1
    }

    private fun sendAnalogInput(stick: Int, axis: Int, value: Float) {
        EmuladorLibretroNative.nativeSetAnalogAxis(stick, axis, value)
    }

    private fun sendButtonInput(id: Int, pressed: Boolean) {
        if (id != -1) {
            EmuladorLibretroNative.nativeSetInputState(id, pressed)
        }
    }

    private fun adjustLayoutForOrientation(orientation: Int) {
        val set = ConstraintSet()
        set.clone(rootLayout)
        // Lógica de ajuste de layout aqui
        set.applyTo(rootLayout)
    }

    override fun surfaceCreated(holder: SurfaceHolder) {
        EmuladorLibretroNative.nativeSetSurface(holder.surface)
        EmuladorLibretroNative.nativeResume()
    }

    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        // nativeOnSurfaceChanged não disponível no .cpp
    }

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        EmuladorLibretroNative.nativeSetSurface(null)
        EmuladorLibretroNative.nativePause()
    }

    override fun onGenericMotion(v: View?, event: MotionEvent?): Boolean {
        event?.let {
            if (it.isFromSource(InputDevice.SOURCE_GAMEPAD) || it.isFromSource(InputDevice.SOURCE_JOYSTICK)) {
                val results = BluetoothHIDMapper.mapMotionEvent(it)
                for (result in results) {
                    sendAnalogInput(result.stick, result.axis, result.value)
                }
                return true
            }
        }
        return false
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        event?.let {
            val result = BluetoothHIDMapper.mapKeyEvent(it)
            if (result != null) {
                sendButtonInput(result.button.id, true)
                return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onKeyUp(keyCode: Int, event: KeyEvent?): Boolean {
        event?.let {
            val result = BluetoothHIDMapper.mapKeyEvent(it)
            if (result != null) {
                sendButtonInput(result.button.id, false)
                return true
            }
        }
        return super.onKeyUp(keyCode, event)
    }

    override fun onTouch(v: View?, event: MotionEvent?): Boolean {
        return false
    }

    override fun onPause() {
        super.onPause()
        // Salvar progresso automaticamente no Slot 9
        autoSaveManager.saveState(9)
        EmuladorLibretroNative.nativePause()
    }

    override fun onResume() {
        super.onResume()
        EmuladorLibretroNative.nativeResume()
        enableImmersiveMode()
    }

    override fun onDestroy() {
        isRunning.set(false)
        bluetoothManager?.setInputCallback(null)
        try { EmuladorLibretroNative.nativeUnloadCore() } catch(e: Exception) {}
        super.onDestroy()
    }
}
