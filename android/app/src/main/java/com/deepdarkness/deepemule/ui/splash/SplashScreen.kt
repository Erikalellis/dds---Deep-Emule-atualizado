/**
 * SplashScreen.kt - Tela de inicialização "Emersão do Sistema"
 * Animação profissional com efeito de camuflagem e aparecimento
 */

package com.deepdarkness.deepemule.ui.splash

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.deepdarkness.deepemule.ui.theme.DeepEmuleColors
import com.deepdarkness.deepemule.ui.theme.getDeepSeaGradient
import com.deepdarkness.deepemule.ui.theme.getNeonGradient

/**
 * Componente principal da Splash Screen
 * @param onSplashComplete Callback quando a splash termina
 * @param durationMs Duração total da animação em ms
 * @param modifier Modificador Compose para layout
 */
@Composable
fun DeepEmuleSplashScreen(
    modifier: Modifier = Modifier,
    onSplashComplete: () -> Unit = {},
    durationMs: Int = 3000
) {
    var progress by remember { mutableStateOf(0f) }

    // Animação de progresso linear
    val infiniteTransition = rememberInfiniteTransition(label = "splashProgress")

    val animatedProgress by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = durationMs, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "progress"
    )

    // Atualiza progresso
    LaunchedEffect(animatedProgress) {
        progress = animatedProgress
        if (animatedProgress >= 0.99f) {
            onSplashComplete()
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                brush = Brush.verticalGradient(
                    colors = getDeepSeaGradient(),
                    startY = 0f,
                    endY = Float.POSITIVE_INFINITY
                )
            ),
        contentAlignment = Alignment.Center
    ) {
        // Fundo com efeito de ruído digital (opcional)
        DigitalNoiseBackground()

        // Conteúdo principal
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(40.dp, Alignment.CenterVertically)
        ) {
            // Logo com efeito de camuflagem
            LogoEmergence(progress = progress)

            // Barra de progresso com efeito de pulso binário
            ProgressBarBinaryPulse(progress = progress)

            // Texto de status
            SystemStatusText(progress = progress)
        }
    }
}

/**
 * Logo que "emerge" do nada com efeito de fumaça digital
 */
@Composable
private fun LogoEmergence(progress: Float) {
    val infiniteTransition = rememberInfiniteTransition(label = "logoScale")

    // Escala: 0.8 -> 1.0
    val scale by animateFloatAsState(
        targetValue = 0.8f + (progress * 0.2f),
        animationSpec = tween(durationMillis = 800, easing = EaseOutCubic),
        label = "scale"
    )

    // Alpha: 0 -> 1
    val alpha by animateFloatAsState(
        targetValue = if (progress < 0.1f) progress * 10f else 1f,
        animationSpec = tween(durationMillis = 600),
        label = "alpha"
    )

    Box(
        modifier = Modifier
            .size(120.dp)
            .scale(scale)
            .alpha(alpha),
        contentAlignment = Alignment.Center
    ) {
        // Glow background (glassmorphism)
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    color = DeepEmuleColors.CyanNeon.copy(alpha = 0.1f),
                    shape = androidx.compose.foundation.shape.RoundedCornerShape(24.dp)
                )
        )

        // Logo principal com animação de pulso neon
        LogoPulseEffect()
    }
}

/**
 * Efeito de pulso neon no logo
 */
@Composable
private fun LogoPulseEffect() {
    val infiniteTransition = rememberInfiniteTransition(label = "logoPulse")

    val glowAlpha by infiniteTransition.animateFloat(
        initialValue = 0.3f,
        targetValue = 0.8f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1500, easing = EaseInOutQuad),
            repeatMode = RepeatMode.Reverse
        ),
        label = "glowPulse"
    )

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
        modifier = Modifier.fillMaxSize()
    ) {
        // Símbolo de chip/processador
        Text(
            text = "◇",
            style = TextStyle(
                fontSize = 48.sp,
                fontWeight = FontWeight.Bold,
                color = DeepEmuleColors.CyanNeon.copy(alpha = glowAlpha)
            )
        )

        // Nome
        Text(
            text = "DEEP",
            style = TextStyle(
                fontSize = 14.sp,
                fontWeight = FontWeight.ExtraBold,
                color = DeepEmuleColors.TextCyan,
                letterSpacing = 2.sp
            )
        )
    }
}

/**
 * Barra de progresso com efeito de "pulso binário"
 * Simula um batimento cardíaco digital
 */
@Composable
private fun ProgressBarBinaryPulse(progress: Float) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .height(80.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterVertically),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        // Barra principal com gradiente neon
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(4.dp)
                .background(
                    brush = Brush.horizontalGradient(
                        colors = listOf(
                            DeepEmuleColors.BlackObsidian,
                            DeepEmuleColors.SurfaceDark,
                            DeepEmuleColors.BlackObsidian
                        )
                    ),
                    shape = androidx.compose.foundation.shape.RoundedCornerShape(2.dp)
                )
        ) {
            // Preenchimento com efeito de "limpeza"
            Box(
                modifier = Modifier
                    .fillMaxHeight()
                    .fillMaxWidth(progress)
                    .background(
                        brush = Brush.horizontalGradient(
                            colors = getNeonGradient()
                        ),
                        shape = androidx.compose.foundation.shape.RoundedCornerShape(2.dp)
                    )
            )
        }

        // Percentual
        Text(
            text = "${(progress * 100).toInt()}%",
            style = TextStyle(
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                color = DeepEmuleColors.CyanNeon
            )
        )

        // Efeito de pulso binário (pontos animados)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            repeat(8) { index ->
                BinaryPulseCircle(
                    index = index,
                    totalCount = 8,
                    progress = progress,
                    modifier = Modifier.size(6.dp)
                )
                if (index < 7) {
                    Spacer(modifier = Modifier.width(4.dp))
                }
            }
        }
    }
}

/**
 * Círculo que pisca em padrão binário
 */
@Composable
private fun BinaryPulseCircle(
    index: Int,
    totalCount: Int,
    progress: Float,
    modifier: Modifier = Modifier
) {
    val infiniteTransition = rememberInfiniteTransition(label = "pulse$index")

    val delay = (index * 100).toLong()
    val currentPosition = (progress * totalCount) % totalCount.toFloat()

    val alpha by infiniteTransition.animateFloat(
        initialValue = 0.3f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 400, easing = EaseInOutQuad),
            repeatMode = RepeatMode.Reverse,
            initialStartOffset = StartOffset(offsetMillis = delay.toInt())
        ),
        label = "pulseAlpha$index"
    )

    val isActive = index.toFloat() <= currentPosition
    val displayAlpha = if (isActive) alpha else 0.2f

    Box(
        modifier = modifier
            .background(
                color = if (isActive) DeepEmuleColors.CyanNeon else DeepEmuleColors.PurpleMetallic,
                shape = androidx.compose.foundation.shape.CircleShape
            )
            .alpha(displayAlpha)
    )
}

/**
 * Texto de status do sistema
 */
@Composable
private fun SystemStatusText(progress: Float) {
    val messages = listOf(
        "Inicializando núcleos...",
        "Carregando overlays...",
        "Sincronizando inputs...",
        "Verificando permissões...",
        "Pronto para emular..."
    )

    val currentMessageIndex = (progress * (messages.size - 1)).toInt().coerceIn(0, messages.size - 1)
    val currentMessage = messages[currentMessageIndex]

    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        Text(
            text = currentMessage,
            style = TextStyle(
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium,
                color = DeepEmuleColors.TextCyan.copy(alpha = 0.7f),
                letterSpacing = 0.5.sp
            )
        )

        // Animação de carregamento (3 pontos piscando)
        LoadingDots()
    }
}

/**
 * Animação de 3 pontos piscando
 */
@Composable
private fun LoadingDots(
    modifier: Modifier = Modifier
) {
    val infiniteTransition = rememberInfiniteTransition(label = "dots")

    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        repeat(3) { index ->
            val alpha by infiniteTransition.animateFloat(
                initialValue = 0.3f,
                targetValue = 1f,
                animationSpec = infiniteRepeatable(
                    animation = tween(durationMillis = 600, easing = EaseInOutQuad),
                    repeatMode = RepeatMode.Reverse,
                    initialStartOffset = StartOffset(offsetMillis = index * 200)
                ),
                label = "dot$index"
            )

            Box(
                modifier = Modifier
                    .size(4.dp)
                    .background(
                        color = DeepEmuleColors.NeonPulse,
                        shape = androidx.compose.foundation.shape.CircleShape
                    )
                    .alpha(alpha)
            )
        }
    }
}

/**
 * Fundo com efeito de ruído digital sutil
 */
@Composable
private fun DigitalNoiseBackground(modifier: Modifier = Modifier) {
    // Nota: Para um efeito realista, você precisaria de um Canvas ou shader
    // Por enquanto, usamos uma cor semitransparente
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(
                color = DeepEmuleColors.BlackObsidian.copy(alpha = 0.05f)
            )
    )
}

/**
 * Easing customizado
 */
private val EaseOutCubic = CubicBezierEasing(0.215f, 0.61f, 0.355f, 1f)


