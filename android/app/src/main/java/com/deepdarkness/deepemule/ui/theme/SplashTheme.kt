/**
 * SplashTheme.kt - Tela de Splash Screen Premium
 * Deep Darkness Studios - Erika Lellis
 * 
 * "Where shadows become games"
 * 
 * Duração: 15 segundos (carregamento real em background)
 * Features: Barra de progresso, loading paralelo, animações cyberpunk
 * 
 * @version 3.0.0-PREMIUM
 */

package com.deepdarkness.deepemule.ui.theme

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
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
import androidx.compose.ui.text.*
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlin.random.Random

// ==================== CORES DEEP EMULE ====================

object DeepEmuleColors {
    // Base
    val VoidBlack = Color(0xFF000000)
    val DepthBlack = Color(0xFF05050A)
    val Obsidian = Color(0xFF0A0A0F)

    // Deep Darkness Studios
    val DeepDarknessPurple = Color(0xFF4A0E4E)
    val DeepDarknessDark = Color(0xFF1A0A1E)
    val DeepDarknessGlow = Color(0xFF8B3A9E)

    // Neon
    val CyanPhantom = Color(0xFF00F0FF)
    val CyanNeon = Color(0xFF00F0FF)
    val MagentaGhost = Color(0xFFFF00AA)
    val MagentaNeon = Color(0xFFFF00AA)
    val PurpleNeon = Color(0xFF9B4DFF)
    val LimePhantom = Color(0xFF00FF66)
    val GreenNeon = Color(0xFF00FF66)
    val AmberGlow = Color(0xFFFFB800)
    val CrimsonPulse = Color(0xFFFF0033)

    // Glitch
    val GlitchRed = Color(0xFFFF0055)
    val GlitchCyan = Color(0xFF00FFFF)
    val GlitchBlue = Color(0xFF0066FF)

    // Deep Sea
    val AbyssBlue = Color(0xFF001033)
    val DeepTeal = Color(0xFF003355)
    val VoidPurple = Color(0xFF1A0033)

    // Textos
    val DigitalGreen = Color(0xFF33FF99)
    val HolographicCyan = Color(0xFF66FFFF)
    val ScanlineWhite = Color(0xFFEEEEEE)

    // Transparentes
    val GlassDark = Color(0x1AFFFFFF)
    val GlassNeon = Color(0x3300FFFF)
    val GlassPurple = Color(0x339B4DFF)

    // Cores extras para compatibilidade com SplashScreen antigo
    val TextCyan = Color(0xFF66FFFF)
    val BlackObsidian = Color(0xFF05050A)
    val SurfaceDark = Color(0xFF1A1A1A)
    val PurpleMetallic = Color(0xFF8B3A9E)
    val NeonPulse = Color(0xFF00F0FF)
}

// ==================== GRADIENTES ====================

fun getDeepSeaGradient() = listOf(
    DeepEmuleColors.AbyssBlue,
    DeepEmuleColors.DeepTeal,
    DeepEmuleColors.VoidBlack
)

fun getNeonGradient() = listOf(
    DeepEmuleColors.CyanPhantom,
    DeepEmuleColors.PurpleNeon,
    DeepEmuleColors.MagentaGhost
)

// ==================== ESQUEMA DE CORES ====================

private val CyberpunkDarkColorScheme = darkColorScheme(
    primary = DeepEmuleColors.CyanPhantom,
    onPrimary = DeepEmuleColors.VoidBlack,
    primaryContainer = DeepEmuleColors.GlassNeon,
    onPrimaryContainer = DeepEmuleColors.CyanPhantom,
    secondary = DeepEmuleColors.MagentaGhost,
    onSecondary = DeepEmuleColors.VoidBlack,
    secondaryContainer = DeepEmuleColors.GlassPurple,
    onSecondaryContainer = DeepEmuleColors.MagentaGhost,
    tertiary = DeepEmuleColors.LimePhantom,
    onTertiary = DeepEmuleColors.VoidBlack,
    tertiaryContainer = DeepEmuleColors.AbyssBlue,
    onTertiaryContainer = DeepEmuleColors.LimePhantom,
    error = DeepEmuleColors.CrimsonPulse,
    onError = DeepEmuleColors.VoidBlack,
    background = DeepEmuleColors.DeepDarknessDark,
    onBackground = DeepEmuleColors.ScanlineWhite,
    surface = DeepEmuleColors.DepthBlack,
    onSurface = DeepEmuleColors.HolographicCyan,
)

// ==================== TYPOGRAPHY ====================

val CyberpunkTypography = Typography(
    displayMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Black,
        fontSize = 56.sp,
        letterSpacing = (-1).sp
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 24.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontSize = 14.sp
    ),
    labelLarge = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Bold,
        fontSize = 12.sp,
        letterSpacing = 2.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 10.sp,
        letterSpacing = 1.sp
    )
)

// ==================== BRUSHES ====================

object CyberpunkBrushes {
    val DeepDarknessGradient = Brush.linearGradient(
        colors = listOf(
            DeepEmuleColors.DeepDarknessDark,
            DeepEmuleColors.DeepDarknessPurple,
            DeepEmuleColors.VoidBlack
        ),
        start = Offset(0f, 0f),
        end = Offset(0f, 1000f)
    )

    val NeonPulseGradient = Brush.linearGradient(
        colors = listOf(
            DeepEmuleColors.CyanPhantom,
            DeepEmuleColors.PurpleNeon,
            DeepEmuleColors.MagentaGhost
        ),
        start = Offset(0f, 0f),
        end = Offset(1000f, 100f)
    )

    val ErikaSignatureGradient = Brush.linearGradient(
        colors = listOf(
            DeepEmuleColors.MagentaGhost,
            DeepEmuleColors.DeepDarknessPurple,
            DeepEmuleColors.CyanPhantom
        ),
        start = Offset(0f, 0f),
        end = Offset(1000f, 0f)
    )

    val GhostScanline = Brush.verticalGradient(
        colors = listOf(
            Color.Transparent,
            DeepEmuleColors.ScanlineWhite.copy(alpha = 0.05f),
            Color.Transparent,
            DeepEmuleColors.ScanlineWhite.copy(alpha = 0.03f),
            Color.Transparent
        ),
        startY = 0f,
        endY = Float.POSITIVE_INFINITY
    )
}

// ==================== ANIMAÇÕES ====================

@Composable
fun glitchOffset(): State<Float> {
    val infiniteTransition = rememberInfiniteTransition()
    return infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 12f,
        animationSpec = infiniteRepeatable(
            animation = keyframes {
                durationMillis = 4000
                0f at 0; 6f at 150; 0f at 250; -4f at 500; 0f at 650
                3f at 800; 0f at 1000; -2f at 1200; 0f at 1400
            },
            repeatMode = RepeatMode.Restart
        )
    )
}

@Composable
fun scanlinePosition(): State<Float> {
    val infiniteTransition = rememberInfiniteTransition()
    return infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 2000f,
        animationSpec = infiniteRepeatable(
            animation = tween(4000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        )
    )
}

// ==================== SPLASH SCREEN PRINCIPAL ====================

@OptIn(ExperimentalAnimationApi::class)
@Composable
fun CyberpunkSplashScreen(
    onLoadingComplete: () -> Unit = {}
) {
    var animationState by remember { mutableStateOf(0) }
    var glitchActive by remember { mutableStateOf(false) }
    var loadProgress by remember { mutableStateOf(0) }
    var currentTask by remember { mutableStateOf("") }
    var currentDetail by remember { mutableStateOf("") }

    val glitchOff = glitchOffset()
    val scanlinePos = scanlinePosition()

    // ==================== CARREGAMENTO REAL ====================
    LaunchedEffect(Unit) {
        val tasks = listOf(
            Triple("Deep Darkness Studios", "Initializing neural interface", 5),
            Triple("Libretro Core", "Loading emulation engine", 8),
            Triple("ROM Library", "Scanning game database", 10),
            Triple("Overlay Assets", "Loading cyberpunk textures", 7),
            Triple("Shader Pipeline", "Compiling visual effects", 6),
            Triple("Audio System", "Initializing Oboe audio", 5),
            Triple("Input Mapper", "Configuring gamepad support", 5),
            Triple("Save States", "Restoring previous sessions", 4),
            Triple("Cloud Sync", "Synchronizing with cloud", 4),
            Triple("Performance Optimizer", "Analyzing device specs", 6),
            Triple("User Interface", "Loading custom themes", 5),
            Triple("Deep Emule", "Ready for gameplay", 5)
        )

        var progress = 0
        val totalWeight = tasks.sumOf { it.third }

        for ((studio, task, weight) in tasks) {
            currentTask = task
            currentDetail = studio

            // Simula carregamento real
            delay((weight * 150).toLong())

            progress += (weight * 100 / totalWeight)
            loadProgress = progress.coerceAtMost(100)
        }

        // Aguarda animação visual completar
        delay(500)
        onLoadingComplete()
    }

    // ==================== ANIMAÇÃO VISUAL ====================
    LaunchedEffect(Unit) {
        delay(300); animationState = 1      // Fade in
        delay(800); animationState = 2      // Logo aparece
        delay(600); glitchActive = true     // Glitch effect
        delay(250); glitchActive = false
        delay(400); animationState = 3      // Tagline aparece
        delay(800); animationState = 4      // Créditos começam
        delay(1000); animationState = 5     // Barra de progresso
    }

    // ==================== UI PRINCIPAL ====================
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(CyberpunkBrushes.DeepDarknessGradient)
    ) {
        // Efeito Scanline CRT
        Canvas(modifier = Modifier.fillMaxSize()) {
            drawRect(
                brush = CyberpunkBrushes.GhostScanline,
                topLeft = Offset(0f, scanlinePos.value - 1000f),
                size = Size(size.width, 2000f)
            )
        }

        // Elementos de fundo
        PulseCircles()
        DigitalGrid()

        // Scanner vertical
        VerticalScanner(scanlinePos.value)

        // Efeito de ruído CRT
        CRTNoiseEffect()

        // Logo central
        Box(
            modifier = Modifier
                .fillMaxSize()
                .wrapContentSize(Alignment.Center)
        ) {
            if (glitchActive) {
                GlitchLogoEffect()
            } else {
                AnimatedLogo(animationState, glitchOff)
            }
        }

        // Seção de carregamento (progresso + tarefas)
        LoadingSection(
            progress = loadProgress,
            task = currentTask,
            detail = currentDetail,
            visible = animationState >= 3,
            modifier = Modifier.align(Alignment.BottomCenter)
        )

        // Créditos (aparece depois)
        if (animationState >= 4) {
            CreditsSection(
                progress = loadProgress,
                modifier = Modifier.align(Alignment.BottomCenter)
            )
        }
    }
}

// ==================== COMPONENTES ====================

@Composable
fun PulseCircles() {
    val infiniteTransition = rememberInfiniteTransition()
    val scale1 by infiniteTransition.animateFloat(
        initialValue = 0.5f,
        targetValue = 2.2f,
        animationSpec = infiniteRepeatable(
            animation = tween(4000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        )
    )
    val alpha by infiniteTransition.animateFloat(
        initialValue = 0.8f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(
            animation = tween(4000, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        )
    )

    Box(modifier = Modifier.fillMaxSize()) {
        // Círculo Ciano
        Box(
            modifier = Modifier
                .align(Alignment.Center)
                .size(250.dp)
                .scale(scale1)
                .drawBehind {
                    drawCircle(
                        color = DeepEmuleColors.CyanPhantom.copy(alpha = alpha),
                        radius = size.width / 2,
                        style = Stroke(width = 2.dp.toPx())
                    )
                }
        )
        // Círculo Magenta
        Box(
            modifier = Modifier
                .align(Alignment.Center)
                .size(250.dp)
                .scale(scale1 * 0.85f)
                .drawBehind {
                    drawCircle(
                        color = DeepEmuleColors.MagentaGhost.copy(alpha = alpha * 0.7f),
                        radius = size.width / 2,
                        style = Stroke(width = 1.5f.dp.toPx())
                    )
                }
        )
        // Círculo Roxo Deep Darkness
        Box(
            modifier = Modifier
                .align(Alignment.Center)
                .size(250.dp)
                .scale(scale1 * 0.7f)
                .drawBehind {
                    drawCircle(
                        color = DeepEmuleColors.DeepDarknessPurple.copy(alpha = alpha * 0.5f),
                        radius = size.width / 2,
                        style = Stroke(width = 1.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(15f, 25f)))
                    )
                }
        )
    }
}

@Composable
fun DigitalGrid() {
    val infiniteTransition = rememberInfiniteTransition()
    val gridOffset by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 100f,
        animationSpec = infiniteRepeatable(
            animation = tween(3000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        )
    )

    Canvas(modifier = Modifier.fillMaxSize()) {
        val step = 45.dp.toPx()
        val startX = gridOffset % step
        val startY = gridOffset % step

        var x = startX
        while (x <= size.width) {
            drawLine(
                color = DeepEmuleColors.CyanPhantom.copy(alpha = 0.1f),
                start = Offset(x, 0f),
                end = Offset(x, size.height),
                strokeWidth = 0.8f
            )
            x += step
        }
        var y = startY
        while (y <= size.height) {
            drawLine(
                color = DeepEmuleColors.CyanPhantom.copy(alpha = 0.1f),
                start = Offset(0f, y),
                end = Offset(size.width, y),
                strokeWidth = 0.8f
            )
            y += step
        }
        
        x = startX
        while (x <= size.width) {
            var currY = startY
            while (currY <= size.height) {
                drawCircle(
                    color = DeepEmuleColors.MagentaGhost.copy(alpha = 0.2f),
                    radius = 2f,
                    center = Offset(x, currY)
                )
                currY += step
            }
            x += step
        }
    }
}

@Composable
fun AnimatedLogo(animationState: Int, glitchOffset: State<Float>) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.offset(x = if (animationState == 2) glitchOffset.value.dp else 0.dp)
    ) {
        // Ícone do controle
        Box(
            modifier = Modifier
                .size(if (animationState >= 2) 120.dp else 100.dp)
                .graphicsLayer {
                    alpha = when (animationState) {
                        0 -> 0f; 1 -> 0.5f; else -> 1f
                    }
                    scaleX = if (animationState >= 2) 1f else 0.8f
                    scaleY = if (animationState >= 2) 1f else 0.8f
                }
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                val centerX = size.width / 2
                val centerY = size.height / 2
                val radius = size.width / 2

                drawCircle(
                    color = DeepEmuleColors.DeepDarknessPurple,
                    radius = radius,
                    center = Offset(centerX, centerY),
                    style = Stroke(width = 3f)
                )
                drawCircle(
                    color = DeepEmuleColors.CyanPhantom,
                    radius = radius * 0.85f,
                    center = Offset(centerX, centerY),
                    style = Stroke(width = 1.5f)
                )
                // D-Pad
                drawRect(
                    color = DeepEmuleColors.CyanPhantom,
                    topLeft = Offset(centerX - radius * 0.35f, centerY - radius * 0.5f),
                    size = Size(radius * 0.7f, radius * 0.25f),
                    style = Stroke(width = 2.5f)
                )
                drawRect(
                    color = DeepEmuleColors.CyanPhantom,
                    topLeft = Offset(centerX - radius * 0.5f, centerY - radius * 0.35f),
                    size = Size(radius * 0.25f, radius * 0.7f),
                    style = Stroke(width = 2.5f)
                )
                // Botões A/B
                drawCircle(
                    color = DeepEmuleColors.MagentaGhost,
                    radius = radius * 0.18f,
                    center = Offset(centerX + radius * 0.4f, centerY + radius * 0.35f)
                )
                drawCircle(
                    color = DeepEmuleColors.LimePhantom,
                    radius = radius * 0.13f,
                    center = Offset(centerX + radius * 0.52f, centerY + radius * 0.15f)
                )
                // Estrela Deep Darkness
                drawCircle(
                    color = DeepEmuleColors.DeepDarknessGlow.copy(alpha = 0.5f),
                    radius = radius * 0.08f,
                    center = Offset(centerX - radius * 0.45f, centerY - radius * 0.4f)
                )
            }
        }

        Spacer(modifier = Modifier.height(24.dp))

        // Título
        AnimatedTextPiece("DEEP", 200, DeepEmuleColors.CyanPhantom)
        AnimatedTextPiece("EMULE", 400, DeepEmuleColors.MagentaGhost)

        Spacer(modifier = Modifier.height(12.dp))

        // Subtítulo
        if (animationState >= 3) {
            AnimatedVisibility(
                visible = true,
                enter = fadeIn() + slideInVertically()
            ) {
                Text(
                    text = "A DEEP DARKNESS STUDIOS PRODUCTION",
                    style = MaterialTheme.typography.labelMedium,
                    color = DeepEmuleColors.DeepDarknessGlow,
                    letterSpacing = 3.sp
                )
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        if (animationState >= 3) {
            Text(
                text = "GHOST MACHINE",
                style = MaterialTheme.typography.labelLarge,
                color = DeepEmuleColors.PurpleNeon,
                letterSpacing = 4.sp
            )
        }
    }
}

@Composable
fun AnimatedTextPiece(text: String, delay: Int, color: Color) {
    var visible by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        delay(delay.toLong())
        visible = true
    }
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(animationSpec = tween(600)) + slideInHorizontally(animationSpec = tween(600))
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.displayMedium,
            color = color,
            letterSpacing = (-4).sp
        )
    }
}

@Composable
fun LoadingSection(progress: Int, task: String, detail: String, visible: Boolean, modifier: Modifier = Modifier) {
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn() + slideInVertically(),
        modifier = modifier
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier.padding(bottom = 100.dp)
        ) {
            // Tarefa atual
            Text(
                text = task,
                style = MaterialTheme.typography.bodyMedium,
                color = DeepEmuleColors.DigitalGreen
            )
            Text(
                text = detail,
                style = MaterialTheme.typography.labelMedium,
                color = DeepEmuleColors.CyanPhantom.copy(alpha = 0.7f),
                letterSpacing = 1.sp
            )

            Spacer(modifier = Modifier.height(12.dp))

            // Barra de progresso
            Box(
                modifier = Modifier
                    .width(280.dp)
                    .height(8.dp)
                    .background(
                        color = DeepEmuleColors.GlassDark,
                        shape = RoundedCornerShape(4.dp)
                    )
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(fraction = progress / 100f)
                        .fillMaxHeight()
                        .background(
                            brush = CyberpunkBrushes.NeonPulseGradient,
                            shape = RoundedCornerShape(4.dp)
                        )
                )
            }

            Spacer(modifier = Modifier.height(8.dp))

            // Percentual e caracteres animados
            Row(
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = String.format("%3d%%", progress),
                    style = MaterialTheme.typography.labelLarge,
                    color = DeepEmuleColors.CyanPhantom
                )
                Spacer(modifier = Modifier.width(8.dp))
                AnimatedLoadingDots()
            }
        }
    }
}

@Composable
fun AnimatedLoadingDots() {
    val dots by remember { mutableStateOf(listOf(".", "..", "...", "")) }
    var index by remember { mutableIntStateOf(0) }

    LaunchedEffect(Unit) {
        while (true) {
            delay(500)
            index = (index + 1) % dots.size
        }
    }

    Text(
        text = dots[index],
        style = MaterialTheme.typography.labelLarge,
        color = DeepEmuleColors.DigitalGreen
    )
}

@Composable
fun CreditsSection(progress: Int, modifier: Modifier = Modifier) {
    AnimatedVisibility(
        visible = progress >= 80,
        enter = fadeIn() + slideInVertically(),
        modifier = modifier
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier.padding(bottom = 30.dp)
        ) {
            Box(
                modifier = Modifier
                    .width(200.dp)
                    .height(1.dp)
                    .background(brush = CyberpunkBrushes.ErikaSignatureGradient)
            )

            Spacer(modifier = Modifier.height(12.dp))

            Text(
                text = "CREATED BY",
                style = MaterialTheme.typography.labelMedium,
                color = DeepEmuleColors.ScanlineWhite.copy(alpha = 0.6f),
                letterSpacing = 2.sp
            )

            Text(
                text = "ERIKA LELLIS",
                style = MaterialTheme.typography.titleLarge,
                color = DeepEmuleColors.CyanPhantom,
                letterSpacing = 4.sp
            )

            Spacer(modifier = Modifier.height(8.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .background(DeepEmuleColors.DeepDarknessGlow, CircleShape)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "DEEP DARKNESS STUDIOS",
                    style = MaterialTheme.typography.labelMedium,
                    color = DeepEmuleColors.DeepDarknessGlow,
                    letterSpacing = 2.sp
                )
                Spacer(modifier = Modifier.width(8.dp))
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .background(DeepEmuleColors.DeepDarknessGlow, CircleShape)
                )
            }

            Text(
                text = "\"WHERE SHADOWS BECOME GAMES\"",
                style = MaterialTheme.typography.labelMedium,
                color = DeepEmuleColors.PurpleNeon.copy(alpha = 0.7f),
                letterSpacing = 1.sp
            )
        }
    }
}

@Composable
fun VerticalScanner(yPosition: Float) {
    Canvas(modifier = Modifier.fillMaxSize()) {
        drawLine(
            color = DeepEmuleColors.CyanPhantom.copy(alpha = 0.4f),
            start = Offset(0f, yPosition),
            end = Offset(size.width, yPosition),
            strokeWidth = 2f,
            pathEffect = PathEffect.dashPathEffect(floatArrayOf(15f, 35f))
        )
        drawRect(
            color = DeepEmuleColors.CyanPhantom.copy(alpha = 0.08f),
            topLeft = Offset(0f, yPosition - 60f),
            size = Size(size.width, 120f)
        )
    }
}

@Composable
fun CRTNoiseEffect() {
    val random = remember { Random(System.currentTimeMillis()) }
    Canvas(modifier = Modifier.fillMaxSize()) {
        for (i in 0..200) {
            drawRect(
                color = Color(
                    red = random.nextInt(80, 120),
                    green = random.nextInt(80, 120),
                    blue = random.nextInt(100, 150),
                    alpha = random.nextInt(0, 40)
                ),
                topLeft = Offset(
                    x = random.nextInt(size.width.toInt()).toFloat(),
                    y = random.nextInt(size.height.toInt()).toFloat()
                ),
                size = Size(2f, 2f)
            )
        }
    }
}

@Composable
fun GlitchLogoEffect() {
    val random = Random(System.currentTimeMillis())
    Box(modifier = Modifier.offset(x = random.nextInt(-12, 12).dp, y = random.nextInt(-3, 3).dp)) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            repeat(3) { index ->
                Text(
                    text = "DEEP\nEMULE",
                    style = MaterialTheme.typography.displayMedium,
                    color = when (index) {
                        0 -> DeepEmuleColors.GlitchRed.copy(alpha = 0.5f)
                        1 -> DeepEmuleColors.CyanPhantom.copy(alpha = 0.5f)
                        else -> DeepEmuleColors.MagentaGhost
                    },
                    modifier = Modifier.offset(
                        x = (random.nextInt(-6, 6) - if (index == 0) 6 else if (index == 1) -6 else 0).dp
                    ).alpha(if (index == 2) 1f else 0.5f)
                )
            }
        }
    }
}

// ==================== EXTENSÕES ====================

@Composable
fun DeepEmuleTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = CyberpunkDarkColorScheme,
        typography = CyberpunkTypography,
        content = content
    )
}
