import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useRomPreload } from '../hooks/useRomPreload';

interface SplashScreenProps {
  onComplete?: () => void;
}

/**
 * Componente de splash legado que mostra a preparação da biblioteca local.
 * A arquitetura híbrida não executa extração global de ZIPs nesta etapa.
 * Geralmente usado no App.tsx ou em um contexto de boot
 */
export const RomPreloadSplash: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const { initialized, loading, error, stats, retry, reset } = useRomPreload();

  React.useEffect(() => {
    if (initialized && !loading) {
      // Aguardar um pouco antes de completar para melhor UX
      const timer = setTimeout(() => {
        onComplete?.();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [initialized, loading, onComplete]);

  return (
    <View style={styles.container}>
      {/* Logo/Imagem */}
      <View style={styles.logoContainer}>
        <Text style={styles.appName}>DeepMule</Text>
      </View>

      {/* Loading State */}
      {loading && (
        <View style={styles.contentContainer}>
          <ActivityIndicator size="large" color="#FF6B6B" style={styles.spinner} />
          <Text style={styles.statusText}>Preparando biblioteca local...</Text>
          <Text style={styles.subtitleText}>Os ZIPs permanecem compactados e serão extraídos apenas ao abrir um jogo</Text>
        </View>
      )}

      {/* Success State */}
      {!loading && initialized && !error && (
        <View style={styles.contentContainer}>
          <View style={styles.successIcon}>
            <Text style={styles.checkmark}>✓</Text>
          </View>
          <Text style={styles.successText}>Biblioteca pronta!</Text>
          {stats && (
            <Text style={styles.statsText}>
              {stats.totalROMs} jogo{stats.totalROMs !== 1 ? 's' : ''} • {stats.totalConsoles} console{stats.totalConsoles !== 1 ? 's' : ''}
            </Text>
          )}
        </View>
      )}

      {/* Error State */}
      {!loading && error && (
        <View style={styles.contentContainer}>
          <View style={styles.errorIcon}>
            <Text style={styles.errorMark}>!</Text>
          </View>
          <Text style={styles.errorTitle}>Erro ao Carregar</Text>
          <Text style={styles.errorMessage}>{error}</Text>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.retryButton]}
              onPress={retry}
            >
              <Text style={styles.buttonText}>Tentar Novamente</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.resetButton]}
              onPress={reset}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>v1.0.0</Text>
      </View>
    </View>
  );
};

export default RomPreloadSplash;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 40,
  },

  logoContainer: {
    marginTop: 60,
    alignItems: 'center',
  },

  appName: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FF6B6B',
    letterSpacing: 2,
  },

  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },

  spinner: {
    marginBottom: 30,
  },

  statusText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
    textAlign: 'center',
  },

  subtitleText: {
    fontSize: 14,
    color: '#b0b0b0',
    textAlign: 'center',
    marginTop: 8,
  },

  // Success State
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  checkmark: {
    fontSize: 48,
    color: '#ffffff',
    fontWeight: 'bold',
  },

  successText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#4CAF50',
    marginBottom: 12,
  },

  statsText: {
    fontSize: 16,
    color: '#b0b0b0',
    marginTop: 12,
  },

  // Error State
  errorIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FF6B6B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  errorMark: {
    fontSize: 48,
    color: '#ffffff',
    fontWeight: 'bold',
  },

  errorTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FF6B6B',
    marginBottom: 12,
  },

  errorMessage: {
    fontSize: 14,
    color: '#b0b0b0',
    textAlign: 'center',
    marginBottom: 30,
  },

  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },

  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 140,
  },

  retryButton: {
    backgroundColor: '#FF6B6B',
  },

  resetButton: {
    backgroundColor: '#2a2a3e',
    borderWidth: 2,
    borderColor: '#FF6B6B',
  },

  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 14,
  },

  resetButtonText: {
    color: '#FF6B6B',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 14,
  },

  footer: {
    marginBottom: 10,
  },

  footerText: {
    color: '#666666',
    fontSize: 12,
  },
});

