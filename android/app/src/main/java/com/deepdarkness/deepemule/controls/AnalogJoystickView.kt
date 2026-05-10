/**
 * Deep Emule 2026 - Analog Joystick View com Performance Premium
 * @module AnalogJoystickView
 * @description Joystick analógico customizado com resposta tátil, animações fluidas e suporte multi-touch
 * @version 3.0.0
 * @since 2026-05-07
 */

package com.deepdarkness.deepemule.controls

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.*
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.AttributeSet
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.animation.DecelerateInterpolator
import kotlin.math.*

/**
 * Joystick analógico com visual neon e feedback háptico
 * Suporta múltiplos modos de operação (estático/dinâmico, fixo/seguidor)
 */
class AnalogJoystickView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0
) : View(context, attrs, defStyleAttr) {

    // ==================== CONSTANTES ====================
    companion object {
        private const val DEFAULT_DEAD_ZONE = 0.15f
        private const val DEFAULT_ALPHA = 0.8f
        private const val ANIMATION_DURATION_MS = 120L
        private const val HAPTIC_INTENSITY = 30
        private const val VISIBLE_ALPHA = 0.9f
        private const val HIDDEN_ALPHA = 0.3f

        // Modos de operação
        enum class Mode {
            STATIC,      // Posição fixa na tela
            DYNAMIC,     // Aparece onde toca (CoD Mobile style)
            FOLLOW       // Segue o dedo sem resetar posição
        }

        enum class VisualStyle {
            NEON_CYAN,   // Ciano neon (padrão)
            NEON_PINK,   // Rosa neon
            NEON_GREEN,  // Verde neon
            CLASSIC,     // Clássico cinza
            TRANSPARENT  // Transparente minimalista
        }

        enum class ResponseCurve {
            LINEAR,      // Resposta linear padrão
            EXPONENTIAL, // Curva exponencial para mais controle
            LOGARITHMIC, // Curva logarítmica para movimentos precisos
            DYNAMIC      // Adapta baseado na velocidade
        }
    }

    // ==================== PAINTS ====================
    private val basePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
    }

    private val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 4f
    }

    private val stickPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
    }

    private val radialGradientPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
    }

    private val innerGlowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
    }

    // Effect paints
    private val touchRipplePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        alpha = 100
    }

    // ==================== PROPRIEDADES ====================
    // Posições e geometria
    private var centerX = 0f
    private var centerY = 0f
    private var stickX = 0f
    private var stickY = 0f
    private var maxRadius = 0f
    private var stickRadius = 0f

    // Estado do joystick
    private var isActive = false
    private var isVisible = false
    private var isTouching = false
    private var currentIntensity = 0f
    private var currentAngle = 0f

    // Configurações
    private var mode = Mode.STATIC
    private var visualStyle = VisualStyle.NEON_CYAN
    private var responseCurve = ResponseCurve.EXPONENTIAL
    private var deadZone = DEFAULT_DEAD_ZONE
    private var alpha = DEFAULT_ALPHA
    private var enableHaptics = true
    private var enableRipple = true
    private var enableAutoReturn = true
    private var autoReturnDelay = 0L

    // Listener
    private var joystickListener: JoystickListener? = null

    // Valores normalizados (output)
    private var normalizedX = 0f
    private var normalizedY = 0f

    // Animações
    private var returnAnimator: ValueAnimator? = null
    private var rippleAnimator: ValueAnimator? = null
    private var rippleRadius = 0f
    private var rippleAlpha = 0

    // Cores dinâmicas
    private var accentColor = Color.parseColor("#00FFFF")
    private var accentColorDark = Color.parseColor("#0088AA")
    private var accentColorLight = Color.parseColor("#88FFFFFF")

    // Touch tracking
    private var activePointerId = -1
    private var lastTouchX = 0f
    private var lastTouchY = 0f

    // Performance
    private val matrix = Matrix()
    private val tempRect = RectF()
    private val velocityTracker = VelocityTrackerCompat()

    // Haptics
    private var vibrator: Vibrator? = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator

    // ==================== INICIALIZAÇÃO ====================
    init {
        setupColors()
        setupPaints()
        setupDefaultProperties()
    }

    private fun setupDefaultProperties() {
        // Configurar callback de toque
        isFocusable = true
        isFocusableInTouchMode = true

        // Desativar hardware acceleration para evitar problemas com sombras
        setLayerType(LAYER_TYPE_SOFTWARE, null)
    }

    private fun setupColors() {
        updateColorScheme()
    }

    private fun setupPaints() {
        // Base paint com gradiente
        basePaint.shader = createBaseGradient()

        // Border paint com glow
        borderPaint.setShadowLayer(8f, 0f, 0f, accentColor)

        // Stick paint com gradiente 3D
        stickPaint.shader = createStickGradient()
        stickPaint.setShadowLayer(12f, 0f, 0f, accentColor)

        // Inner glow
        innerGlowPaint.shader = createInnerGlow()
    }

    private fun updateColorScheme() {
        accentColor = when (visualStyle) {
            VisualStyle.NEON_CYAN -> Color.parseColor("#00FFFF")
            VisualStyle.NEON_PINK -> Color.parseColor("#FF00FF")
            VisualStyle.NEON_GREEN -> Color.parseColor("#00FF00")
            VisualStyle.CLASSIC -> Color.parseColor("#CCCCCC")
            VisualStyle.TRANSPARENT -> Color.parseColor("#33FFFFFF")
        }

        accentColorDark = when (visualStyle) {
            VisualStyle.NEON_CYAN -> Color.parseColor("#0088AA")
            VisualStyle.NEON_PINK -> Color.parseColor("#AA0088")
            VisualStyle.NEON_GREEN -> Color.parseColor("#008800")
            VisualStyle.CLASSIC -> Color.parseColor("#888888")
            VisualStyle.TRANSPARENT -> Color.parseColor("#11FFFFFF")
        }

        accentColorLight = when (visualStyle) {
            VisualStyle.NEON_CYAN -> Color.parseColor("#88FFFFFF")
            VisualStyle.NEON_PINK -> Color.parseColor("#88FFFFFF")
            VisualStyle.NEON_GREEN -> Color.parseColor("#88FFFFFF")
            VisualStyle.CLASSIC -> Color.parseColor("#FFFFFFFF")
            VisualStyle.TRANSPARENT -> Color.parseColor("#44FFFFFF")
        }
    }

    private fun createBaseGradient(): Shader? {
        return RadialGradient(
            centerX, centerY, maxRadius,
            Color.argb(80, 0, 100, 150),
            Color.argb(30, 0, 50, 100),
            Shader.TileMode.CLAMP
        )
    }

    private fun createStickGradient(): Shader? {
        return RadialGradient(
            stickX, stickY, stickRadius,
            Color.WHITE,
            accentColorLight,
            Shader.TileMode.CLAMP
        )
    }

    private fun createInnerGlow(): Shader? {
        return RadialGradient(
            centerX, centerY, maxRadius * 0.7f,
            Color.argb(60, 255, 255, 255),
            Color.TRANSPARENT,
            Shader.TileMode.CLAMP
        )
    }

    // ==================== GEOMETRIA ====================

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)

        val minDim = min(w, h).toFloat()
        maxRadius = minDim * 0.4f
        stickRadius = maxRadius * 0.45f

        when (mode) {
            Mode.STATIC -> {
                centerX = w / 2f
                centerY = h / 2f
                resetStickPosition()
                isVisible = true
            }
            Mode.DYNAMIC, Mode.FOLLOW -> {
                isVisible = false
            }
        }

        // Recreate shaders com novas dimensões
        setupPaints()
    }

    // ==================== TOUCH HANDLING ====================

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                activePointerId = event.getPointerId(0)
                handleTouchStart(event.x, event.y)
                return true
            }

            MotionEvent.ACTION_MOVE -> {
                val pointerIndex = event.findPointerIndex(activePointerId)
                if (pointerIndex >= 0) {
                    handleTouchMove(event.getX(pointerIndex), event.getY(pointerIndex))
                    velocityTracker.addMovement(event)
                }
                return true
            }

            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                handleTouchEnd()
                activePointerId = -1
                velocityTracker.clear()
                return true
            }
        }

        return super.onTouchEvent(event)
    }

    private fun handleTouchStart(x: Float, y: Float) {
        isTouching = true
        lastTouchX = x
        lastTouchY = y

        // Modo dinâmico: reposicionar joystick
        if (mode == Mode.DYNAMIC && !isActive) {
            centerX = x.coerceIn(stickRadius, width - stickRadius)
            centerY = y.coerceIn(stickRadius, height - stickRadius)
            isVisible = true

            // Animação de fade in
            animate().alpha(VISIBLE_ALPHA).setDuration(ANIMATION_DURATION_MS).start()
        }

        // Modo follow: mover joystick para toque
        if (mode == Mode.FOLLOW) {
            centerX = x.coerceIn(stickRadius, width - stickRadius)
            centerY = y.coerceIn(stickRadius, height - stickRadius)
        }

        // Ripple effect
        if (enableRipple) {
            startRippleAnimation(x, y)
        }

        // Haptic feedback
        if (enableHaptics) {
            performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP)
        }

        updateStickPosition(x, y)
        isActive = true
        invalidate()
    }

    private fun handleTouchMove(x: Float, y: Float) {
        lastTouchX = x
        lastTouchY = y
        updateStickPosition(x, y)
        invalidate()
    }

    private fun handleTouchEnd() {
        isTouching = false

        // Reset do joystick
        if (enableAutoReturn) {
            resetStickWithAnimation()
        } else {
            // Manter posição
            val distance = distance(stickX, stickY, centerX, centerY)
            if (distance < maxRadius * deadZone) {
                resetStickWithAnimation()
            }
        }

        // Modo dinâmico: ocultar após delay
        if (mode == Mode.DYNAMIC) {
            postDelayed({
                if (!isTouching && !isActive) {
                    isVisible = false
                    animate().alpha(HIDDEN_ALPHA).setDuration(ANIMATION_DURATION_MS).start()
                    invalidate()
                }
            }, 500)
        }

        isActive = false
        invalidate()
    }

    private fun updateStickPosition(touchX: Float, touchY: Float) {
        var dx = touchX - centerX
        var dy = touchY - centerY
        val distance = sqrt(dx * dx + dy * dy)

        if (distance < maxRadius) {
            stickX = touchX
            stickY = touchY
        } else {
            val ratio = maxRadius / distance
            stickX = centerX + dx * ratio
            stickY = centerY + dy * ratio
        }

        // Calcular valores normalizados
        dx = stickX - centerX
        dy = stickY - centerY

        currentAngle = atan2(dy, dx)
        currentIntensity = min(1f, distance / maxRadius)

        // Aplicar deadzone
        if (currentIntensity < deadZone) {
            currentIntensity = 0f
        }

        // Aplicar curva de resposta
        val shapedIntensity = applyResponseCurve(currentIntensity)

        // Calcular valores normalizados X e Y
        normalizedX = cos(currentAngle) * shapedIntensity
        normalizedY = sin(currentAngle) * shapedIntensity

        // Notificar listener
        joystickListener?.onJoystickMoved(normalizedX, normalizedY, currentAngle, shapedIntensity)
        joystickListener?.onJoystickMoved(currentAngle, shapedIntensity) // Legacy support

        // Haptic feedback baseado na intensidade
        if (enableHaptics && shapedIntensity > 0.5f && isActive) {
            triggerHapticFeedback(shapedIntensity)
        }
    }

    private fun applyResponseCurve(intensity: Float): Float {
        return when (responseCurve) {
            ResponseCurve.LINEAR -> intensity

            ResponseCurve.EXPONENTIAL -> {
                // Curva exponencial suave para melhor controle no centro
                (1 - exp(-intensity * 3)) / (1 - exp(-3.0)).toFloat()
            }

            ResponseCurve.LOGARITHMIC -> {
                // Curva logarítmica para movimentos precisos
                (log10(1 + intensity * 9)) / log10(10.0).toFloat()
            }

            ResponseCurve.DYNAMIC -> {
                // Adapta baseado na velocidade do movimento
                val speed = velocityTracker.getVelocity()
                if (speed > 500) {
                    // Movimento rápido: resposta linear
                    intensity
                } else {
                    // Movimento lento: curva exponencial
                    (1 - exp(-intensity * 4)) / (1 - exp(-4.0)).toFloat()
                }
            }
        }
    }

    private fun resetStickPosition() {
        stickX = centerX
        stickY = centerY
        normalizedX = 0f
        normalizedY = 0f
        currentIntensity = 0f
        currentAngle = 0f
    }

    private fun resetStickWithAnimation() {
        returnAnimator?.cancel()

        val startX = stickX
        val startY = stickY
        val targetX = centerX
        val targetY = centerY

        returnAnimator = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = ANIMATION_DURATION_MS
            interpolator = DecelerateInterpolator()

            addUpdateListener { animation ->
                val t = animation.animatedValue as Float
                stickX = startX + (targetX - startX) * t
                stickY = startY + (targetY - startY) * t

                // Atualizar valores durante animação
                val dx = stickX - centerX
                val dy = stickY - centerY
                val distance = sqrt(dx * dx + dy * dy)

                val angle = atan2(dy, dx)
                val intensity = min(1f, distance / maxRadius)

                joystickListener?.onJoystickMoved(angle, intensity)
                invalidate()
            }

            start()
        }
    }

    // ==================== RENDERIZAÇÃO ====================

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)

        if (!isVisible) return

        // Salvar estado do canvas
        canvas.save()

        // Aplicar alpha global
        basePaint.alpha = (alpha * 255).toInt()

        // Desenhar base com gradiente radial
        updateShaderGradients()
        canvas.drawCircle(centerX, centerY, maxRadius, basePaint)

        // Desenhar borda com glow
        canvas.drawCircle(centerX, centerY, maxRadius, borderPaint)

        // Desenhar inner glow
        canvas.drawCircle(centerX, centerY, maxRadius * 0.85f, innerGlowPaint)

        // Desenhar marcas de direção (opcional)
        if (currentIntensity > 0.1f) {
            drawDirectionIndicator(canvas)
        }

        // Desenhar ripple effect
        if (rippleRadius > 0 && rippleAlpha > 0) {
            touchRipplePaint.alpha = rippleAlpha
            canvas.drawCircle(lastTouchX, lastTouchY, rippleRadius, touchRipplePaint)
        }

        // Desenhar stick (principal)
        canvas.drawCircle(stickX, stickY, stickRadius, stickPaint)

        // Desenhar highlight no stick
        drawStickHighlight(canvas)

        // Desenhar crosshair center
        drawCenterMarker(canvas)

        // Restaurar estado
        canvas.restore()
    }

    private fun updateShaderGradients() {
        // Atualizar gradientes com posições atuais
        basePaint.shader = RadialGradient(
            centerX, centerY, maxRadius,
            Color.argb(100, 0, 100, 150),
            Color.argb(40, 0, 50, 100),
            Shader.TileMode.CLAMP
        )

        stickPaint.shader = RadialGradient(
            stickX, stickY, stickRadius,
            Color.WHITE,
            accentColorLight,
            Shader.TileMode.CLAMP
        )

        innerGlowPaint.shader = RadialGradient(
            centerX, centerY, maxRadius * 0.7f,
            Color.argb(80, 255, 255, 255),
            Color.TRANSPARENT,
            Shader.TileMode.CLAMP
        )
    }

    private fun drawDirectionIndicator(canvas: Canvas) {
        val angle = currentAngle
        val indicatorX = centerX + cos(angle) * (maxRadius + 10f)
        val indicatorY = centerY + sin(angle) * (maxRadius + 10f)

        val indicatorPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accentColor
            style = Paint.Style.FILL
            alpha = (currentIntensity * 200).toInt()
        }

        canvas.drawCircle(indicatorX, indicatorY, 8f, indicatorPaint)
    }

    private fun drawStickHighlight(canvas: Canvas) {
        val highlightPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            style = Paint.Style.FILL
            alpha = 80
        }

        canvas.drawCircle(
            stickX - stickRadius * 0.3f,
            stickY - stickRadius * 0.3f,
            stickRadius * 0.35f,
            highlightPaint
        )
    }

    private fun drawCenterMarker(canvas: Canvas) {
        val markerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accentColor
            style = Paint.Style.STROKE
            strokeWidth = 2f
            alpha = 100
        }

        canvas.drawCircle(centerX, centerY, 6f, markerPaint)
        canvas.drawLine(centerX - 4, centerY, centerX + 4, centerY, markerPaint)
        canvas.drawLine(centerX, centerY - 4, centerX, centerY + 4, markerPaint)
    }

    // ==================== ANIMAÇÕES ====================

    private fun startRippleAnimation(x: Float, y: Float) {
        rippleAnimator?.cancel()

        rippleRadius = 0f
        rippleAlpha = 120

        rippleAnimator = ValueAnimator.ofFloat(0f, maxRadius * 1.5f).apply {
            duration = 400
            interpolator = DecelerateInterpolator()

            addUpdateListener { animation ->
                rippleRadius = animation.animatedValue as Float
                rippleAlpha = (120 * (1 - animation.animatedFraction)).toInt()
                invalidate()
            }

            start()
        }
    }

    private fun triggerHapticFeedback(intensity: Float) {
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            val strength = (intensity * HAPTIC_INTENSITY).toInt()
            vibrator?.vibrate(VibrationEffect.createOneShot(8, strength))
        } else {
            @Suppress("DEPRECATION")
            vibrator?.vibrate(8)
        }
    }

    // ==================== CONFIGURAÇÃO ====================

    fun setJoystickListener(listener: JoystickListener) {
        this.joystickListener = listener
    }

    fun setMode(mode: Mode) {
        this.mode = mode
        isVisible = mode == Mode.STATIC
        invalidate()
    }

    fun setVisualStyle(style: VisualStyle) {
        this.visualStyle = style
        updateColorScheme()
        setupPaints()
        invalidate()
    }

    fun setResponseCurve(curve: ResponseCurve) {
        this.responseCurve = curve
    }

    fun setDeadZone(deadZone: Float) {
        this.deadZone = deadZone.coerceIn(0f, 0.5f)
    }

    override fun setAlpha(alpha: Float) {
        super.setAlpha(alpha.coerceIn(0f, 1f))
        invalidate()
    }

    fun setEnableHaptics(enabled: Boolean) {
        this.enableHaptics = enabled
    }

    fun setEnableRipple(enabled: Boolean) {
        this.enableRipple = enabled
    }

    fun setEnableAutoReturn(enabled: Boolean) {
        this.enableAutoReturn = enabled
    }

    fun resetToCenter() {
        resetStickWithAnimation()
        joystickListener?.onJoystickMoved(0f, 0f)
    }

    // ==================== HELPER FUNCTIONS ====================

    private fun distance(x1: Float, y1: Float, x2: Float, y2: Float): Float {
        val dx = x1 - x2
        val dy = y1 - y2
        return sqrt(dx * dx + dy * dy)
    }

    // Cleanup
    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        returnAnimator?.cancel()
        rippleAnimator?.cancel()
    }

    // ==================== INTERFACES ====================

    interface JoystickListener {
        /**
         * Callback quando o joystick é movido (versão legacy)
         * @param angleRadians Ângulo em radianos
         * @param intensity Intensidade (0-1)
         */
        fun onJoystickMoved(angleRadians: Float, intensity: Float)

        /**
         * Callback avançado com valores normalizados X/Y
         * @param x Valor X normalizado (-1 a 1)
         * @param y Valor Y normalizado (-1 a 1)
         * @param angleRadians Ângulo em radianos
         * @param intensity Intensidade (0-1)
         */
        fun onJoystickMoved(x: Float, y: Float, angleRadians: Float, intensity: Float) {
            // Implementação padrão usando método legacy
            onJoystickMoved(angleRadians, intensity)
        }
    }

    // ==================== VELOCITY TRACKER ====================

    private inner class VelocityTrackerCompat {
        private var lastX = 0f
        private var lastY = 0f
        private var lastTime = 0L

        fun addMovement(event: MotionEvent) {
            val x = event.x
            val y = event.y
            val now = System.currentTimeMillis()

            if (lastTime != 0L) {
                val deltaTime = (now - lastTime).coerceAtLeast(1)
                val deltaX = x - lastX
                val deltaY = y - lastY

                // Calcular velocidade instantânea
                val speedX = abs(deltaX) * 1000 / deltaTime
                val speedY = abs(deltaY) * 1000 / deltaTime
                lastSpeed = max(speedX, speedY)
            }

            lastX = x
            lastY = y
            lastTime = now
        }

        var lastSpeed = 0f
            private set

        fun getVelocity(): Float = lastSpeed

        fun clear() {
            lastSpeed = 0f
            lastTime = 0L
        }
    }
}

// ==================== EXTENSIONS ====================

fun AnalogJoystickView.configureForGamepad() {
    setResponseCurve(AnalogJoystickView.Companion.ResponseCurve.EXPONENTIAL)
    setDeadZone(0.12f)
    setEnableHaptics(true)
    setEnableRipple(false)
}

fun AnalogJoystickView.configureForTouchscreen() {
    setResponseCurve(AnalogJoystickView.Companion.ResponseCurve.DYNAMIC)
    setDeadZone(0.18f)
    setEnableHaptics(true)
    setEnableRipple(true)
    setAlpha(0.7f)
}