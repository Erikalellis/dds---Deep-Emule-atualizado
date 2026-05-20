/**
* Deep Emule 2026 - Sistema de Feedback Tátil Avançado
* @module haptics
* @description Sistema de vibração multi-plataforma com suporte a padrões personalizados e intensidade variável
* @version 3.0.0
* @since 2026-05-07
*/

import { NativeModules, Platform, Vibration } from 'react-native';
// import { Audio } from 'expo-av';
const Audio = { Sound: { createAsync: async () => ({ sound: { setVolumeAsync: async () => {}, playAsync: async () => {}, setOnPlaybackStatusUpdate: () => {}, unloadAsync: async () => {} } }) } }; // Mock

// ==================== TIPOS ====================

export type HapticType =
| 'click'
| 'heavy'
| 'success'
| 'error'
| 'warning'
| 'light'
| 'medium'
| 'rigid'
| 'soft'
| 'selection';

export type HapticIntensity = 'low' | 'medium' | 'high';
export type HapticFeedbackStyle = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';

export interface HapticOptions {
intensity?: HapticIntensity;
duration?: number;
ignoreVibrationSetting?: boolean;
playSound?: boolean;
soundVolume?: number;
}

export interface HapticPattern {
pattern: number[];
intensity: HapticIntensity;
sound?: string;
}

// ==================== CONSTANTES ====================

const HAPTIC_PATTERNS: Record<HapticType, HapticPattern> = {
// Feedback básico
click: {
pattern: [12],
intensity: 'low',
sound: 'click'
},
light: {
pattern: [10],
intensity: 'low',
sound: 'tap'
},
medium: {
pattern: [20],
intensity: 'medium',
sound: 'tap'
},
heavy: {
pattern: [32],
intensity: 'high',
sound: 'thud'
},

// Feedback de notificação
success: {
pattern: [0, 20, 40, 24],
intensity: 'high',
sound: 'success'
},
error: {
pattern: [0, 24, 34, 24],
intensity: 'high',
sound: 'error'
},
warning: {
pattern: [0, 30, 20, 30, 20, 30],
intensity: 'medium',
sound: 'warning'
},

// Feedback tátil moderno (iOS style)
rigid: {
pattern: [15, 10, 15],
intensity: 'medium',
sound: 'rigid'
},
soft: {
pattern: [8],
intensity: 'low',
sound: 'soft'
},
selection: {
pattern: [5],
intensity: 'low',
sound: 'selection'
}
};

// Padrões personalizados para emulação
const EMULATION_PATTERNS = {
buttonPress: [15],           // Toque curto
buttonRelease: [5],          // Feedback sutil
dpadPress: [10],             // D-Pad click
analogMovement: [2],         // Feedback contínuo (não usado diretamente)
  menuOpen: [0, 20, 40, 20],   // Menu abrindo
  menuClose: [20, 10, 20],     // Menu fechando
  saveState: [0, 30, 50, 30],  // Save realizado
  loadState: [0, 20, 40, 20, 40], // Load realizado
  gameLoaded: [0, 100, 50, 100],   // Jogo carregado
  gameReset: [0, 50, 100, 50, 100], // Reset realizado
  fastForward: [10, 20, 30, 20, 10], // Fast forward ativado
};

type SoundName = keyof typeof EMULATION_SOUNDS;

const EMULATION_SOUNDS = {
  click: null,
  tap: null,
  thud: null,
  success: null,
  error: null,
  warning: null,
  rigid: null,
  soft: null,
  selection: null,
};

// ==================== CONFIGURAÇÕES ====================

let hapticEnabled = true;
let soundEnabled = true;
let globalIntensity: HapticIntensity = 'medium';
let lastVibrationTime = 0;
const MIN_VIBRATION_INTERVAL_MS = 50; // Evitar vibrações muito frequentes

// ==================== INTERFACES NATIVAS ====================

type NativeHapticModule = {
  vibrate?: (type: HapticType) => void;
  impactAsync?: (style: HapticFeedbackStyle) => Promise<void>;
  notificationAsync?: (type: 'success' | 'warning' | 'error') => Promise<void>;
  selectionAsync?: () => Promise<void>;
};

const NativeHaptic: NativeHapticModule | undefined = NativeModules.HapticFeedback;

// ==================== FUNÇÕES PRINCIPAIS ====================

/**
 * Dispara feedback tátil com intensidade ajustável
 * @param type - Tipo de feedback
 * @param options - Opções adicionais
 */
export async function triggerHaptic(
  type: HapticType = 'click',
  options?: HapticOptions
): Promise<void> {
  if (!hapticEnabled) return;

  // Debounce para evitar vibrações excessivas
  const now = Date.now();
  if (now - lastVibrationTime < MIN_VIBRATION_INTERVAL_MS) {
    return;
  }
  lastVibrationTime = now;

  const pattern = HAPTIC_PATTERNS[type];
  const intensity = options?.intensity || pattern.intensity;
  const duration = options?.duration || (Array.isArray(pattern.pattern) 
    ? Math.max(...pattern.pattern) 
    : pattern.pattern);
  
  // Ajustar intensidade baseada na configuração global
  const finalIntensity = adjustIntensity(intensity, options?.ignoreVibrationSetting);

  try {
    if (Platform.OS === 'ios') {
      await triggerIOS(type, finalIntensity);
    } else if (Platform.OS === 'android') {
      await triggerAndroid(type, finalIntensity, duration);
    }
  } catch (error) {
    console.warn('Haptic feedback failed:', error);
    // Fallback para Vibration API
    fallbackVibration(pattern.pattern);
  }

  // Play sound effect se habilitado
  if (options?.playSound !== false && soundEnabled && pattern.sound) {
    await playSoundEffect(pattern.sound as SoundName, options?.soundVolume);
  }
}

/**
 * Dispara vibração contínua (para analog sticks, etc.)
 * @param durationMs - Duração em milissegundos
 * @param intensity - Intensidade da vibração
 */
export async function triggerContinuousVibration(
  durationMs: number,
  intensity: HapticIntensity = 'medium'
): Promise<void> {
  if (!hapticEnabled) return;

  const intensityValue = getIntensityValue(intensity);
  
  if (Platform.OS === 'android') {
    // Android 8+ suporta amplitude variável
    if (Number(Platform.Version) >= 26) {

      Vibration.vibrate(
        Array(Math.floor(durationMs / 10)).fill(intensityValue),
        false
      );
    } else {
      Vibration.vibrate(durationMs);
    }
  } else if (Platform.OS === 'ios') {
    // iOS: padrões curtos repetidos
    const interval = setInterval(() => {
      triggerIOS('light', intensity);
    }, 100);
    
    setTimeout(() => clearInterval(interval), durationMs);
  }
}

/**
 * Para qualquer vibração em andamento
 */
export function cancelHaptic(): void {
  Vibration.cancel();
}

/**
 * Configurações globais do sistema háptico
 */
export const hapticSettings = {
  /**
   * Habilita/desabilita feedback tátil globalmente
   */
  setEnabled: (enabled: boolean): void => {
    hapticEnabled = enabled;
    if (!enabled) {
      cancelHaptic();
    }
  },
  
  /**
   * Habilita/desabilita sons de feedback
   */
  setSoundEnabled: (enabled: boolean): void => {
    soundEnabled = enabled;
  },
  
  /**
   * Define intensidade global
   */
  setGlobalIntensity: (intensity: HapticIntensity): void => {
    globalIntensity = intensity;
  },
  
  /**
   * Obtém configurações atuais
   */
  getSettings: () => ({
    enabled: hapticEnabled,
    soundEnabled,
    intensity: globalIntensity,
  }),
};

// ==================== FUNÇÕES INTERNAS ====================

/**
 * Trigger para iOS usando UIImpactFeedbackGenerator
 */
async function triggerIOS(type: HapticType, intensity: HapticIntensity): Promise<void> {
  const style = mapToIOSStyle(intensity);
  
  if (type === 'success' || type === 'error' || type === 'warning') {
    const notificationType = type === 'success' ? 'success' : type === 'error' ? 'error' : 'warning';
    await NativeHaptic?.notificationAsync?.(notificationType);
  } else if (type === 'selection') {
    await NativeHaptic?.selectionAsync?.();
  } else {
    await NativeHaptic?.impactAsync?.(style);
  }
}

/**
 * Trigger para Android com amplitude personalizada
 */
async function triggerAndroid(
  type: HapticType,
  intensity: HapticIntensity,
  duration: number
): Promise<void> {
  const pattern = HAPTIC_PATTERNS[type];
  
  if (NativeHaptic?.vibrate) {
    // Usa módulo nativo se disponível
    NativeHaptic.vibrate(type);
    return;
  }
  
  // Android 8+ suporta amplitude
  if (Number(Platform.Version) >= 26) {

    const amplitude = getIntensityValue(intensity);
    Vibration.vibrate(
      Array.isArray(pattern.pattern) 
        ? pattern.pattern.map(v => Math.floor(v * amplitude / 100))
        : [Math.floor(duration * amplitude / 100)],
      false
    );
  } else {
    // Fallback para versões antigas
    fallbackVibration(pattern.pattern);
  }
}

/**
 * Fallback usando Vibration API padrão
 */
function fallbackVibration(pattern: number | number[]): void {
  if (Array.isArray(pattern)) {
    Vibration.vibrate(pattern, false);
  } else {
    Vibration.vibrate(pattern);
  }
}

/**
 * Mapeia intensidade para estilo iOS
 */
function mapToIOSStyle(intensity: HapticIntensity): HapticFeedbackStyle {
  switch (intensity) {
    case 'low': return 'light';
    case 'medium': return 'medium';
    case 'high': return 'heavy';
    default: return 'medium';
  }
}

/**
 * Converte intensidade para valor numérico (0-255)
 */
function getIntensityValue(intensity: HapticIntensity): number {
  switch (intensity) {
    case 'low': return 50;
    case 'medium': return 128;
    case 'high': return 255;
    default: return 128;
  }
}

/**
 * Ajusta intensidade baseada na configuração global
 */
function adjustIntensity(
  requested: HapticIntensity,
  ignoreGlobal: boolean = false
): HapticIntensity {
  if (ignoreGlobal) return requested;
  
  const levels: Record<HapticIntensity, number> = {
    low: 1,
    medium: 2,
    high: 3,
  };
  
  const globalLevel = levels[globalIntensity];
  const requestedLevel = levels[requested];
  
  if (requestedLevel <= globalLevel) return requested;
  
  // Encontra a intensidade mais próxima permitida
  const allowed = Object.entries(levels)
    .filter(([_, level]) => level <= globalLevel)
    .sort((a, b) => b[1] - a[1]);
  
  return allowed[0][0] as HapticIntensity;
}

/**
 * Reproduz efeito sonoro
 */
async function playSoundEffect(soundName: SoundName, volume?: number): Promise<void> {
  try {
    const soundFile = EMULATION_SOUNDS[soundName];
    if (!soundFile) return;
    
    const { sound } = await Audio.Sound.createAsync(soundFile);
    await sound.setVolumeAsync(volume ?? 0.3);
    await sound.playAsync();
    
    // Limpar depois de terminar
    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.isLoaded && status.didJustFinish) {
        sound.unloadAsync();
      }
    });
  } catch (error) {
    // Silenciosamente falha - som não é crítico
  }
}

// ==================== FUNÇÕES ESPECÍFICAS PARA EMULAÇÃO ====================

/**
 * Dispara feedback para botão pressionado
 * @param buttonName - Nome do botão
 * @param isHeavy - Se é um botão de ação pesada
 */
export function buttonPress(buttonName: string, isHeavy: boolean = false): void {
  const type = isHeavy ? 'heavy' : 'click';
  triggerHaptic(type, { intensity: isHeavy ? 'high' : 'medium' });
}

/**
 * Dispara feedback para movimentação de D-Pad
 */
export function dpadMove(): void {
  triggerHaptic('selection', { intensity: 'low', duration: 5 });
}

/**
 * Dispara feedback para save/load de estado
 */
export function saveStateFeedback(): void {
  triggerHaptic('success', { intensity: 'high', playSound: true });
}

export function loadStateFeedback(): void {
  triggerHaptic('medium', { intensity: 'medium', playSound: true });
}

/**
 * Dispara feedback para menu
 */
export function menuOpenFeedback(): void {
  triggerHaptic('rigid', { intensity: 'medium' });
}

export function menuCloseFeedback(): void {
  triggerHaptic('soft', { intensity: 'low' });
}

/**
 * Dispara feedback para toggle de recurso (fast forward, etc.)
 */
export function toggleFeatureFeedback(enabled: boolean): void {
  if (enabled) {
    triggerHaptic('heavy', { intensity: 'high' });
  } else {
    triggerHaptic('light', { intensity: 'low' });
  }
}

/**
 * Dispara sequência de feedback para inicialização do emulador
 */
export async function bootFeedback(): Promise<void> {
  await triggerHaptic('heavy', { intensity: 'high', duration: 100 });
  await new Promise(resolve => setTimeout(resolve, 50));
  await triggerHaptic('medium', { intensity: 'medium', duration: 50 });
  await new Promise(resolve => setTimeout(resolve, 30));
  await triggerHaptic('light', { intensity: 'low', duration: 30 });
}

// ==================== HOOKS ====================

import { useEffect, useRef } from 'react';

/**
 * Hook para gerenciar feedback durante longas operações
 * @param isActive - Se a operação está ativa
 * @param intervalMs - Intervalo entre vibrações
 */
export function useHapticFeedback(isActive: boolean, intervalMs: number = 500): void {
  const intervalRef = useRef<NodeJS.Timeout>();
  
  useEffect(() => {
    if (isActive) {
      intervalRef.current = setInterval(() => {
        triggerHaptic('selection', { intensity: 'low' });
      }, intervalMs);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isActive, intervalMs]);
}

/**
 * Hook para debounce de feedback (evita vibrações excessivas)
 * @param delay - Delay em ms
 */
export function useDebouncedHaptic(delay: number = 100): (type: HapticType) => void {
  const lastCall = useRef(0);
  
  return (type: HapticType) => {
    const now = Date.now();
    if (now - lastCall.current >= delay) {
      lastCall.current = now;
      triggerHaptic(type);
    }
  };
}

// ==================== UTILITÁRIOS ====================

/**
 * Verifica se o dispositivo suporta feedback tátil avançado
 */
export function isHapticSupported(): boolean {
  return Platform.OS === 'ios' || (Platform.OS === 'android' && Platform.Version >= 21);
}

/**
 * Pede permissão para usar feedback tátil (Android 13+)
 */
export async function requestHapticPermission(): Promise<boolean> {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    // Android 13+ requer permissão SCHEDULE_EXACT_ALARM para vibrações precisas
    try {
      // Implementar permissão se necessário
      return true;
    } catch {
      return false;
    }
  }
  return true;
}

// ==================== EXPORTAÇÕES ====================

export default {
  triggerHaptic,
  triggerContinuousVibration,
  cancelHaptic,
  hapticSettings,
  buttonPress,
  dpadMove,
  saveStateFeedback,
  loadStateFeedback,
  menuOpenFeedback,
  menuCloseFeedback,
  toggleFeatureFeedback,
  bootFeedback,
  isHapticSupported,
  requestHapticPermission,
  useHapticFeedback,
  useDebouncedHaptic,
};