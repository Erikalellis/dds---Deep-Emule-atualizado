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
  Alert,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from 'react-native';

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeIn,
} from 'react-native-reanimated';
import { BlurView } from '@react-native-community/blur';
import Slider from '@react-native-community/slider';
import { useEmulacao } from "@/lib/contexto-emulacao";
import { gerenciadorEmulador, inferirNucleoPorExtensao } from "@/lib/libretro-emulador";
import { Colors } from '@/theme/designSystem';
import { triggerHaptic, HapticType } from '@/utils/haptics';
import { LibretroView } from "@/components/libretro-view";
import { cloudSaveService } from '@/services/cloudSaveService';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { cheatService, CheatCode } from '@/services/cheatService';

export default function Emulador() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { iniciarJogo, pararJogo, salvarEstado, pausarJogo, retomarJogo, carregarEstado } = useEmulacao();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [inicializando, setInicializando] = useState(true);
  const [erroInicializacao, setErroInicializacao] = useState<string | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [abaMenu, setAbaMenu] = useState<'principal' | 'trapacas'>('principal');
  const [cheats, setCheats] = useState<CheatCode[]>([]);

  const romPath = route.params?.romPath ?? '';
  const coreId = route.params?.coreId ?? inferirNucleoPorExtensao(romPath);
  const titulo = route.params?.titulo ?? 'Jogo';

  const handleSalvarEstado = async (slot: number) => {
    try {
      setSyncingCloud(true);
      const localPath = await (salvarEstado(slot) as any);
      const gameId = route.params?.idJogo || route.params?.titulo || 'unknown';
      if (localPath) {
        await cloudSaveService.uploadSave(gameId, localPath, slot);
        Alert.alert('Sucesso', 'Estado salvo localmente e na nuvem.');
      }
    } catch (e) {
      Alert.alert('Erro', 'Falha ao salvar estado.');
    } finally {
      setSyncingCloud(false);
    }
  };

  const handleCarregarEstado = async (slot: number) => {
    try {
      setSyncingCloud(true);
      await carregarEstado(slot);
      setMenuAberto(false);
      retomarJogo();
    } catch (e) {
      Alert.alert('Erro', 'Falha ao carregar estado.');
    } finally {
      setSyncingCloud(false);
    }
  };

  const pressIn = (key: string) => () => {
    triggerHaptic('light');
    if (Platform.OS === 'android') Vibration.vibrate(15);
    gerenciadorEmulador.enviarInput(key, true);
  };

  const pressOut = (key: string) => () => {
    gerenciadorEmulador.enviarInput(key, false);
  };

  useEffect(() => {
    let ativo = true;
    const iniciar = async () => {
      try {
        await iniciarJogo(romPath, coreId);
        if (ativo) setInicializando(false);
      } catch (error: any) {
        if (ativo) {
          setErroInicializacao(error?.message ?? 'Erro na emulação');
          setInicializando(false);
        }
      }
    };
    iniciar();
    return () => {
      ativo = false;
      pararJogo();
    };
  }, [romPath, coreId]);

  const renderDPad = () => (
    <View style={styles.dpadContainer}>
      <View style={styles.dpadBg}>
         <View style={styles.dpadCenter} />
      </View>
      {['UP', 'DOWN', 'LEFT', 'RIGHT'].map((dir) => (
        <TouchableOpacity
          key={dir}
          onPressIn={pressIn(`DPAD_${dir}`)}
          onPressOut={pressOut(`DPAD_${dir}`)}
          style={[
            styles.dpadButton,
            dir === 'UP' && { top: 0, left: '25%', width: '50%', height: '40%' },
            dir === 'DOWN' && { bottom: 0, left: '25%', width: '50%', height: '40%' },
            dir === 'LEFT' && { left: 0, top: '25%', width: '40%', height: '50%' },
            dir === 'RIGHT' && { right: 0, top: '25%', width: '40%', height: '50%' },
          ]}
        />
      ))}
    </View>
  );

  const renderFaceButtons = () => (
    <View style={styles.faceButtonsContainer}>
       {['Y', 'X', 'B', 'A'].map((btn, i) => {
         const pos = [
           { left: 0, top: 55 },
           { top: 0, left: 55 },
           { bottom: 0, left: 55 },
           { right: 0, top: 55 }
         ][i];
         return (
           <TouchableOpacity
              key={btn}
              onPressIn={pressIn(btn)}
              onPressOut={pressOut(btn)}
              style={[styles.faceButton, pos]}
           >
              <Text style={styles.faceButtonText}>{btn}</Text>
           </TouchableOpacity>
         );
       })}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={[]}>
      <StatusBar hidden />

      <View style={styles.mainContainer}>
         {inicializando ? (
           <View style={styles.loadingContainer}>
              <ActivityIndicator color={Colors.primary} size="large" />
              <Text style={styles.loadingText}>Iniciando Motor Elite...</Text>
           </View>
         ) : erroInicializacao ? (
           <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{erroInicializacao}</Text>
              <TouchableOpacity onPress={() => navigation.goBack()} style={styles.errorButton}>
                 <Text style={styles.errorButtonText}>Voltar</Text>
              </TouchableOpacity>
           </View>
         ) : (
           <>
             <ErrorBoundary>
                <LibretroView style={StyleSheet.absoluteFill} romPath={romPath} coreId={coreId} />
             </ErrorBoundary>

             {/* Xbox Immersive HUD */}
             <View style={styles.hudContainer}>
                <View style={styles.hudTitleBadge}>
                   <Text style={styles.hudTitleText}>{titulo}</Text>
                </View>
                <TouchableOpacity
                   onPress={() => { triggerHaptic('medium'); setAbaMenu('principal'); setMenuAberto(true); pausarJogo(); }}
                   style={styles.menuButton}
                >
                   <Text style={styles.menuButtonText}>☰</Text>
                </TouchableOpacity>
             </View>

             {/* Touch Interface */}
             <View style={styles.controlsLayer} pointerEvents="box-none">
                <View style={styles.dpadPos}>
                   {renderDPad()}
                </View>
                <View style={styles.faceButtonsPos}>
                   {renderFaceButtons()}
                </View>

                <View style={styles.systemButtonsPos}>
                   <TouchableOpacity onPressIn={pressIn('SELECT')} onPressOut={pressOut('SELECT')} style={styles.systemButton}>
                      <Text style={styles.systemButtonText}>Select</Text>
                   </TouchableOpacity>
                   <TouchableOpacity onPressIn={pressIn('START')} onPressOut={pressOut('START')} style={styles.systemButton}>
                      <Text style={styles.systemButtonText}>Start</Text>
                   </TouchableOpacity>
                </View>
             </View>
           </>
         )}
      </View>

      {/* Xbox Style Pause Menu */}
      <Modal visible={menuAberto} transparent animationType="fade">
         <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
               <Text style={styles.modalTitle}>
                 {abaMenu === 'principal' ? 'Pausado' : 'Trapaças'}
               </Text>
               <Text style={styles.modalSubtitle}>{titulo}</Text>

               {abaMenu === 'principal' ? (
                 <View style={styles.menuItems}>
                    <TouchableOpacity
                      onPress={() => { setMenuAberto(false); retomarJogo(); }}
                      style={styles.primaryButton}
                    >
                       <Text style={styles.primaryButtonText}>Continuar</Text>
                    </TouchableOpacity>

                    <View style={styles.rowButtons}>
                       <TouchableOpacity
                          onPress={() => handleSalvarEstado(0)}
                          disabled={syncingCloud}
                          style={styles.secondaryButton}
                       >
                          {syncingCloud ? (
                            <ActivityIndicator size="small" color={Colors.primary} />
                          ) : (
                            <Text style={styles.secondaryButtonText}>Salvar (Nuvem)</Text>
                          )}
                       </TouchableOpacity>
                       <TouchableOpacity
                          onPress={() => handleCarregarEstado(0)}
                          disabled={syncingCloud}
                          style={styles.secondaryButton}
                       >
                          <Text style={styles.secondaryButtonText}>Carregar</Text>
                       </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      onPress={() => setAbaMenu('trapacas')}
                      style={styles.secondaryButtonFull}
                    >
                       <Text style={styles.secondaryButtonText}>Trapaças (Cheat Engine)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => navigation.goBack()}
                      style={styles.exitButton}
                    >
                       <Text style={styles.exitButtonText}>Sair do Jogo</Text>
                    </TouchableOpacity>
                 </View>
               ) : (
                 <View style={styles.menuItems}>
                    <ScrollView style={styles.cheatsList}>
                       {cheats.length > 0 ? cheats.map(cheat => (
                         <View key={cheat.id} style={styles.cheatItem}>
                            <View>
                               <Text style={styles.cheatName}>{cheat.name}</Text>
                               <Text style={styles.cheatCode}>{cheat.code}</Text>
                            </View>
                            <Switch
                              value={cheat.enabled}
                              onValueChange={(val) => {
                                setCheats(prev => prev.map(c => c.id === cheat.id ? { ...c, enabled: val } : c));
                                if (val) cheatService.applyCheat(cheat.code);
                              }}
                              trackColor={{ false: "#333", true: Colors.primary }}
                            />
                         </View>
                       )) : (
                         <Text style={styles.noCheatsText}>Nenhuma trapaça disponível.</Text>
                       )}
                    </ScrollView>
                    <TouchableOpacity
                      onPress={() => setAbaMenu('principal')}
                      style={styles.secondaryButtonFull}
                    >
                       <Text style={styles.secondaryButtonText}>Voltar ao Menu</Text>
                    </TouchableOpacity>
                 </View>
               )}
            </View>
         </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000',
  },
  mainContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    color: Colors.primary,
    fontWeight: '900',
    fontSize: 10,
    textTransform: 'uppercase',
    marginTop: 16,
    letterSpacing: 2,
    fontStyle: 'italic',
  },
  errorContainer: {
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  errorText: {
    color: '#ef4444',
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 32,
    textTransform: 'uppercase',
    fontStyle: 'italic',
  },
  errorButton: {
    backgroundColor: '#18181b',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  errorButtonText: {
    color: '#FFF',
    fontWeight: '900',
    textTransform: 'uppercase',
    fontSize: 12,
  },
  hudContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    padding: 32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  hudTitleBadge: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  hudTitleText: {
    color: Colors.primary,
    fontWeight: '900',
    fontSize: 10,
    textTransform: 'uppercase',
    fontStyle: 'italic',
    letterSpacing: 1,
  },
  menuButton: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  menuButtonText: {
    color: '#FFF',
    fontSize: 24,
  },
  controlsLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  dpadPos: {
    position: 'absolute',
    bottom: 48,
    left: 48,
  },
  faceButtonsPos: {
    position: 'absolute',
    bottom: 48,
    right: 48,
  },
  dpadContainer: {
    width: 160,
    height: 160,
    position: 'relative',
  },
  dpadBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(24, 24, 27, 0.6)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dpadCenter: {
    width: 40,
    height: 40,
    backgroundColor: '#27272a',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  dpadButton: {
    position: 'absolute',
  },
  faceButtonsContainer: {
    width: 176,
    height: 176,
    position: 'relative',
  },
  faceButton: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(24, 24, 27, 0.8)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  faceButtonText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 20,
    fontStyle: 'italic',
  },
  systemButtonsPos: {
    position: 'absolute',
    bottom: 48,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 24,
  },
  systemButton: {
    backgroundColor: 'rgba(24, 24, 27, 0.6)',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  systemButtonText: {
    color: '#71717a',
    fontWeight: '900',
    fontSize: 9,
    textTransform: 'uppercase',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#18181b',
    borderWidth: 2,
    borderColor: Colors.primary,
    padding: 40,
    borderRadius: 8,
  },
  modalTitle: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 32,
    fontStyle: 'italic',
    textTransform: 'uppercase',
    letterSpacing: -1,
    marginBottom: 4,
  },
  modalSubtitle: {
    color: Colors.primary,
    fontWeight: '900',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 40,
  },
  menuItems: {
    gap: 16,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 20,
    borderRadius: 4,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFF',
    fontWeight: '900',
    textTransform: 'uppercase',
    fontStyle: 'italic',
    letterSpacing: 2,
  },
  rowButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#27272a',
    paddingVertical: 16,
    borderRadius: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  secondaryButtonFull: {
    backgroundColor: '#27272a',
    paddingVertical: 16,
    borderRadius: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  secondaryButtonText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  exitButton: {
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#7f1d1d',
  },
  exitButtonText: {
    color: '#ef4444',
    fontWeight: '900',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  cheatsList: {
    maxHeight: 240,
    marginBottom: 24,
  },
  cheatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(39, 39, 42, 0.5)',
    padding: 16,
    borderRadius: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  cheatName: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  cheatCode: {
    color: '#71717a',
    fontSize: 8,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  noCheatsText: {
    color: '#52525b',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 40,
    textTransform: 'uppercase',
    fontSize: 10,
  }
});
