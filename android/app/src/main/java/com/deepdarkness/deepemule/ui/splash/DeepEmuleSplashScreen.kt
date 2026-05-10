/**
 * DeepEmuleSplashScreen.kt - Splash Screen com Camuflagem e Emersão
 * "O Fantasma da Máquina" - Animação Profissional
 *
 * Deep Darkness Studios - Erika Lellis
 * Versão: 3.0.0-ULTIMATE
 * Duração: Configurável (padrão 15s)
 *
 * "Where shadows become games"
 */

package com.deepdarkness.deepemule.ui.splash

import android.os.Build
import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.*
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.vectorResource
import androidx.compose.ui.text.*
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.deepdarkness.deepemule.BuildConfig
import kotlinx.coroutines.delay
import kotlin.math.*
import kotlin.random.Random

// ==================== CORES ====================

object SplashColors {
    // Base
    val VoidBlack = Color(0xFF000000)
    val DeepDark = Color(0xFF05050A)
    val Obsidian = Color(0xFF0A0A0F)

    // Deep Darkness Brand
    val StudioPurple = Color(0xFF4A0E4E)
    val StudioDark = Color(0xFF1A0A1E)
    val StudioGlow = Color(0xFF8B3A9E)

    // Neon
    val CyanNeon = Color(0xFF00F0FF)
    val MagentaNeon = Color(0xFFFF00AA)
    val PurpleNeon = Color(0xFF9B4DFF)
    val GreenNeon = Color(0xFF00FF66)

    // Efeitos
    val GlitchRed = Color(0xFFFF0055)
    val GlitchCyan = Color(0xFF00FFFF)
    val GlitchBlue = Color(0xFF0066FF)

    // Texto
    val DigitalGreen = Color(0xFF33FF99)
    val Hologram = Color(0xFF66FFFF)
    val Scanline = Color(0xFFEEEEEE)

    // Transparências
    val Glass = Color(0x1AFFFFFF)
    val GlassNeon = Color(0x3300FFFF)
    val GlassPurple = Color(0x339B4DFF)
}

// ==================== BRUSHES ====================

object SplashBrushes {
    val DeepGradient = Brush.verticalGradient(
        colors = listOf(
            SplashColors.StudioDark,
            SplashColors.StudioPurple,
            SplashColors.VoidBlack
        )
    )

    val NeonGradient = Brush.horizontalGradient(
        colors = listOf(
            SplashColors.CyanNeon,
            SplashColors.PurpleNeon,
            SplashColors.MagentaNeon
        )
    )

    val GlitchGradient = Brush.linearGradient(
        colors = listOf(
            SplashColors.GlitchRed,
            SplashColors.CyanNeon,
            SplashColors.GlitchBlue
        )
    )
}

// ==================== TELA PRINCIPAL ====================

@Composable
fun DeepEmuleSplashScreen(
    onComplete: () -> Unit,
    progress: Float = 0f,
    showDebugInfo: Boolean = false
) {
    val infiniteTransition = rememberInfiniteTransition()

    // Animações visuais
    val logoScale by animateFloatAsState(
        targetValue = if (progress > 0.1f) 1.0f else 0.7f,
        animationSpec = tween(800, easing = EaseOutBack),
        label = "logoScale"
    )

    val logoAlpha by animateFloatAsState(
        targetValue = if (progress > 0.05f) 1.0f else 0f,
        animationSpec = tween(1000, easing = EaseInOutCubic),
        label = "logoAlpha"
    )

    val glitchActive by remember { mutableStateOf(true) }
    val glitchIntensity by animateFloatAsState(
        targetValue = if (progress < 0.3f) 1f else 0f,
        animationSpec = tween(500),
        label = "glitchIntensity"
    )

    val scanlineProgress by animateFloatAsState(
        targetValue = progress,
        animationSpec = tween(3000, easing = LinearEasing),
        label = "scanlineProgress"
    )

    // Ciclo de pulsação
    val heartbeatPulse by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(1000, easing = EaseInOutQuad),
            repeatMode = RepeatMode.Reverse
        ),
        label = "heartbeatPulse"
    )

    // Particles animation
    val particleOffset by remember { mutableStateOf(0f) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(SplashBrushes.DeepGradient)
    ) {
        // ===== 1. CAMUFLAGEM DIGITAL (Matrix Code) =====
        DigitalCamouflage(progress = progress)

        // ===== 2. EFEITO DE RUÍDO CRT =====
        CRTNoiseEffect(intensity = 1f - progress)

        // ===== 3. SCANLINE VERTICAL =====
        VerticalScanline(progress = scanlineProgress)

        // ===== 4. CÍRCULOS DE PULSO =====
        PulseCircles(intensity = heartbeatPulse, progress = progress)

        // ===== 5. GLITCH EFFECT =====
        if (glitchActive && glitchIntensity > 0.1f) {
            GlitchOverlay(intensity = glitchIntensity)
        }

        // ===== 6. LOGO PRINCIPAL =====
        Box(
            modifier = Modifier
                .fillMaxSize()
                .wrapContentSize(Alignment.Center)
        ) {
            MainLogo(
                scale = logoScale,
                alpha = logoAlpha,
                progress = progress
            )
        }

        // ===== 7. SEÇÃO DE LOADING =====
        LoadingSection(
            progress = progress,
            showDebugInfo = showDebugInfo,
            modifier = Modifier.align(Alignment.BottomCenter)
        )

        // ===== 8. CRÉDITOS =====
        if (progress > 0.7f) {
            CreditsSection(
                progress = progress,
                modifier = Modifier.align(Alignment.BottomCenter)
            )
        }

        // ===== 9. EFEITO DE EMERSÃO =====
        EmersionEffect(progress = progress)

        // ===== 10. PARTÍCULAS DIGITAIS =====
        DigitalParticles(progress = progress, offset = particleOffset)
    }

    // Callback quando completo
    LaunchedEffect(progress) {
        if (progress >= 1.0f) {
            delay(600)
            onComplete()
        }
    }
}

// ==================== 1. CAMUFLAGEM DIGITAL ====================

@Composable
fun DigitalCamouflage(progress: Float) {
    val infiniteTransition = rememberInfiniteTransition()
    val scrollY by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 1000f,
        animationSpec = infiniteRepeatable(
            animation = tween(5000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "scrollY"
    )

    Canvas(modifier = Modifier.fillMaxSize()) {
        val charSize = 20.dp.toPx()
        val cols = (size.width / charSize).toInt()
        val rows = (size.height / charSize).toInt()
        val startY = scrollY % charSize - charSize

        val chars = listOf("0", "1", "D", "E", "M", "U", "L", "#", "@", "&")

        for (row in 0..rows) {
            val y = startY + row * charSize
            if (y in -charSize..size.height) {
                for (col in 0..cols) {
                    val x = col * charSize
                    val alpha = (1f - progress) * random(col, row) * 0.5f

                    drawContext.canvas.nativeCanvas.apply {
                        val paint = android.graphics.Paint().apply {
                            color = android.graphics.Color.argb(
                                (alpha * 255).toInt(),
                                0,
                                (150 + random(col, row) * 105).toInt(),
                                (150 + random(col, row) * 105).toInt()
                            )
                            textSize = charSize * 0.8f
                            typeface = android.graphics.Typeface.MONOSPACE
                        }
                        drawText(
                            chars[(random(col, row) * 100).toInt() % chars.size],
                            x,
                            y + charSize * 0.8f,
                            paint
                        )
                    }
                }
            }
        }
    }
}

// ==================== 2. EFEITO DE RUÍDO CRT ====================

@Composable
fun CRTNoiseEffect(intensity: Float) {
    val random = remember { Random(System.currentTimeMillis()) }

    Canvas(modifier = Modifier.fillMaxSize()) {
        if (intensity > 0.05f) {
            val pixelSize = 4.dp.toPx()
            val cols = (size.width / pixelSize).toInt()
            val rows = (size.height / pixelSize).toInt()

            for (row in 0..rows step 2) {
                for (col in 0..cols step 2) {
                    if (random.nextFloat() < intensity * 0.3f) {
                        drawRect(
                            color = Color(
                                red = random.nextInt(100, 200),
                                green = random.nextInt(100, 200),
                                blue = random.nextInt(150, 255),
                                alpha = random.nextInt(20, 80)
                            ),
                            topLeft = Offset(col * pixelSize, row * pixelSize),
                            size = Size(pixelSize, pixelSize)
                        )
                    }
                }
            }
        }
    }
}

// ==================== 3. SCANLINE VERTICAL ====================

@Composable
fun VerticalScanline(progress: Float) {
    val scanY by animateFloatAsState(
        targetValue = progress * 2000f,
        animationSpec = tween(3000, easing = LinearEasing),
        label = "scanY"
    )

    Canvas(modifier = Modifier.fillMaxSize()) {
        drawLine(
            color = SplashColors.CyanNeon.copy(alpha = 0.4f * (1f - progress)),
            start = Offset(0f, scanY),
            end = Offset(size.width, scanY),
            strokeWidth = 3f,
            pathEffect = PathEffect.dashPathEffect(floatArrayOf(20f, 40f))
        )

        drawRect(
            color = SplashColors.CyanNeon.copy(alpha = 0.08f),
            topLeft = Offset(0f, scanY - 80f),
            size = Size(size.width, 160f)
        )
    }
}

// ==================== 4. CÍRCULOS DE PULSO ====================

@Composable
fun PulseCircles(intensity: Float, progress: Float) {
    val scale1 by animateFloatAsState(
        targetValue = 1f + intensity * 0.5f,
        animationSpec = tween(1000),
        label = "scale1"
    )

    val alpha by animateFloatAsState(
        targetValue = (0.6f - intensity * 0.3f) * (1f - progress),
        animationSpec = tween(1000),
        label = "alpha"
    )

    Box(modifier = Modifier.fillMaxSize()) {
        // Círculo externo - Cyan
        Box(
            modifier = Modifier
                .align(Alignment.Center)
                .size(300.dp)
                .scale(scale1)
                .drawBehind {
                    drawCircle(
                        color = SplashColors.CyanNeon.copy(alpha = alpha),
                        radius = size.width / 2,
                        style = Stroke(width = 2.dp.toPx())
                    )
                }
        )

        // Círculo médio - Magenta
        Box(
            modifier = Modifier
                .align(Alignment.Center)
                .size(300.dp)
                .scale(scale1 * 0.85f)
                .drawBehind {
                    drawCircle(
                        color = SplashColors.MagentaNeon.copy(alpha = alpha * 0.7f),
                        radius = size.width / 2,
                        style = Stroke(width = 1.5.dp.toPx())
                    )
                }
        )

        // Círculo interno - Purple
        Box(
            modifier = Modifier
                .align(Alignment.Center)
                .size(300.dp)
                .scale(scale1 * 0.7f)
                .drawBehind {
                    drawCircle(
                        color = SplashColors.StudioPurple.copy(alpha = alpha * 0.5f),
                        radius = size.width / 2,
                        style = Stroke(width = 1.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 20f)))
                    )
                }
        )
    }
}

// ==================== 5. GLITCH OVERLAY ====================

@Composable
fun GlitchOverlay(intensity: Float) {
    val offsetX by animateFloatAsState(
        targetValue = when ((System.currentTimeMillis() / 100) % 4) {
            0L -> 0f
            1L -> 12f * intensity
            2L -> -8f * intensity
            else -> 4f * intensity
        },
        animationSpec = tween(50),
        label = "glitchX"
    )

    val offsetY by animateFloatAsState(
        targetValue = when ((System.currentTimeMillis() / 100) % 4) {
            0L -> 0f
            1L -> 4f * intensity
            2L -> -2f * intensity
            else -> 0f
        },
        animationSpec = tween(50),
        label = "glitchY"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .offset(x = offsetX.dp, y = offsetY.dp)
            .background(
                brush = SplashBrushes.GlitchGradient,
                alpha = intensity * 0.3f
            )
    )
}

// ==================== 6. LOGO PRINCIPAL ====================

@Composable
fun MainLogo(scale: Float, alpha: Float, progress: Float) {
    val glowIntensity by animateFloatAsState(
        targetValue = if (progress > 0.95f) 1f else 0f,
        animationSpec = tween(400),
        label = "glowIntensity"
    )

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.scale(scale).alpha(alpha)
    ) {
        // Ícone do chip/processador
        Box(
            modifier = Modifier
                .size(140.dp)
                .clip(RoundedCornerShape(24.dp))
                .background(
                    color = SplashColors.Glass,
                    shape = RoundedCornerShape(24.dp)
                )
                .blur(4.dp)
        ) {
            // Chip central
            Box(
                modifier = Modifier
                    .size(80.dp)
                    .align(Alignment.Center)
                    .clip(RoundedCornerShape(16.dp))
                    .background(
                        brush = SplashBrushes.NeonGradient
                    )
            )

            // Anéis concêntricos
            Box(
                modifier = Modifier
                    .size(60.dp)
                    .align(Alignment.Center)
                    .clip(RoundedCornerShape(12.dp))
                    .background(SplashColors.Glass)
            )

            // Letra "D" central
            Text(
                text = "D",
                fontSize = 36.sp,
                fontWeight = FontWeight.Black,
                color = Color.White,
                fontFamily = FontFamily.Monospace,
                modifier = Modifier.align(Alignment.Center)
            )

            // Glow no final
            if (glowIntensity > 0f) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .border(
                            width = 3.dp,
                            color = SplashColors.CyanNeon.copy(alpha = glowIntensity),
                            shape = RoundedCornerShape(24.dp)
                        )
                )
            }
        }

        Spacer(modifier = Modifier.height(32.dp))

        // Título DEEP
        AnimatedLetter("D", 0, SplashColors.CyanNeon)
        AnimatedLetter("E", 100, SplashColors.CyanNeon)
        AnimatedLetter("E", 200, SplashColors.CyanNeon)
        AnimatedLetter("P", 300, SplashColors.CyanNeon)

        Spacer(modifier = Modifier.height(8.dp))

        // Título EMULE
        AnimatedLetter("E", 400, SplashColors.MagentaNeon)
        AnimatedLetter("M", 500, SplashColors.MagentaNeon)
        AnimatedLetter("U", 600, SplashColors.MagentaNeon)
        AnimatedLetter("L", 700, SplashColors.MagentaNeon)
        AnimatedLetter("E", 800, SplashColors.MagentaNeon)

        Spacer(modifier = Modifier.height(24.dp))

        // Subtítulo
        if (progress > 0.3f) {
            AnimatedVisibility(
                visible = true,
                enter = fadeIn(animationSpec = tween(800)) + slideInVertically()
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = "DEEP DARKNESS STUDIOS",
                        fontSize = 10.sp,
                        letterSpacing = 4.sp,
                        color = SplashColors.StudioGlow,
                        fontFamily = FontFamily.Monospace
                    )
                    Text(
                        text = "GHOST MACHINE",
                        fontSize = 12.sp,
                        letterSpacing = 6.sp,
                        color = SplashColors.PurpleNeon,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}

@Composable
fun AnimatedLetter(letter: String, delay: Int, color: Color) {
    var visible by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        delay(delay.toLong())
        visible = true
    }

    AnimatedVisibility(
        visible = visible,
        enter = fadeIn() + scaleIn() + slideInHorizontally()
    ) {
        Text(
            text = letter,
            fontSize = 48.sp,
            fontWeight = FontWeight.Black,
            color = color,
            fontFamily = FontFamily.Monospace,
            letterSpacing = (-4).sp
        )
    }
}

// ==================== 7. LOADING SECTION ====================

@Composable
fun LoadingSection(progress: Float, showDebugInfo: Boolean, modifier: Modifier = Modifier) {
    val loadingTasks = listOf(
        "Initializing Neural Interface" to 5,
        "Loading Libretro Cores" to 10,
        "Scanning ROM Database" to 8,
        "Loading Cyberpunk Overlays" to 7,
        "Compiling Shader Pipeline" to 6,
        "Initializing Oboe Audio" to 5,
        "Configuring Input Mapper" to 5,
        "Restoring Save States" to 4,
        "Synchronizing Cloud Data" to 4,
        "Optimizing Performance" to 6,
        "Applying User Themes" to 5,
        "Deep Darkness Protocol" to 5,
        "System Ready to Play" to 10
    )

    var currentTask by remember { mutableStateOf("") }
    var taskProgress by remember { mutableStateOf(0) }

    LaunchedEffect(progress) {
        var cumulative = 0
        for ((task, weight) in loadingTasks) {
            if (progress * 100 > cumulative) {
                currentTask = task
            }
            cumulative += weight
        }
        taskProgress = (progress * 100).toInt()
    }

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = modifier.padding(bottom = 100.dp)
    ) {
        // Tarefa atual
        Text(
            text = currentTask,
            fontSize = 11.sp,
            color = SplashColors.DigitalGreen,
            fontFamily = FontFamily.Monospace
        )

        Spacer(modifier = Modifier.height(8.dp))

        // Barra de progresso estilo heartbeat
        Box(
            modifier = Modifier
                .width(280.dp)
                .height(6.dp)
                .clip(RoundedCornerShape(3.dp))
                .background(SplashColors.Glass)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth(progress)
                    .fillMaxHeight()
                    .background(
                        brush = SplashBrushes.NeonGradient,
                        shape = RoundedCornerShape(3.dp)
                    )
            )
        }

        Spacer(modifier = Modifier.height(8.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = "${taskProgress}%",
                fontSize = 10.sp,
                color = SplashColors.CyanNeon,
                fontFamily = FontFamily.Monospace
            )

            AnimatedDots()

            if (showDebugInfo) {
                Text(
                    text = "| v3.0.0 | ARM64",
                    fontSize = 8.sp,
                    color = SplashColors.GlassPurple,
                    fontFamily = FontFamily.Monospace
                )
            }
        }
    }
}

@Composable
fun AnimatedDots() {
    val dotStates = listOf("", ".", "..", "...")
    var index by remember { mutableIntStateOf(0) }

    LaunchedEffect(Unit) {
        while (true) {
            delay(400)
            index = (index + 1) % dotStates.size
        }
    }

    Text(
        text = dotStates[index],
        fontSize = 12.sp,
        color = SplashColors.DigitalGreen,
        fontFamily = FontFamily.Monospace
    )
}

// ==================== 8. CRÉDITOS ====================

@Composable
fun CreditsSection(progress: Float, modifier: Modifier = Modifier) {
    val alpha by animateFloatAsState(
        targetValue = ((progress - 0.7f) / 0.3f).coerceIn(0f, 1f),
        animationSpec = tween(300),
        label = "creditsAlpha"
    )

    AnimatedVisibility(
        visible = progress > 0.7f,
        enter = fadeIn(animationSpec = tween(600)) + slideInVertically(),
        modifier = modifier
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .padding(bottom = 160.dp)
                .alpha(alpha)
        ) {
            Divider(
                modifier = Modifier.width(150.dp),
                color = SplashColors.StudioGlow,
                thickness = 1.dp
            )

            Spacer(modifier = Modifier.height(12.dp))

            Text(
                text = "CREATED BY",
                fontSize = 8.sp,
                letterSpacing = 3.sp,
                color = SplashColors.Scanline.copy(alpha = 0.5f),
                fontFamily = FontFamily.Monospace
            )

            Text(
                text = "ERIKA LELLIS",
                fontSize = 18.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 4.sp,
                color = SplashColors.CyanNeon,
                fontFamily = FontFamily.Monospace
            )

            Spacer(modifier = Modifier.height(8.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .clip(CircleShape)
                        .background(SplashColors.StudioGlow)
                )
                Text(
                    text = "DEEP DARKNESS STUDIOS",
                    fontSize = 9.sp,
                    letterSpacing = 2.sp,
                    color = SplashColors.StudioGlow,
                    fontFamily = FontFamily.Monospace
                )
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .clip(CircleShape)
                        .background(SplashColors.StudioGlow)
                )
            }

            Text(
                text = "\"WHERE SHADOWS BECOME GAMES\"",
                fontSize = 8.sp,
                letterSpacing = 1.sp,
                color = SplashColors.PurpleNeon.copy(alpha = 0.7f),
                fontFamily = FontFamily.Monospace
            )
        }
    }
}

// ==================== 9. EFEITO DE EMERSÃO ====================

@Composable
fun EmersionEffect(progress: Float) {
    val infiniteTransition = rememberInfiniteTransition()
    val waveOffset by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 100f,
        animationSpec = infiniteRepeatable(
            animation = tween(2000, easing = EaseInOutQuad),
            repeatMode = RepeatMode.Reverse
        ),
        label = "waveOffset"
    )

    val intensity = (progress - 0.5f).coerceIn(0f, 0.5f) * 2

    Canvas(modifier = Modifier.fillMaxSize()) {
        val centerX = size.width / 2
        val centerY = size.height / 2

        for (i in 0..5) {
            val waveAlpha = intensity * (1f - i / 5f) * 0.3f
            val radius = 100.dp.toPx() + i * 60.dp.toPx() + waveOffset * intensity

            drawCircle(
                color = SplashColors.CyanNeon.copy(alpha = waveAlpha),
                radius = radius,
                center = Offset(centerX, centerY)
            )
        }
    }
}

// ==================== 10. PARTÍCULAS DIGITAIS ====================

@Composable
fun DigitalParticles(progress: Float, offset: Float) {
    val infiniteTransition = rememberInfiniteTransition()
    val particleX by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(3000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "particleX"
    )

    Canvas(modifier = Modifier.fillMaxSize()) {
        val particleCount = (20 * (1f - progress)).toInt()
        val time = System.currentTimeMillis()

        for (i in 0..particleCount) {
            val angle = (time / 1000f + i).toDouble() * Math.PI * 2
            val radius = 150 + (time / 20 % 100)
            val x = size.width / 2 + (cos(angle) * radius).toFloat()
            val y = size.height / 2 + (sin(angle) * radius).toFloat()

            drawCircle(
                color = SplashColors.CyanNeon.copy(alpha = 0.2f),
                radius = 2f,
                center = Offset(x, y)
            )
        }
    }
}

// ==================== FUNÇÕES AUXILIARES ====================

fun random(seed1: Int, seed2: Int): Float {
    val value = (seed1 * 73856093) xor (seed2 * 19349663)
    return ((value % 256).let { if (it < 0) it + 256 else it } / 255f)
}

// ==================== ACTIVITY WRAPPER ====================

@Composable
fun DeepEmuleSplashScreenActivity(
    onSplashComplete: () -> Unit,
    durationMs: Int = 15000
) {
    var progress by remember { mutableStateOf(0f) }
    var startTime by remember { mutableStateOf(System.currentTimeMillis()) }

    LaunchedEffect(Unit) {
        while (progress < 1f) {
            val elapsed = System.currentTimeMillis() - startTime
            progress = (elapsed.toFloat() / durationMs).coerceIn(0f, 1f)
            delay(16) // 60fps update
        }
    }

    DeepEmuleSplashScreen(
        onComplete = onSplashComplete,
        progress = progress,
        showDebugInfo = BuildConfig.DEBUG
    )
}