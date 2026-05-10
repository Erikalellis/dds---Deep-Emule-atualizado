# ⚡ PERFORMANCE E OTIMIZAÇÃO DOS CONTROLES

## 🎯 Objetivo: Input Lag < 50ms

Para alcançar responsividade profissional, siga essas práticas.

---

## 1. THREAD TIMING

### ❌ EVITE: Chamar nativo no UI Thread
```kotlin
// RUIM - Pode causar UI lag
controlsView.onButtonPressed = { button ->
    nativeSetInputButton(button.id, true)  // ← Bloqueia UI
}
```

### ✅ USE: Background Thread com Handler
```kotlin
// BOM - Executa em background thread
private val inputHandler = Handler(Looper.getMainLooper())

controlsView.onButtonPressed = { button ->
    inputHandler.post {
        nativeSetInputButton(button.id, true)  // ← Non-blocking
    }
}
```

### 🚀 MELHOR: Usar Coroutines
```kotlin
private val inputScope = CoroutineScope(Dispatchers.Default + Job())

controlsView.onButtonPressed = { button ->
    inputScope.launch {
        nativeSetInputButton(button.id, true)
    }
}

override fun onDestroy() {
    inputScope.cancel()
    super.onDestroy()
}
```

---

## 2. FRAME PACING

### Joystick Position Update
```kotlin
// ✅ Atualizar apenas quando há mudança significativa
var lastX = 0f
var lastY = 0f

joystick.onJoystickMoved = { x, y ->
    // Só envia se mudou mais de 5%
    if ((x - lastX).absoluteValue > 0.05f || 
        (y - lastY).absoluteValue > 0.05f) {
        nativeSetAnalogAxis(0, 0, x)  // Stick X
        nativeSetAnalogAxis(0, 1, y)  // Stick Y
        lastX = x
        lastY = y
    }
}
```

---

## 3. RENDERIZAÇÃO OTIMIZADA

### Use SurfaceView para Emulação
```xml
<!-- ✅ SurfaceView = Melhor para emulação -->
<SurfaceView
    android:id="@+id/game_surface"
    android:layout_width="match_parent"
    android:layout_height="match_parent" />

<!-- ❌ TextureView = Mais overhead -->
<!-- <TextureView ... /> -->
```

### Desabilite Hardware Acceleration para Controles
```xml
<!-- In controls view -->
<com.deepdarkness.deepemule.controls.DynamicControlsView
    android:id="@+id/controls"
    android:layerType="software"  <!-- ← Melhor precisão -->
    ... />
```

---

## 4. ZONA MORTA (DEADZONE) OTIMIZADA

### Configuração Recomendada
```kotlin
// Para Joystick Analógico
joystick.setDeadZone(12f)  // 12% - bom balanço

// Para inputs sensiveis (câmera PS1, etc)
joystickCamera.setDeadZone(8f)  // 8% - mais preciso

// Para direcionais digitais
digitalPad.setDeadZone(20f)  // 20% - evita jitter
```

### Implementação Eficiente
```kotlin
fun computeDeadzoneAnalog(rawValue: Float, deadZone: Float = 0.15f): Float {
    val absValue = kotlin.math.abs(rawValue)
    
    if (absValue < deadZone) {
        return 0f
    }
    
    // Re-normaliza mantendo curvatura
    return (rawValue - (if (rawValue > 0) deadZone else -deadZone)) / (1f - deadZone)
}

// Uso
val cleanX = computeDeadzoneAnalog(joystick.x)
val cleanY = computeDeadzoneAnalog(joystick.y)
nativeSetAnalogAxis(0, 0, cleanX)
nativeSetAnalogAxis(0, 1, cleanY)
```

---

## 5. CACHE DE BITMAP

### ❌ EVITE: Recriar Bitmap toda vez
```kotlin
// RUIM
override fun onDraw(canvas: Canvas) {
    val bitmap = BitmapFactory.decodeFile(imagePath)  // ← Lento!
    canvas.drawBitmap(bitmap, ...)
}
```

### ✅ USE: Cache de Bitmap
```kotlin
// BOM - Cache na memória
private var cachedBitmap: Bitmap? = null

fun loadControlsImage(imageFile: File) {
    cachedBitmap = BitmapFactory.decodeFile(imageFile.absolutePath)
}

override fun onDraw(canvas: Canvas) {
    cachedBitmap?.let { bitmap ->
        canvas.drawBitmap(bitmap, ...)
    }
}
```

### 🚀 MELHOR: Usar BitmapPool
```kotlin
class BitmapCache {
    private val cache = mutableMapOf<String, Bitmap>()
    private val maxCacheSize = 10  // Máximo 10 bitmaps
    
    fun getBitmap(path: String): Bitmap? {
        return cache.getOrPut(path) {
            if (cache.size >= maxCacheSize) {
                cache.values.first().recycle()
                cache.remove(cache.keys.first())
            }
            BitmapFactory.decodeFile(path)
        }
    }
    
    fun clear() {
        cache.values.forEach { it.recycle() }
        cache.clear()
    }
}
```

---

## 6. POOLING DE EVENTOS

### Implementar Object Pool para Eventos
```kotlin
class TouchEventPool {
    private val pool = object : ArrayDeque<TouchEvent>() {
        override fun add(element: TouchEvent?): Boolean {
            return if (size < MAX_POOL_SIZE) super.add(element!!) else false
        }
    }
    
    fun acquire(): TouchEvent = pool.poll() ?: TouchEvent()
    
    fun release(event: TouchEvent) {
        event.reset()
        pool.add(event)
    }
    
    companion object {
        private const val MAX_POOL_SIZE = 100
    }
}

data class TouchEvent(
    var x: Float = 0f,
    var y: Float = 0f,
    var isPressed: Boolean = false
) {
    fun reset() {
        x = 0f
        y = 0f
        isPressed = false
    }
}
```

---

## 7. MONITORAMENTO DE PERFORMANCE

### Log de Input Lag
```kotlin
private var lastInputTime = 0L

joystick.onJoystickMoved = { x, y ->
    val now = System.currentTimeMillis()
    if (lastInputTime > 0) {
        val lag = now - lastInputTime
        if (lag > 50) {
            Log.w("InputPerf", "Input lag: ${lag}ms")
        }
    }
    lastInputTime = now
    
    nativeSetAnalogAxis(0, 0, x)
    nativeSetAnalogAxis(0, 1, y)
}
```

### Profiler com Frame Timing
```kotlin
class FrameProfiler {
    private var startTime = 0L
    private val frameExecution = mutableListOf<Long>()
    
    fun start() {
        startTime = System.nanoTime()
    }
    
    fun end(name: String = "Frame") {
        val elapsed = (System.nanoTime() - startTime) / 1_000_000  // ms
        frameExecution.add(elapsed)
        
        if (frameExecution.size >= 60) {
            val avg = frameExecution.average()
            Log.d("Performance", "$name avg: ${avg.toInt()}ms")
            frameExecution.clear()
        }
    }
}

// Uso
val profiler = FrameProfiler()
override fun onDraw(canvas: Canvas) {
    profiler.start()
    // Draw code
    profiler.end("Controls Draw")
}
```

---

## 8. MEMORY PROFILING

### Detectar Memory Leaks
```kotlin
private var displayMetrics: DisplayMetrics? = null

override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    
    // ✅ CERTO - Mantém referência
    displayMetrics = resources.displayMetrics
    
    // ❌ ERRADO - Cria novo a cada vez
    // private val density: Float
    //     get() = resources.displayMetrics.density
}

override fun onDestroy() {
    super.onDestroy()
    displayMetrics = null  // ← Release
}
```

---

## 9. CONFIGURAÇÃO RECOMENDADA

```kotlin
// GameActivity.kt
class GameActivity : AppCompatActivity() {
    
    private val config = ControlsConfig(
        // Joystick
        joystickMaxRadius = 120f,
        joystickDeadZone = 12f,
        joystickUpdateThrottle = 16,  // ms
        
        // Buttons
        buttonPressThrottle = 8,  // ms
        buttonAnimationEnabled = false,
        
        // Performance
        useVSync = true,
        enableProfiling = false,  // true = dev only
        maxFPS = 60
    )
}
```

---

## 10. CHECKLIST DE OTIMIZAÇÃO

- [ ] Input handlers em background thread
- [ ] SurfaceView para renderização de jogo
- [ ] Bitmap cache implementado
- [ ] Deadzone configurado corretamente
- [ ] Hardware acceleration desabilitada para controles
- [ ] Object pooling para eventos
- [ ] Profiling de performance ativo
- [ ] Memory leaks verificados
- [ ] Input lag < 50ms confirmado em device real
- [ ] FPS estável 60fps

---

## 📊 BENCHMARK DE REFERÊNCIA

| Componente | Target | Métrica |
|-----------|--------|---------|
| Input Lag | < 50ms | Intervalo entre toque e input nativo |
| Frame Rate (Emulação) | 60 FPS | Consistente |
| UI Response | < 16ms | <1 frame |
| Memory Usage | < 100MB | Não incluindo cache de ROM |
| Bitmap Cache | 50-100MB | Dependendo do console |

---

## 🔍 TESTE EM DEVICE REAL

```bash
# Verifique FPS com adb
adb shell dumpsys SurfaceFlinger | grep fps

# Monitore memory
adb shell dumpsys meminfo com.deepdarkness.deepemule | grep mem

# Profile com perfetto
adb shell perfetto -c config.txt -o trace.perfetto-trace
```

---

**Quando implementado corretamente, o resultado será um controle tão responsivo quanto CoD Mobile ou PUBG Mobile! 🎮**

