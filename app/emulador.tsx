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
import {
  StyledView as View,
  StyledText as Text,
  StyledTouchableOpacity as TouchableOpacity,
} from "@/components/styled";
import { Colors } from '@/theme/designSystem';
import { triggerHaptic, HapticType } from '@/utils/haptics';
import { LibretroView } from "@/components/libretro-view";
import { cloudSaveService } from '@/services/cloudSaveService';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { cheatService, CheatCode } from '@/services/cheatService';




const SYSTEM_COLORS: Record<string, any> = {
  SNES: { A: '#E74C3C', B: '#F1C40F', X: '#3498DB', Y: '#2ECC71' },
  NES: { A: '#FF4B4B', B: '#FF4B4B' },
  DEFAULT: { A: '#107C10', B: '#2B2B2B', X: '#2B2B2B', Y: '#2B2B2B' },
};

export default function Emulador() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { iniciarJogo, pararJogo, salvarEstado, pausarJogo, retomarJogo, carregarEstado } = useEmulacao();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [inicializando, setInicializando] = useState(true);
  const [erroInicializacao, setErroInicializacao] = useState<string | null>(null);
  const [pausado, setPausado] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const [currentFPS, setCurrentFPS] = useState(0);
  const [renderScale, setRenderScale] = useState(1.0);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [abaMenu, setAbaMenu] = useState<'principal' | 'trapacas'>('principal');
  const [cheats, setCheats] = useState<CheatCode[]>([]);

  const romPath = route.params?.romPath ?? '';

  const coreId = route.params?.coreId ?? inferirNucleoPorExtensao(romPath);
  const titulo = route.params?.titulo ?? 'Jogo';
  const accentColor = Colors.primary;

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
      const gameId = route.params?.idJogo || route.params?.titulo || 'unknown';

      // Para Fase 2: Tentar baixar da nuvem primeiro se quiser restaurar
      // await cloudSaveService.downloadSave(gameId, localPath, slot);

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
    <View className="w-40 h-40 relative">
      <View className="absolute inset-0 bg-zinc-900/60 rounded-xl border border-white/10 items-center justify-center">
         <View className="w-10 h-10 bg-zinc-800 rounded-full border border-white/5" />
      </View>
      {['UP', 'DOWN', 'LEFT', 'RIGHT'].map((dir) => (
        <TouchableOpacity
          key={dir}
          onPressIn={pressIn(`DPAD_${dir}`)}
          onPressOut={pressOut(`DPAD_${dir}`)}
          className="absolute"
          style={{
            [dir === 'UP' ? 'top' : dir === 'DOWN' ? 'bottom' : 'top']: 0,
            [dir === 'LEFT' ? 'left' : dir === 'RIGHT' ? 'right' : 'left']: 0,
            width: '50%', height: '50%',
          }}
        />
      ))}
    </View>
  );

  const renderFaceButtons = () => (
    <View className="w-44 h-44 relative">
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
              className="absolute w-16 h-16 rounded-full items-center justify-center bg-zinc-900/80 border-2 border-white/10 active:border-primary active:scale-110"
              style={pos}
           >
              <Text className="text-white font-black text-xl italic">{btn}</Text>
           </TouchableOpacity>
         );
       })}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-black" edges={[]}>
      <StatusBar hidden />

      <View className="flex-1 justify-center items-center">
         {inicializando ? (
           <View className="items-center">
              <ActivityIndicator color={Colors.primary} size="large" />
              <Text className="text-primary font-black text-xs uppercase mt-4 tracking-widest italic">Iniciando Motor Elite...</Text>
           </View>
         ) : erroInicializacao ? (
           <View className="px-10 items-center">
              <Text className="text-red-500 font-black text-center mb-8 uppercase italic">{erroInicializacao}</Text>
              <TouchableOpacity onPress={() => navigation.goBack()} className="bg-zinc-900 px-10 py-4 rounded-md border border-zinc-800">
                 <Text className="text-white font-black uppercase text-xs">Voltar</Text>
              </TouchableOpacity>
           </View>
         ) : (
           <>
             <ErrorBoundary>
                <LibretroView style={{ width: '100%', height: '100%' }} romPath={romPath} coreId={coreId} />
             </ErrorBoundary>



             {/* Xbox Immersive HUD */}
             <View className="absolute top-0 left-0 right-0 p-8 flex-row justify-between items-start pointer-events-none">
                <View className="bg-black/40 px-4 py-2 rounded border border-white/5">
                   <Text className="text-primary font-black text-[10px] uppercase italic tracking-tighter">{titulo}</Text>
                </View>
                <TouchableOpacity
                   onPress={() => { triggerHaptic('medium'); setAbaMenu('principal'); setMenuAberto(true); pausarJogo(); }}
                   className="bg-black/40 w-12 h-12 rounded-full items-center justify-center border border-white/10 pointer-events-auto active:bg-primary"
                >

                   <Text className="text-white text-xl">☰</Text>
                </TouchableOpacity>
             </View>

             {/* Touch Interface */}
             <View className="absolute inset-0 pointer-events-none">
                <View className="absolute bottom-12 left-12 pointer-events-auto">
                   {renderDPad()}
                </View>
                <View className="absolute bottom-12 right-12 pointer-events-auto">
                   {renderFaceButtons()}
                </View>

                <View className="absolute bottom-12 self-center flex-row gap-6 pointer-events-auto">
                   <TouchableOpacity onPressIn={pressIn('SELECT')} onPressOut={pressOut('SELECT')} className="bg-zinc-900/60 px-6 py-2 rounded border border-white/10">
                      <Text className="text-zinc-500 font-black text-[9px] uppercase">Select</Text>
                   </TouchableOpacity>
                   <TouchableOpacity onPressIn={pressIn('START')} onPressOut={pressOut('START')} className="bg-zinc-900/60 px-6 py-2 rounded border border-white/10">
                      <Text className="text-zinc-500 font-black text-[9px] uppercase">Start</Text>
                   </TouchableOpacity>
                </View>
             </View>
           </>
         )}
      </View>

      {/* Xbox Style Pause Menu */}
      <Modal visible={menuAberto} transparent animationType="fade">
         <View className="flex-1 bg-black/90 justify-center items-center px-8">
            <View className="w-full max-w-md bg-zinc-900 border-2 border-primary p-10 rounded-lg">
               <Text className="text-white font-black text-4xl italic tracking-tighter uppercase mb-2">
                 {abaMenu === 'principal' ? 'Pausado' : 'Trapaças'}
               </Text>
               <Text className="text-primary font-black text-[10px] uppercase tracking-widest mb-10">{titulo}</Text>

               {abaMenu === 'principal' ? (
                 <View className="gap-4">
                    <TouchableOpacity
                      onPress={() => { setMenuAberto(false); retomarJogo(); }}
                      className="bg-primary py-5 rounded items-center active:bg-primaryDark"
                    >
                       <Text className="text-white font-black uppercase italic tracking-widest">Continuar</Text>
                    </TouchableOpacity>

                    <View className="flex-row gap-4">
                       <TouchableOpacity
                          onPress={() => handleSalvarEstado(0)}
                          disabled={syncingCloud}
                          className="flex-1 bg-zinc-800 py-4 rounded items-center border border-zinc-700 active:bg-zinc-700"
                       >
                          {syncingCloud ? (
                            <ActivityIndicator size="small" color={Colors.primary} />
                          ) : (
                            <Text className="text-white font-black text-[10px] uppercase">Salvar (Nuvem)</Text>
                          )}
                       </TouchableOpacity>
                       <TouchableOpacity
                          onPress={() => handleCarregarEstado(0)}
                          disabled={syncingCloud}
                          className="flex-1 bg-zinc-800 py-4 rounded items-center border border-zinc-700 active:bg-zinc-700"
                       >
                          <Text className="text-white font-black text-[10px] uppercase">Carregar</Text>
                       </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      onPress={() => setAbaMenu('trapacas')}
                      className="bg-zinc-800 py-4 rounded items-center border border-zinc-700"
                    >
                       <Text className="text-white font-black text-[10px] uppercase">Trapaças (Cheat Engine)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => navigation.goBack()}
                      className="mt-6 py-4 rounded items-center border border-red-900 active:bg-red-900/20"
                    >
                       <Text className="text-red-500 font-black text-[10px] uppercase tracking-widest">Sair do Jogo</Text>
                    </TouchableOpacity>
                 </View>
               ) : (
                 <View className="gap-4">
                    <ScrollView className="max-h-60 mb-6">
                       {cheats.length > 0 ? cheats.map(cheat => (
                         <View key={cheat.id} className="flex-row justify-between items-center bg-zinc-800/50 p-4 rounded mb-2 border border-white/5">
                            <View>
                               <Text className="text-white font-black text-[11px] uppercase">{cheat.name}</Text>
                               <Text className="text-zinc-500 text-[8px] font-mono">{cheat.code}</Text>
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
                         <Text className="text-zinc-600 italic text-center py-10 uppercase text-[10px]">Nenhuma trapaça disponível para este título.</Text>
                       )}
                    </ScrollView>
                    <TouchableOpacity
                      onPress={() => setAbaMenu('principal')}
                      className="bg-zinc-800 py-4 rounded items-center"
                    >
                       <Text className="text-white font-black text-[10px] uppercase">Voltar ao Menu</Text>
                    </TouchableOpacity>
                 </View>
               )}

            </View>
         </View>
      </Modal>
    </SafeAreaView>
  );
}
