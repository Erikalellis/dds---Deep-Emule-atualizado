/**
 * Deep Emule 2026 - Emulador Ultra-Otimizado com Libretro
 * @module Emulador
 * @description Tela de emulação com baixa latência, suporte multi-touch e performance AAA
 * @version 3.0.0
 * @since 2026-05-07
 */

import {
  Modal,
  ScrollView,
  Switch,
  useWindowDimensions,
  Image,
  StatusBar,
  ActivityIndicator,
  PanResponder,
  GestureResponderEvent,
  Platform,
  BackHandler,
  Vibration,
  View as RNView,
} from 'react-native';
import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  useContext,
  createContext,
} from 'react';
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  Extrapolate,
  runOnJS,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';
import { BlurView } from '@react-native-community/blur';
import Slider from '@react-native-community/slider';
// import { useKeepAwake } from 'expo-keep-awake';
const useKeepAwake = () => {}; // Mock
import { useEmulacao } from "@/lib/contexto-emulacao";
import { gerenciadorEmulador, inferirNucleoPorExtensao } from "@/lib/libretro-emulador";
import {
  StyledView as View,
  StyledText as Text,
  StyledTouchableOpacity as TouchableOpacity,
  StyledSafeAreaView as StyledSafeArea,
} from "@/components/styled";
import { Colors, Spacing, Typography } from '@/theme/designSystem';
import { triggerHaptic, HapticType } from '@/utils/haptics';
// import { performanceMonitor } from '@/utils/performanceMonitor';
// import { analyticsTracker } from '@/utils/analytics';
const performanceMonitor = { markKeyPress: () => {}, markAnalogInput: () => {}, startSession: () => {}, endSession: () => {}, getSessionDuration: () => 0 };
const analyticsTracker = { trackEvent: () => {} };
import { LibretroView } from "@/components/libretro-view";
import { GestureHandler } from '@/components/GestureHandler';

// ==================== CONSTANTES ====================
const ANALOG_DEADZONE = 0.15;
const TOUCH_SAMPLE_RATE_MS = 16; // 60fps
const VIBRATION_ON_PRESS_MS = 15;
const FAST_FORWARD_SPEED = 2.0;
const SLOW_MOTION_SPEED = 0.5;

// ==================== TIPOS ====================
interface EmuladorParams {
  romPath: string;
  coreId?: string;
  titulo?: string;
  consoleType?: string;
  lastPlayed?: number;
  source?: string;
  resumeState?: number;
}

interface TouchPoint {
  id: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  timestamp: number;
}

interface ButtonConfig {
  key: string;
  label: string;
  color: string;
  x: number;
  y: number;
  size: number;
  isAnalog?: boolean;
  analogAxis?: 'x' | 'y';
}

// ==================== CORES POR CONSOLE ====================
const PLAYER_ACCENT_BY_CORE: Record<string, string> = {
  'fceumm_libretro_android.so': '#ff4b4b',
  'snes9x_libretro_android.so': '#b19cd9',
  'genesis_plus_gx_libretro_android.so': '#3498db',
  'pcsx_rearmed_libretro_android.so': '#4da3ff',
  'mupen64plus_next_libretro_android.so': '#1abc9c',
  'mgba_libretro_android.so': '#2ecc71',
  'fbneo_libretro_android.so': '#e67e22',
  'gambatte_libretro_android.so': '#f39c12',
};

const SYSTEM_COLORS: Record<string, ButtonColors> = {
  SNES: { A: '#E74C3C', B: '#F1C40F', X: '#3498DB', Y: '#2ECC71' },
  NES: { A: '#FF4B4B', B: '#FF4B4B' },
  GBA: { A: '#2ECC71', B: '#F1C40F', L: '#3498DB', R: '#E74C3C' },
  PS1: { A: '#2ECC71', B: '#E74C3C', X: '#3498DB', Y: '#F1C40F', L1: '#9B59B6', R1: '#9B59B6' },
  N64: { A: '#2ECC71', B: '#E74C3C', Z: '#F39C12' },
  DEFAULT: { A: '#FFD700', B: '#FF4B4B', X: '#3498DB', Y: '#2ECC71' },
};

// ==================== CONTEXTO DE PERFORMANCE ====================
interface PerformanceContextType {
  fps: number;
  frameTime: number;
  isThrottling: boolean;
}

const PerformanceContext = createContext<PerformanceContextType>({
  fps: 60,
  frameTime: 16.6,
  isThrottling: false,
});

// ==================== COMPONENTE PRINCIPAL ====================
export default function Emulador() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { iniciarJogo, pararJogo, salvarEstado, pausarJogo, retomarJogo, carregarEstado } = useEmulacao();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  
  // Keep screen awake durante emulação
  useKeepAwake();

  // ==================== STATE ====================
  const [inicializando, setInicializando] = useState(true);
  const [erroInicializacao, setErroInicializacao] = useState<string | null>(null);
  const [pausado, setPausado] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<'principal' | 'video' | 'audio' | 'saves' | 'cheats'>('principal');
  const [saveInfo, setSaveInfo] = useState<Record<number, SaveInfo>>({});
  const [scanlines, setScanlines] = useState(false);
  const [bilinearFilter, setBilinearFilter] = useState(false);
  const [fastForward, setFastForward] = useState(false);
  const [slowMotion, setSlowMotion] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(true);
  const [touchVibration, setTouchVibration] = useState(true);
  const [opacityControls, setOpacityControls] = useState(0.7);
  const [currentFPS, setCurrentFPS] = useState(0);
  const [renderScale, setRenderScale] = useState(1.0);
  const [touchPoints, setTouchPoints] = useState<TouchPoint[]>([]);
  const [activeGestures, setActiveGestures] = useState<Set<string>>(new Set());

  // Refs
  const libretroViewRef = useRef<any>(null);
  const framerateInterval = useRef<NodeJS.Timeout>();
  const lastFrameTime = useRef(Date.now());
  const frameCount = useRef(0);
  
  // Animated values
  const controlsOpacity = useSharedValue(opacityControls);
  const menuAnimation = useSharedValue(0);
  const batteryLevel = useSharedValue(100);
  const deviceTemperature = useSharedValue(35);

  // ==================== PARAMS ====================
  const romPath = route.params?.romPath ?? '';
  const coreId = route.params?.coreId ?? inferirNucleoPorExtensao(romPath);
  const coreNomeNormalizado = coreId.endsWith('.so') ? coreId : `${coreId}.so`;
  const accentColor = PLAYER_ACCENT_BY_CORE[coreNomeNormalizado] ?? Colors.primary;
  const titulo = route.params?.titulo ?? 'Jogo';
  const consoleType = route.params?.consoleType ?? detectarConsolePorCore(coreNomeNormalizado);
  const resumeState = route.params?.resumeState ?? -1;

  const sistemaDetectado = useMemo(() => {
    const p = coreNomeNormalizado.toLowerCase();
    if (p.includes('snes')) return 'SNES';
    if (p.includes('fceumm')) return 'NES';
    if (p.includes('mgba') || p.includes('gambatte')) return 'GBA';
    if (p.includes('pcsx')) return 'PS1';
    if (p.includes('mupen')) return 'N64';
    if (p.includes('genesis')) return 'MEGA_DRIVE';
    if (p.includes('fbneo')) return 'NEO_GEO';
    return 'DEFAULT';
  }, [coreNomeNormalizado]);

  const btnColors = SYSTEM_COLORS[sistemaDetectado] ?? SYSTEM_COLORS.DEFAULT;

  // ==================== LAYOUT DINÂMICO ====================
  const controls = useMemo(() => {
    const minSide = isLandscape ? height : width;
    const padSize = Math.max(120, Math.min(180, Math.round(minSide * 0.42)));
    const actionSize = Math.round(padSize * 0.38);
    const actionOffset = Math.round((padSize - actionSize) / 2);
    
    // Layout adaptativo baseado no console
    const hasAnalogSticks = ['PS1', 'N64'].includes(sistemaDetectado);
    const hasFourFaceButtons = !['NES', 'GBA'].includes(sistemaDetectado);
    const hasShoulderButtons = !['NES'].includes(sistemaDetectado);

    return {
      padSize,
      actionSize,
      actionOffset,
      hasAnalogSticks,
      hasFourFaceButtons,
      hasShoulderButtons,
      hudPadding: width < 390 ? Spacing.md : Spacing.lg,
      buttonGap: Math.max(8, Math.round(actionSize * 0.15)),
    };
  }, [height, width, isLandscape, sistemaDetectado]);

  // ==================== TOUCH HANDLERS OTIMIZADOS ====================
  
  const pressIn = useCallback((key: string, haptic: boolean = true) => {
    return () => {
      if (haptic && touchVibration) {
        triggerHaptic(HapticType.IMPACT_LIGHT);
        if (Platform.OS === 'android') {
          Vibration.vibrate(VIBRATION_ON_PRESS_MS);
        }
      }
      
      performanceMonitor.markKeyPress(key);
      gerenciadorEmulador.enviarInput(key, true);
      
      analyticsTracker.trackEvent('button_press', {
        button: key,
        console: sistemaDetectado,
        isLandscape,
      });
    };
  }, [touchVibration, sistemaDetectado, isLandscape]);

  const pressOut = useCallback((key: string) => {
    return () => {
      gerenciadorEmulador.enviarInput(key, false);
    };
  }, []);

  // ==================== ANALOG STICK HANDLER ====================
  const analogStickHandler = useCallback((
    stick: 'left' | 'right',
    x: number,
    y: number,
    isActive: boolean
  ) => {
    let processedX = x;
    let processedY = y;
    
    // Aplicar deadzone
    const magnitude = Math.hypot(x, y);
    if (magnitude < ANALOG_DEADZONE) {
      processedX = 0;
      processedY = 0;
    } else {
      // Curva de resposta exponencial para melhor controle
      const scale = (magnitude - ANALOG_DEADZONE) / (1 - ANALOG_DEADZONE);
      const shapedMagnitude = Math.pow(scale, 1.5);
      const angle = Math.atan2(y, x);
      processedX = Math.cos(angle) * shapedMagnitude;
      processedY = Math.sin(angle) * shapedMagnitude;
    }
    
    const stickId = stick === 'left' ? 0 : 1;
    gerenciadorEmulador.enviarAnalogico(stickId, 0, processedX);
    gerenciadorEmulador.enviarAnalogico(stickId, 1, processedY);
    
    if (isActive) {
      performanceMonitor.markAnalogInput(stick, processedX, processedY);
    }
  }, []);

  // ==================== GESTURES MULTI-TOUCH ====================
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt: GestureResponderEvent) => {
        const touch = evt.nativeEvent.touches[0];
        const newTouch: TouchPoint = {
          id: touch.identifier,
          x: touch.locationX,
          y: touch.locationY,
          startX: touch.locationX,
          startY: touch.locationY,
          timestamp: Date.now(),
        };
        setTouchPoints(prev => [...prev, newTouch]);
        
        // Detectar gestos especiais
        if (evt.nativeEvent.touches.length === 3) {
          // Três dedos = menu rápido
          setMenuAberto(true);
          triggerHaptic(HapticType.NOTIFICATION_SUCCESS);
        }
      },
      onPanResponderMove: (evt: GestureResponderEvent) => {
        const updatedPoints = evt.nativeEvent.touches.map(touch => ({
          id: touch.identifier,
          x: touch.locationX,
          y: touch.locationY,
          startX: touch.locationX,
          startY: touch.locationY,
          timestamp: Date.now(),
        }));
        setTouchPoints(updatedPoints);
      },
      onPanResponderRelease: () => {
        setTouchPoints([]);
      },
    })
  ).current;

  // ==================== SAVE STATES ====================
  const carregarSaves = useCallback(async () => {
    const infos: Record<number, SaveInfo> = {};
    for (let i = 0; i < 10; i++) {
      const info = await gerenciadorEmulador.obterInformacoesSave(i);
      if (info) infos[i] = info;
    }
    setSaveInfo(infos);
  }, []);

  const handleSalvar = useCallback(async (slot: number) => {
    try {
      triggerHaptic(HapticType.NOTIFICATION_SUCCESS);
      const startTime = Date.now();
      await salvarEstado(slot);
      const saveTime = Date.now() - startTime;
      
      await carregarSaves();
      analyticsTracker.trackEvent('save_state', { slot, saveTime, console: sistemaDetectado });
      
      // Feedback visual
      setMenuAberto(false);
    } catch (error: any) {
      triggerHaptic(HapticType.NOTIFICATION_ERROR);
      console.error('Erro ao salvar:', error);
    }
  }, [salvarEstado, carregarSaves, sistemaDetectado]);

  const handleCarregar = useCallback(async (slot: number) => {
    try {
      triggerHaptic(HapticType.IMPACT_MEDIUM);
      await carregarEstado(slot);
      setPausado(false);
      setMenuAberto(false);
      retomarJogo();
      
      analyticsTracker.trackEvent('load_state', { slot, console: sistemaDetectado });
    } catch (error: any) {
      triggerHaptic(HapticType.NOTIFICATION_ERROR);
      console.error('Erro ao carregar:', error);
    }
  }, [carregarEstado, retomarJogo, sistemaDetectado]);

  // ==================== SETTINGS ====================
  const toggleScanlines = useCallback((value: boolean) => {
    setScanlines(value);
    gerenciadorEmulador.configurarFiltro?.('scanlines', value);
    analyticsTracker.trackEvent('toggle_setting', { setting: 'scanlines', value });
  }, []);

  const toggleBilinearFilter = useCallback((value: boolean) => {
    setBilinearFilter(value);
    gerenciadorEmulador.configurarFiltro?.('bilinear', value);
    analyticsTracker.trackEvent('toggle_setting', { setting: 'bilinear', value });
  }, []);

  const toggleFastForward = useCallback(() => {
    const newState = !fastForward;
    setFastForward(newState);
    gerenciadorEmulador.setFastForward(newState);
    if (slowMotion && newState) setSlowMotion(false);
    triggerHaptic(HapticType.IMPACT_LIGHT);
    analyticsTracker.trackEvent('fast_forward', { enabled: newState });
  }, [fastForward, slowMotion]);

  const toggleSlowMotion = useCallback(() => {
    const newState = !slowMotion;
    setSlowMotion(newState);
    gerenciadorEmulador.setSlowMotion(newState);
    if (fastForward && newState) setFastForward(false);
    triggerHaptic(HapticType.IMPACT_LIGHT);
    analyticsTracker.trackEvent('slow_motion', { enabled: newState });
  }, [slowMotion, fastForward]);

  // ==================== FPS MONITOR ====================
  useEffect(() => {
    framerateInterval.current = setInterval(() => {
      const now = Date.now();
      const delta = now - lastFrameTime.current;
      const fps = Math.round(1000 / delta);
      setCurrentFPS(Math.min(fps, 120));
      lastFrameTime.current = now;
      frameCount.current++;
    }, 1000);
    
    return () => {
      if (framerateInterval.current) {
        clearInterval(framerateInterval.current);
      }
    };
  }, []);

  // ==================== BACK HANDLER ====================
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!pausado && !menuAberto) {
        setPausado(true);
        setMenuAberto(true);
        pausarJogo();
        return true;
      }
      if (menuAberto) {
        setMenuAberto(false);
        setPausado(false);
        retomarJogo();
        return true;
      }
      return false;
    });
    
    return () => backHandler.remove();
  }, [pausado, menuAberto, pausarJogo, retomarJogo]);

  // ==================== INICIALIZAÇÃO ====================
  useEffect(() => {
    let ativo = true;

    const iniciar = async () => {
      if (!romPath) {
        setErroInicializacao('ROM não encontrada');
        setInicializando(false);
        return;
      }

      try {
        performanceMonitor.startSession(romPath, coreId);
        await iniciarJogo(romPath, coreId);
        
        // Auto-Load: Slot 9 é reservado para auto-save
        try {
          await carregarEstado(9);
          console.log('[Emulador] Auto-save recuperado com sucesso');
        } catch (e) {
          // Se não tiver auto-save, ignora
        }
        
        if (ativo) {
          setErroInicializacao(null);
          setInicializando(false);
        }
        
        analyticsTracker.trackEvent('emulation_start', {
          game: titulo,
          core: coreId,
          console: sistemaDetectado,
          romSize: romPath.length,
        });
      } catch (error: any) {
        if (ativo) {
          setErroInicializacao(error?.message ?? 'Falha ao iniciar emulação');
          setInicializando(false);
          analyticsTracker.trackEvent('emulation_error', {
            error: error.message,
            core: coreId,
          });
        }
      }
    };

    iniciar();

    return () => {
      ativo = false;

      // Auto-Save: Salvar no slot 9 ao fechar o jogo
      const fecharComAutoSave = async () => {
        try {
          console.log('[Emulador] Executando auto-save antes de sair...');
          await salvarEstado(9);
        } catch (e) {
          console.warn('[Emulador] Falha no auto-save de saída');
        } finally {
          performanceMonitor.endSession();
          pararJogo();
        }
      };

      fecharComAutoSave();

      analyticsTracker.trackEvent('emulation_end', {
        game: titulo,
        duration: performanceMonitor.getSessionDuration(),
      });
    };
  }, [coreId, romPath, titulo, sistemaDetectado, resumeState]);

  // ==================== ANIMATED STYLES ====================
  const controlsAnimatedStyle = useAnimatedStyle(() => ({
    opacity: controlsOpacity.value,
  }));

  const menuAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          menuAnimation.value,
          [0, 1],
          [height, 0],
          Extrapolate.CLAMP
        ),
      },
    ],
  }));

  // ==================== RENDER D-PAD ====================
  const renderDPad = useCallback((style: any = {}) => (
    <Animated.View
      entering={FadeIn.duration(300)}
      style={[{ width: controls.padSize, height: controls.padSize }, style]}
    >
      <View className="relative">
        {/* D-Pad Base */}
        <View className="absolute inset-0 bg-zinc-800/80 rounded-2xl border-2 border-white/20 shadow-2xl items-center justify-center">
          <View className="w-12 h-12 bg-zinc-700/80 rounded-full border border-white/20" />
        </View>
        
        {/* Direções com feedback visual */}
        {['UP', 'DOWN', 'LEFT', 'RIGHT'].map((dir) => (
          <TouchableOpacity
            key={dir}
            onPressIn={pressIn(`DPAD_${dir}`)}
            onPressOut={pressOut(`DPAD_${dir}`)}
            className="absolute"
            style={{
              [dir === 'UP' ? 'top' : dir === 'DOWN' ? 'bottom' : 'top']: 0,
              [dir === 'LEFT' ? 'left' : dir === 'RIGHT' ? 'right' : 'left']: 0,
              width: '50%',
              height: dir === 'UP' || dir === 'DOWN' ? '33%' : '50%',
              ...(dir === 'LEFT' || dir === 'RIGHT' ? { top: '25%' } : {}),
            }}
          />
        ))}
      </View>
    </Animated.View>
  ), [controls.padSize, pressIn, pressOut]);

  // ==================== RENDER BOTÕES ====================
  const renderButtons = useCallback((style: any = {}) => {
    const buttons = [];
    
    // Face buttons baseados no console
    const faceButtons = [];
    if (controls.hasFourFaceButtons) {
      faceButtons.push(
        { key: 'Y', label: 'Y', color: btnColors.Y },
        { key: 'X', label: 'X', color: btnColors.X },
        { key: 'B', label: 'B', color: btnColors.B },
        { key: 'A', label: 'A', color: btnColors.A }
      );
    } else {
      faceButtons.push(
        { key: 'B', label: 'B', color: btnColors.B },
        { key: 'A', label: 'A', color: btnColors.A }
      );
    }
    
    // Layout dos botões (formato losango)
    const positions = [
      { key: 'Y', left: 0, top: controls.actionOffset },
      { key: 'X', top: 0, left: controls.actionOffset },
      { key: 'B', bottom: 0, left: controls.actionOffset },
      { key: 'A', right: 0, top: controls.actionOffset },
    ];
    
    return (
      <Animated.View
        entering={FadeIn.duration(300)}
        style={[{ width: controls.padSize, height: controls.padSize }, style]}
      >
        <View className="relative">
          {faceButtons.map((btn, idx) => {
            const pos = positions[idx];
            return (
              <TouchableOpacity
                key={btn.key}
                onPressIn={pressIn(btn.key)}
                onPressOut={pressOut(btn.key)}
                className="absolute rounded-full items-center justify-center shadow-2xl"
                style={{
                  ...pos,
                  width: controls.actionSize,
                  height: controls.actionSize,
                  backgroundColor: btn.color,
                  borderWidth: 2,
                  borderColor: 'rgba(255,255,255,0.3)',
                  transform: [{ scale: 1 }],
                }}
              >
                <Text className="text-white font-black text-xl">{btn.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>
    );
  }, [controls.padSize, controls.actionSize, controls.actionOffset, controls.hasFourFaceButtons, btnColors, pressIn, pressOut]);

  // ==================== RENDER SHOULDER BUTTONS ====================
  const renderShoulderButtons = useCallback(() => {
    if (!controls.hasShoulderButtons) return null;
    
    return (
      <View className="absolute top-4 left-0 right-0 flex-row justify-between px-6">
        <TouchableOpacity
          onPressIn={pressIn('L')}
          onPressOut={pressOut('L')}
          className="bg-zinc-800/80 px-6 py-3 rounded-2xl border border-white/20"
        >
          <Text className="text-white font-bold text-sm">L</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPressIn={pressIn('R')}
          onPressOut={pressOut('R')}
          className="bg-zinc-800/80 px-6 py-3 rounded-2xl border border-white/20"
        >
          <Text className="text-white font-bold text-sm">R</Text>
        </TouchableOpacity>
      </View>
    );
  }, [controls.hasShoulderButtons, pressIn, pressOut]);

  // ==================== RENDER MENU PAUSA ====================
  const renderPauseMenu = useCallback(() => (
    <Modal
      visible={menuAberto}
      transparent
      animationType="none"
      onRequestClose={() => {
        setMenuAberto(false);
        setPausado(false);
        retomarJogo();
      }}
    >
      <BlurView
        style={{ flex: 1 }}
        blurType="dark"
        blurAmount={20}
        reducedTransparencyFallbackColor="black"
      >
        <Animated.View
          style={[menuAnimatedStyle]}
          className="absolute bottom-0 left-0 right-0"
        >
          <View className="bg-zinc-900 rounded-t-[40px] p-8 border-t-2 shadow-2xl" style={{ borderTopColor: accentColor }}>
            {/* Header */}
            <View className="items-center mb-6">
              <Text className="text-white text-3xl font-black text-center">PAUSADO</Text>
              <View className="flex-row items-center gap-2 mt-2">
                <View className="w-2 h-2 rounded-full bg-green-500" />
                <Text className="text-zinc-400 text-xs">{currentFPS} FPS</Text>
              </View>
            </View>

            {/* Tabs */}
            <View className="flex-row mb-6 gap-2">
              {[
                { id: 'principal', label: 'PRINCIPAL', icon: '🎮' },
                { id: 'saves', label: 'SAVES', icon: '💾' },
                { id: 'video', label: 'VÍDEO', icon: '📺' },
                { id: 'cheats', label: 'TRAPACEAS', icon: '🛡️' },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.id}
                  onPress={() => setAbaAtiva(tab.id as any)}
                  className={`flex-1 py-3 rounded-2xl items-center flex-row justify-center gap-2 ${
                    abaAtiva === tab.id ? 'bg-primary/20' : 'bg-zinc-800'
                  }`}
                  style={abaAtiva === tab.id ? { backgroundColor: `${accentColor}20` } : {}}
                >
                  <Text className="text-base">{tab.icon}</Text>
                  <Text className={`text-xs font-bold ${abaAtiva === tab.id ? 'text-primary' : 'text-zinc-400'}`}
                        style={abaAtiva === tab.id ? { color: accentColor } : {}}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Conteúdo das Tabs */}
            <ScrollView className="max-h-[400px]" showsVerticalScrollIndicator={false}>
              {abaAtiva === 'principal' && (
                <View className="gap-4">
                  <TouchableOpacity
                    onPress={() => {
                      setMenuAberto(false);
                      setPausado(false);
                      retomarJogo();
                    }}
                    className="bg-primary p-5 rounded-2xl items-center"
                    style={{ backgroundColor: accentColor }}
                  >
                    <Text className="text-black font-black text-lg">CONTINUAR</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    onPress={toggleFastForward}
                    className="bg-zinc-800 p-5 rounded-2xl flex-row justify-between items-center"
                  >
                    <View>
                      <Text className="text-white font-bold">⏩ FAST FORWARD</Text>
                      <Text className="text-zinc-500 text-xs">Avanço rápido (2x)</Text>
                    </View>
                    <View className={`w-12 h-12 rounded-full items-center justify-center ${fastForward ? 'bg-primary/20' : 'bg-zinc-700'}`}
                          style={fastForward ? { backgroundColor: `${accentColor}30` } : {}}>
                      <Text className="text-white font-bold">{fastForward ? 'ON' : 'OFF'}</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={toggleSlowMotion}
                    className="bg-zinc-800 p-5 rounded-2xl flex-row justify-between items-center"
                  >
                    <View>
                      <Text className="text-white font-bold">🐢 SLOW MOTION</Text>
                      <Text className="text-zinc-500 text-xs">Câmera lenta (0.5x)</Text>
                    </View>
                    <View className={`w-12 h-12 rounded-full items-center justify-center ${slowMotion ? 'bg-primary/20' : 'bg-zinc-700'}`}
                          style={slowMotion ? { backgroundColor: `${accentColor}30` } : {}}>
                      <Text className="text-white font-bold">{slowMotion ? 'ON' : 'OFF'}</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      gerenciadorEmulador.reset();
                      triggerHaptic(HapticType.IMPACT_HEAVY);
                    }}
                    className="bg-red-500/20 p-5 rounded-2xl items-center border border-red-500/30"
                  >
                    <Text className="text-red-500 font-bold">🔄 RESETAR JOGO</Text>
                  </TouchableOpacity>
                </View>
              )}

              {abaAtiva === 'saves' && (
                <View className="gap-3">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((slot) => (
                    <View key={slot} className="flex-row gap-3">
                      <TouchableOpacity
                        onPress={() => handleSalvar(slot)}
                        className="flex-1 bg-emerald-500/20 p-4 rounded-2xl items-center border border-emerald-500/30"
                      >
                        <Text className="text-emerald-500 font-bold text-sm">SALVAR {slot + 1}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleCarregar(slot)}
                        className="flex-1 bg-primary/20 p-4 rounded-2xl items-center border"
                        style={{ borderColor: `${accentColor}30` }}
                      >
                        <Text className="text-primary font-bold text-sm" style={{ color: accentColor }}>
                          CARREGAR {slot + 1}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {abaAtiva === 'video' && (
                <View className="gap-5">
                  <View className="flex-row justify-between items-center p-5 bg-zinc-800 rounded-2xl">
                    <View>
                      <Text className="text-white font-bold">SCANLINES</Text>
                      <Text className="text-zinc-500 text-xs">Efeito CRT</Text>
                    </View>
                    <Switch value={scanlines} onValueChange={toggleScanlines} trackColor={{ false: '#333', true: accentColor }} />
                  </View>

                  <View className="flex-row justify-between items-center p-5 bg-zinc-800 rounded-2xl">
                    <View>
                      <Text className="text-white font-bold">FILTRO BILINEAR</Text>
                      <Text className="text-zinc-500 text-xs">Suavização</Text>
                    </View>
                    <Switch value={bilinearFilter} onValueChange={toggleBilinearFilter} trackColor={{ false: '#333', true: accentColor }} />
                  </View>

                  <View className="p-5 bg-zinc-800 rounded-2xl">
                    <Text className="text-white font-bold mb-2">ESCALA DA TELA</Text>
                    <Slider
                      value={renderScale}
                      onValueChange={setRenderScale}
                      minimumValue={0.8}
                      maximumValue={1.2}
                      step={0.01}
                      minimumTrackTintColor={accentColor}
                      maximumTrackTintColor="#333"
                      thumbTintColor={accentColor}
                    />
                  </View>
                </View>
              )}

              {abaAtiva === 'cheats' && (
                <View className="items-center py-8">
                  <Text className="text-zinc-500 text-center">
                    🛠️ Em breve...{'\n'}
                    Suporte a cheats via Action Replay
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* Botão Sair */}
            <TouchableOpacity
              onPress={() => {
                triggerHaptic(HapticType.IMPACT_MEDIUM);
                navigation.goBack();
              }}
              className="mt-6 p-4 items-center bg-red-500/10 rounded-2xl border border-red-500/20"
            >
              <Text className="text-red-500 font-bold uppercase text-sm">Sair da Emulação</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </BlurView>
    </Modal>
  ), [menuAberto, menuAnimatedStyle, accentColor, currentFPS, abaAtiva, retomarJogo, toggleFastForward, fastForward, toggleSlowMotion, slowMotion, scanlines, toggleScanlines, bilinearFilter, toggleBilinearFilter, renderScale, handleSalvar, handleCarregar, navigation]);

  // ==================== RENDER PRINCIPAL ====================
  return (
    <SafeAreaView className="flex-1 bg-black" edges={['top']}>
      <StatusBar hidden translucent />

      {/* Game Viewport */}
      <View className="flex-1 justify-center items-center bg-black">
        <View
          style={{
            width: isLandscape ? height * (4 / 3) : width,
            height: isLandscape ? height : width * (3 / 4),
            backgroundColor: '#000',
            overflow: 'hidden',
            transform: [{ scale: renderScale }],
          }}
        >
          {inicializando ? (
            <View className="flex-1 items-center justify-center gap-4 bg-black">
              <ActivityIndicator size="large" color={accentColor} />
              <Text className="text-zinc-500 font-black uppercase tracking-widest text-[10px]">
                Iniciando {sistemaDetectado}...
              </Text>
            </View>
          ) : erroInicializacao ? (
            <View className="flex-1 items-center justify-center px-10 gap-6 bg-black">
              <Text className="text-red-500 font-bold text-center text-lg">⚠️ {erroInicializacao}</Text>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                className="bg-zinc-800 px-8 py-3 rounded-2xl border border-zinc-700"
              >
                <Text className="text-white font-bold">VOLTAR</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <LibretroView ref={libretroViewRef} style={{ width: '100%', height: '100%' }} />
              
              {/* HUD de Performance */}
              {!pausado && !inicializando && (
                <Animated.View
                  entering={FadeIn.duration(300)}
                  className="absolute top-4 left-4 bg-black/50 px-3 py-1 rounded-full"
                >
                  <View className="flex-row items-center gap-2">
                    <View className={`w-2 h-2 rounded-full ${currentFPS >= 55 ? 'bg-green-500' : currentFPS >= 30 ? 'bg-yellow-500' : 'bg-red-500'}`} />
                    <Text className="text-white text-xs font-mono">{currentFPS} FPS</Text>
                  </View>
                </Animated.View>
              )}
              
              {/* Botão Menu */}
              {!pausado && !inicializando && (
                <TouchableOpacity
                  onPress={() => {
                    setPausado(true);
                    setMenuAberto(true);
                    pausarJogo();
                    triggerHaptic(HapticType.IMPACT_MEDIUM);
                  }}
                  className="absolute top-4 right-4 w-12 h-12 bg-black/50 rounded-full items-center justify-center border border-white/20"
                >
                  <Text className="text-white font-bold text-lg">☰</Text>
                </TouchableOpacity>
              )}
              
              {/* Touch Controls Overlay */}
              {!pausado && !inicializando && showTouchControls && (
                <Animated.View
                  style={[controlsAnimatedStyle, { flex: 1, position: 'absolute', inset: 0 }]}
                  {...panResponder.panHandlers}
                >
                  {isLandscape ? (
                    // Layout Landscape
                    <>
                      {renderShoulderButtons()}
                      <View className="absolute bottom-8 left-8">{renderDPad()}</View>
                      <View className="absolute bottom-8 right-8">{renderButtons()}</View>
                      
                      <View className="absolute bottom-8 self-center flex-row gap-4">
                        <TouchableOpacity
                          onPressIn={pressIn('SELECT')}
                          onPressOut={pressOut('SELECT')}
                          className="bg-black/60 px-5 py-2 rounded-full border border-white/20"
                        >
                          <Text className="text-white text-[10px] font-black">SELECT</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPressIn={pressIn('START')}
                          onPressOut={pressOut('START')}
                          className="bg-black/60 px-5 py-2 rounded-full border border-white/20"
                        >
                          <Text className="text-white text-[10px] font-black">START</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  ) : (
                    // Layout Portrait
                    <View className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent pt-8 pb-12 px-4">
                      <View className="flex-row justify-between items-center">
                        {renderDPad()}
                        <View className="items-center gap-4">
                          <View className="flex-row gap-3">
                            <TouchableOpacity
                              onPressIn={pressIn('SELECT')}
                              onPressOut={pressOut('SELECT')}
                              className="bg-black/60 px-4 py-2 rounded-xl"
                            >
                              <Text className="text-white text-[9px] font-black">SEL</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPressIn={pressIn('START')}
                              onPressOut={pressOut('START')}
                              className="bg-black/60 px-4 py-2 rounded-xl"
                            >
                              <Text className="text-white text-[9px] font-black">STA</Text>
                            </TouchableOpacity>
                          </View>
                          <TouchableOpacity
                            onPress={() => {
                              setPausado(true);
                              setMenuAberto(true);
                              pausarJogo();
                            }}
                            className="bg-black/60 px-6 py-2 rounded-full border border-white/20"
                          >
                            <Text className="text-white text-[10px] font-black">⚙️ MENU</Text>
                          </TouchableOpacity>
                        </View>
                        {renderButtons()}
                      </View>
                    </View>
                  )}
                </Animated.View>
              )}
            </>
          )}
        </View>
      </View>

      {/* Pause Menu */}
      {renderPauseMenu()}
    </SafeAreaView>
  );
}

// ==================== FUNÇÕES AUXILIARES ====================
function detectarConsolePorCore(coreName: string): string {
  const core = coreName.toLowerCase();
  if (core.includes('snes')) return 'SNES';
  if (core.includes('fceumm')) return 'NES';
  if (core.includes('mgba') || core.includes('gambatte')) return 'GBA';
  if (core.includes('pcsx')) return 'PS1';
  if (core.includes('mupen')) return 'N64';
  if (core.includes('genesis')) return 'MEGA_DRIVE';
  if (core.includes('fbneo')) return 'NEO_GEO';
  return 'DEFAULT';
}

// ==================== TIPOS ====================
interface ButtonColors {
  A?: string;
  B?: string;
  X?: string;
  Y?: string;
  L1?: string;
  R1?: string;
  Z?: string;
  L?: string;
  R?: string;
}

interface SaveInfo {
  timestamp: number;
  thumbnail?: string;
  gameTime?: number;
}