/**
 * Deep Emule 2026 - Splash Screen de Pré-carregamento de ROMs
 * @module RomPreloadSplash
 * @description Tela de carregamento com animações cyberpunk, progresso e suporte a erros
 * @version 3.0.0
 * 
 * Deep Darkness Studios - Erika Lellis
 * "Where shadows become games"
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { useRomPreload } from '../hooks/useRomPreload';
import { triggerHaptic } from '@/utils/haptics';
import { IconSymbol } from '@/components/ui/icon-symbol';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ==================== TIPOS ====================

interface SplashScreenProps {
  onComplete?: () => void;
  onError?: (error: string) => void;
  minimal?: boolean;
}

// ==================== COMPONENTE PRINCIPAL ====================

export const RomPreloadSplash: React.FC<SplashScreenProps> = ({ 
  onComplete, 
  onError, 
  minimal = false 
}) => {
  const { initialized, loading, error, stats, retry, reset } = useRomPreload();
  
  // Animações
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const glitchOffset = useRef(new Animated.Value(0)).current;
  const [progress, setProgress] = useState(0);
  const [currentMessage, setCurrentMessage] = useState('Inicializando...');
  
  // Mensagens de carregamento
  const loadingMessages = [
    'Escaneando ROMs...',
    'Verificando integridade...',
    'Carregando biblioteca...',
    'Organizando jogos...',
    'Quase lá...',
  ];
  
  const [messageIndex, setMessageIndex] = useState(0);
  
  // Animação de entrada
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);
  
  // Simular progresso durante carregamento
  useEffect(() => {
    if (loading && !initialized) {
      const interval = setInterval(() => {
        setProgress(prev => {
          const newProgress = Math.min(prev + 2, 90);
          progressAnim.setValue(newProgress / 100);
          return newProgress;
        });
        
        // Mudar mensagem a cada 2 segundos
        setMessageIndex(prev => (prev + 1) % loadingMessages.length);
        setCurrentMessage(loadingMessages[messageIndex % loadingMessages.length]);
      }, 500);
      
      return () => clearInterval(interval);
    }
  }, [loading, initialized, loadingMessages, messageIndex, progressAnim]);
  
  // Animação de glitch periódica
  useEffect(() => {
    const glitchInterval = setInterval(() => {
      Animated.sequence([
        Animated.timing(glitchOffset, {
          toValue: 5,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(glitchOffset, {
          toValue: -3,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(glitchOffset, {
          toValue: 2,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(glitchOffset, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]).start();
    }, 3000);
    
    return () => clearInterval(glitchInterval);
  }, [glitchOffset]);
  
  // Quando terminar o carregamento
  useEffect(() => {
    if (initialized && !loading) {
      // Completar progresso
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }).start();
      
      setProgress(100);
      setCurrentMessage('Pronto!');
      
      const timer = setTimeout(() => {
        onComplete?.();
      }, 800);
      
      return () => clearTimeout(timer);
    }
  }, [initialized, loading, onComplete, progressAnim]);
  
  // Notificar erro
  useEffect(() => {
    if (error) {
      onError?.(error);
    }
  }, [error, onError]);
  
  // Handlers
  const handleRetry = useCallback(() => {
    triggerHaptic('medium');
    setProgress(0);
    setCurrentMessage('Reiniciando...');
    progressAnim.setValue(0);
    retry();
  }, [retry, progressAnim]);
  
  const handleReset = useCallback(() => {
    triggerHaptic('heavy');
    reset();
  }, [reset]);
  
  // ==================== RENDER ====================
  
  if (minimal) {
    return (
      <View style={styles.minimalContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0A0A0A" />
        {loading && !initialized ? (
          <>
            <ActivityIndicator size="large" color="#00F0FF" />
            <Text style={styles.minimalText}>{currentMessage}</Text>
            <View style={styles.minimalProgressContainer}>
              <View style={[styles.minimalProgressBar, { width: `${progress}%` }]} />
            </View>
          </>
        ) : error ? (
          <View style={styles.minimalErrorContainer}>
            <IconSymbol name="error" size={48} color="#FF4444" />
            <Text style={styles.minimalErrorText}>{error}</Text>
            <TouchableOpacity style={styles.minimalRetryButton} onPress={handleRetry}>
              <Text style={styles.minimalRetryText}>Tentar Novamente</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.minimalSuccessContainer}>
            <IconSymbol name="check-circle" size={48} color="#00FF66" />
            <Text style={styles.minimalSuccessText}>Pronto!</Text>
          </View>
        )}
      </View>
    );
  }
  
  // Versão completa com animações cyberpunk
  return (
    <LinearGradient
      colors={['#000033', '#000066', '#000000']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <StatusBar barStyle="light-content" backgroundColor="#0A0A0A" translucent />
      
      <Animated.View 
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Logo com efeito glitch */}
        <Animated.View style={{ transform: [{ translateX: glitchOffset }] }}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIcon}>
              <IconSymbol name="sports-esports" size={64} color="#00F0FF" />
            </View>
            <Text style={styles.logoText}>DEEP EMULE</Text>
            <Text style={styles.logoSubtext}>GHOST MACHINE</Text>
          </View>
        </Animated.View>
        
        {/* Estado de Carregamento */}
        {loading && !initialized && (
          <View style={styles.loadingContainer}>
            {/* Spinner */}
            <View style={styles.spinnerContainer}>
              <ActivityIndicator size="large" color="#00F0FF" />
              <View style={styles.spinnerGlow} />
            </View>
            
            {/* Mensagem */}
            <Text style={styles.statusText}>{currentMessage}</Text>
            
            {/* Barra de Progresso */}
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <Animated.View 
                  style={[
                    styles.progressFill,
                    { width: progressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%']
                      }) }
                  ]}
                />
              </View>
              <Text style={styles.progressText}>{progress}%</Text>
            </View>
            
            {/* Estatísticas (quando disponível) */}
            {stats && stats.totalROMs > 0 && (
              <View style={styles.statsContainer}>
                <Text style={styles.statsText}>
                  📁 {stats.totalROMs} ROM{stats.totalROMs !== 1 ? 's' : ''}
                </Text>
                <Text style={styles.statsText}>
                  🎮 {stats.totalConsoles} Console{stats.totalConsoles !== 1 ? 's' : ''}
                </Text>
              </View>
            )}
          </View>
        )}
        
        {/* Estado de Sucesso */}
        {!loading && initialized && !error && (
          <View style={styles.successContainer}>
            <View style={styles.successIcon}>
              <IconSymbol name="check-circle" size={56} color="#00FF66" />
            </View>
            <Text style={styles.successTitle}>Biblioteca Pronta!</Text>
            {stats && stats.totalROMs > 0 && (
              <Text style={styles.successStats}>
                {stats.totalROMs} jogos disponíveis em {stats.totalConsoles} consoles
              </Text>
            )}
            <Text style={styles.successSubtext}>
              Toque para começar a jogar
            </Text>
          </View>
        )}
        
        {/* Estado de Erro */}
        {!loading && error && (
          <View style={styles.errorContainer}>
            <View style={styles.errorIcon}>
              <IconSymbol name="error" size={56} color="#FF4444" />
            </View>
            <Text style={styles.errorTitle}>Erro ao Carregar Biblioteca</Text>
            <Text style={styles.errorMessage}>{error}</Text>
            
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.retryButton]}
                onPress={handleRetry}
                activeOpacity={0.8}
              >
                <IconSymbol name="refresh" size={20} color="#FFF" />
                <Text style={styles.retryButtonText}>Tentar Novamente</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.button, styles.resetButton]}
                onPress={handleReset}
                activeOpacity={0.8}
              >
                <IconSymbol name="delete" size={20} color="#FF4444" />
                <Text style={styles.resetButtonText}>Resetar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Animated.View>
      
      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Deep Darkness Studios</Text>
        <Text style={styles.versionText}>V3_5_2_MEGA_FINAL</Text>
        <View style={{ height: 10, width: 100, backgroundColor: '#00FFFF', marginTop: 5, borderRadius: 5 }} />
      </View>
    </LinearGradient>
  );
};

// ==================== ESTILOS ====================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  
  // Logo
  logoContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  logoIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(0, 240, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#00F0FF',
  },
  logoText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#00F0FF',
    letterSpacing: 4,
    marginBottom: 8,
  },
  logoSubtext: {
    fontSize: 10,
    color: '#9B4DFF',
    letterSpacing: 3,
  },
  
  // Loading
  loadingContainer: {
    alignItems: 'center',
    width: '100%',
  },
  spinnerContainer: {
    position: 'relative',
    marginBottom: 32,
  },
  spinnerGlow: {
    position: 'absolute',
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 240, 255, 0.1)',
  },
  statusText: {
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 24,
    textAlign: 'center',
  },
  progressContainer: {
    width: '80%',
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#00F0FF',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#888888',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 24,
    marginTop: 32,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
  },
  statsText: {
    fontSize: 12,
    color: '#00F0FF',
  },
  
  // Success
  successContainer: {
    alignItems: 'center',
  },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(0, 255, 102, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#00FF66',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00FF66',
    marginBottom: 12,
  },
  successStats: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  successSubtext: {
    fontSize: 12,
    color: '#888888',
  },
  
  // Error
  errorContainer: {
    alignItems: 'center',
    width: '100%',
  },
  errorIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FF4444',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF4444',
    marginBottom: 12,
  },
  errorMessage: {
    fontSize: 14,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 32,
    opacity: 0.8,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  retryButton: {
    backgroundColor: '#00F0FF',
  },
  retryButtonText: {
    color: '#000',
    fontWeight: 'bold',
  },
  resetButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#FF4444',
  },
  resetButtonText: {
    color: '#FF4444',
    fontWeight: 'bold',
  },
  
  // Footer
  footer: {
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 30 : 20,
  },
  footerText: {
    fontSize: 10,
    color: '#444444',
    marginBottom: 4,
  },
  versionText: {
    fontSize: 9,
    color: '#333333',
  },
  
  // Minimal Variant
  minimalContainer: {
    flex: 1,
    backgroundColor: '#0A0A0A',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  minimalText: {
    marginTop: 16,
    fontSize: 14,
    color: '#888888',
  },
  minimalProgressContainer: {
    width: 200,
    height: 2,
    backgroundColor: '#222222',
    borderRadius: 1,
    marginTop: 16,
    overflow: 'hidden',
  },
  minimalProgressBar: {
    height: '100%',
    backgroundColor: '#00F0FF',
  },
  minimalErrorContainer: {
    alignItems: 'center',
  },
  minimalErrorText: {
    marginTop: 16,
    fontSize: 14,
    color: '#FF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  minimalRetryButton: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    backgroundColor: '#00F0FF',
    borderRadius: 8,
  },
  minimalRetryText: {
    color: '#000',
    fontWeight: 'bold',
  },
  minimalSuccessContainer: {
    alignItems: 'center',
  },
  minimalSuccessText: {
    marginTop: 16,
    fontSize: 16,
    color: '#00FF66',
  },
});

export default RomPreloadSplash;
