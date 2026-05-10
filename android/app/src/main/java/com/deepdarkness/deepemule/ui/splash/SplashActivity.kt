/**
 * SplashActivity.kt - Activity que exibe a Splash Screen
 * Gerencia o ciclo de vida e transição para MainActivity
 */

package com.deepdarkness.deepemule.ui.splash

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import androidx.lifecycle.lifecycleScope
import com.deepdarkness.deepemule.MainActivity
import com.deepdarkness.deepemule.ui.theme.DeepEmuleTheme
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Splash Screen Activity
 * Exibida no startup do app, com animação de "emersão"
 */
class SplashActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Define conteúdo com tema Deep Emule
        setContent {
            DeepEmuleTheme {
                DeepEmuleSplashScreen(
                    modifier = Modifier.fillMaxSize(),
                    onSplashComplete = {
                        navigateToMain()
                    },
                    durationMs = 3000 // 3 segundos
                )
            }
        }
    }

    /**
     * Navega para MainActivity com transição suave
     */
    private fun navigateToMain() {
        lifecycleScope.launch {
            // Pequeno delay para garantir que a animação complete
            delay(300)

            val intent = Intent(this@SplashActivity, MainActivity::class.java).apply {
                // Previne voltar para splash ao pressionar back
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
            }

            startActivity(intent)

            // Animação de transição suave (fade out)
            overridePendingTransition(
                android.R.anim.fade_in,
                android.R.anim.fade_out
            )

            finish()
        }
    }
}

