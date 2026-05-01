import { Modal, ScrollView, Switch, useWindowDimensions, Image, StatusBar, ActivityIndicator } from 'react-native';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigation, useRoute } from "@react-navigation/native";
import { useEmulacao } from "@/lib/contexto-emulacao";
import { gerenciadorEmulador, inferirNucleoPorExtensao } from "@/lib/libretro-emulador";
import { StyledView as View, StyledText as Text, StyledTouchableOpacity as TouchableOpacity, StyledSafeAreaView as SafeAreaView } from "@/components/styled";
import { Colors, Spacing, Typography } from '@/theme/designSystem';
import { triggerHaptic } from '@/utils/haptics';

import { LibretroView } from "@/components/libretro-view";

const PLAYER_ACCENT_BY_CORE: Record<string, string> = {
  'fceumm_libretro_android.so': '#ff4b4b', // NES Red
  'snes9x_libretro_android.so': '#b19cd9', // SNES Purple
  'genesis_plus_gx_libretro_android.so': '#3498db', // Genesis Blue
  'pcsx_rearmed_libretro_android.so': '#4da3ff', // PS1 Blue
  'mupen64plus_next_libretro_android.so': '#1abc9c', // N64 Teal
  'mgba_libretro_android.so': '#2ecc71', // GBA Green
};

const SYSTEM_COLORS: Record<string, any> = {
  SNES: { A: '#E74C3C', B: '#F1C40F', X: '#3498DB', Y: '#2ECC71' },
  NES: { A: '#FF4B4B', B: '#FF4B4B' },
  GBA: { A: '#2ECC71', B: '#F1C40F' },
  DEFAULT: { A: '#FFD700', B: '#FF4B4B', X: '#3498DB', Y: '#2ECC71' }
};

export default function Emulador() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { iniciarJogo, pararJogo, salvarEstado, pausarJogo, retomarJogo } = useEmulacao();

  const romPath = typeof route.params?.romPath === 'string' ? route.params.romPath : '';
  const coreId = typeof route.params?.coreId === 'string' ? route.params.coreId : inferirNucleoPorExtensao(romPath);
  const coreNomeNormalizado = coreId.endsWith('.so') ? coreId : `${coreId}.so`;
  const accentColor = PLAYER_ACCENT_BY_CORE[coreNomeNormalizado] ?? Colors.primary;
  const titulo = typeof route.params?.titulo === 'string' ? route.params.titulo : 'Jogo';

  const sistemaDetectado = useMemo(() => {
    const p = coreNomeNormalizado.toLowerCase();
    if (p.includes('snes')) return 'SNES';
    if (p.includes('fceumm')) return 'NES';
    if (p.includes('mgba')) return 'GBA';
    if (p.includes('pcsx')) return 'PS1';
    if (p.includes('mupen')) return 'N64';
    return 'DEFAULT';
  }, [coreNomeNormalizado]);

  const btnColors = SYSTEM_COLORS[sistemaDetectado] || SYSTEM_COLORS.DEFAULT;

  const [inicializando, setInicializando] = useState(true);
  const [erroInicializacao, setErroInicializacao] = useState<string | null>(null);
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [pausado, setPausado] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<'principal' | 'video' | 'saves'>('principal');
  const [saveInfo, setSaveInfo] = useState<Record<number, any>>({});
  const [scanlines, setScanlines] = useState(false);

  const carregarSaves = async () => {
    const infos: Record<number, any> = {};
    for (let i = 0; i < 3; i++) {
        const info = await gerenciadorEmulador.obterInformacoesSave(i);
        if (info) infos[i] = info;
    }
    setSaveInfo(infos);
  };

  useEffect(() => {
    if (pausado) carregarSaves();
  }, [pausado]);

  const toggleScanlines = (val: boolean) => {
    setScanlines(val);
    gerenciadorEmulador.configurarFiltro?.('scanlines', val);
  };

  const handleSalvar = async (slot: number) => {
    try {
      await salvarEstado(slot);
      await carregarSaves();
    } catch (e: any) {
      console.error(e);
    }
  };

  const handleCarregar = async (slot: number) => {
    try {
      await gerenciadorEmulador.carregarEstado(slot);
      setPausado(false);
      retomarJogo();
    } catch (e: any) {
      console.error(e);
    }
  };

  const controls = useMemo(() => {
    const minSide = isLandscape ? height : width;
    const padSize = Math.max(130, Math.min(190, Math.round(minSide * 0.45)));
    const actionSize = Math.round(padSize * 0.4);
    const actionOffset = Math.round((padSize - actionSize) / 2);

    return {
      padSize,
      actionSize,
      actionOffset,
      hudPadding: width < 390 ? Spacing.md : Spacing.lg,
    };
  }, [height, width, isLandscape]);

  useEffect(() => {
    let ativo = true;

    const iniciar = async () => {
      if (!romPath) {
        setErroInicializacao('Parâmetro romPath ausente.');
        setInicializando(false);
        return;
      }

      try {
        await iniciarJogo(romPath, coreId);
        if (ativo) {
          setErroInicializacao(null);
          setInicializando(false);
        }
      } catch (erro: any) {
        if (ativo) {
          setErroInicializacao(erro?.message ?? 'Falha ao iniciar emulação.');
          setInicializando(false);
        }
      }
    };

    iniciar();

    return () => {
      ativo = false;
      pararJogo();
    };
  }, [coreId, romPath]);

  const pressIn = (key: string) => () => {
      triggerHaptic('impactLight');
      gerenciadorEmulador.enviarInput(key, true);
  };
  const pressOut = (key: string) => () => gerenciadorEmulador.enviarInput(key, false);

  const renderDPadThumb = (style: any = {}) => (
    <View className="items-center justify-center bg-zinc-800/60 rounded-full border-2 border-white/20 shadow-2xl"
          style={[{ width: controls.padSize, height: controls.padSize }, style]}>
      {/* Visual de Analógico Moderno */}
      <View className="w-20 h-20 bg-zinc-700 rounded-full border border-white/30 items-center justify-center shadow-inner">
         <View className="w-8 h-8 bg-white/5 rounded-full border border-white/10" />
      </View>
      {/* Zonas de Toque Invisíveis (Mais precisas que o D-Pad antigo) */}
      <TouchableOpacity onPressIn={pressIn('DPAD_UP')} onPressOut={pressOut('DPAD_UP')} className="absolute top-0 w-full h-1/3" />
      <TouchableOpacity onPressIn={pressIn('DPAD_DOWN')} onPressOut={pressOut('DPAD_DOWN')} className="absolute bottom-0 w-full h-1/3" />
      <TouchableOpacity onPressIn={pressIn('DPAD_LEFT')} onPressOut={pressOut('DPAD_LEFT')} className="absolute left-0 h-full w-1/3" />
      <TouchableOpacity onPressIn={pressIn('DPAD_RIGHT')} onPressOut={pressOut('DPAD_RIGHT')} className="absolute right-0 h-full w-1/3" />
    </View>
  );

  const renderButtons = (style: any = {}) => (
    <View className="relative" style={[{ width: controls.padSize, height: controls.padSize }, style]}>
      <TouchableOpacity onPressIn={pressIn('Y')} onPressOut={pressOut('Y')} className="absolute rounded-full items-center justify-center shadow-lg"
        style={{ left: 0, top: controls.actionOffset, width: controls.actionSize, height: controls.actionSize, backgroundColor: btnColors.Y || '#2ecc71', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' }}>
        <Text className="text-white font-black text-xl">Y</Text>
      </TouchableOpacity>
      <TouchableOpacity onPressIn={pressIn('X')} onPressOut={pressOut('X')} className="absolute rounded-full items-center justify-center shadow-lg"
        style={{ top: 0, left: controls.actionOffset, width: controls.actionSize, height: controls.actionSize, backgroundColor: btnColors.X || '#3498db', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' }}>
        <Text className="text-white font-black text-xl">X</Text>
      </TouchableOpacity>
      <TouchableOpacity onPressIn={pressIn('B')} onPressOut={pressOut('B')} className="absolute rounded-full items-center justify-center shadow-lg"
        style={{ bottom: 0, left: controls.actionOffset, width: controls.actionSize, height: controls.actionSize, backgroundColor: btnColors.B || '#f1c40f', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' }}>
        <Text className="text-white font-black text-xl">B</Text>
      </TouchableOpacity>
      <TouchableOpacity onPressIn={pressIn('A')} onPressOut={pressOut('A')} className="absolute rounded-full items-center justify-center shadow-lg"
        style={{ right: 0, top: controls.actionOffset, width: controls.actionSize, height: controls.actionSize, backgroundColor: btnColors.A || '#e74c3c', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' }}>
        <Text className="text-white font-black text-xl">A</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-black">
      <StatusBar hidden />

      {!isLandscape && (
        <View className="flex-row items-center justify-between px-6 py-4 bg-zinc-900 border-b border-zinc-800">
           <View className="flex-1">
              <Text className="text-white font-bold" numberOfLines={1}>{titulo}</Text>
              <Text className="text-primary text-[10px] font-black uppercase tracking-widest">{sistemaDetectado}</Text>
           </View>
           <TouchableOpacity onPress={() => navigation.goBack()} className="bg-red-500/20 px-4 py-2 rounded-xl border border-red-500/30">
              <Text className="text-red-500 font-bold text-xs">FECHAR</Text>
           </TouchableOpacity>
        </View>
      )}

      {/* Viewport do Jogo (Garante 4:3 ou Proporção Correta) */}
      <View className="flex-1 justify-center items-center bg-zinc-950">
        <View
            style={{
                width: isLandscape ? height * (4/3) : width,
                height: isLandscape ? height : width * (3/4),
                backgroundColor: '#000',
                overflow: 'hidden',
                elevation: 10
            }}
        >
          {inicializando ? (
            <View className="flex-1 items-center justify-center gap-4 bg-zinc-900">
              <ActivityIndicator size="large" color="#FFD700" />
              <Text className="text-zinc-500 font-black uppercase tracking-widest text-[10px]">Iniciando Motor Libretro...</Text>
            </View>
          ) : erroInicializacao ? (
            <View className="flex-1 items-center justify-center px-10 gap-6 bg-zinc-900">
              <Text className="text-red-500 font-bold text-center">{erroInicializacao}</Text>
              <TouchableOpacity onPress={() => navigation.goBack()} className="bg-zinc-800 px-8 py-3 rounded-2xl border border-zinc-700">
                <Text className="text-white font-bold">VOLTAR</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <LibretroView style={{ width: '100%', height: '100%' }} />
          )}

          {/* Overlay Dinâmico Landscape */}
          {isLandscape && !pausado && !inicializando && (
             <View className="absolute inset-0 z-50 pointer-events-none">
                <View className="absolute left-8 bottom-8 pointer-events-auto">{renderDPadThumb()}</View>
                <View className="absolute right-8 bottom-8 pointer-events-auto">{renderButtons()}</View>

                <View className="absolute bottom-8 self-center flex-row gap-6 pointer-events-auto">
                    <TouchableOpacity onPressIn={pressIn('SELECT')} onPressOut={pressOut('SELECT')} className="bg-black/60 px-4 py-1 rounded-full border border-white/10"><Text className="text-white text-[8px] font-black">SELECT</Text></TouchableOpacity>
                    <TouchableOpacity onPressIn={pressIn('START')} onPressOut={pressOut('START')} className="bg-black/60 px-4 py-1 rounded-full border border-white/10"><Text className="text-white text-[8px] font-black">START</Text></TouchableOpacity>
                </View>

                <TouchableOpacity
                    onPress={() => { pausarJogo(); setPausado(true); }}
                    className="absolute top-8 right-8 w-12 h-12 bg-black/40 rounded-full items-center justify-center border border-white/20 pointer-events-auto"
                >
                    <Text className="text-white font-bold">||</Text>
                </TouchableOpacity>
             </View>
          )}
        </View>
      </View>

      {/* Área de Controles Portrait */}
      {!isLandscape && (
        <View className="bg-zinc-950 pt-10 pb-16 px-6 border-t border-zinc-900">
          <View className="flex-row justify-between items-center">
            {renderDPadThumb()}

            <View className="items-center gap-10">
               <View className="flex-row gap-5">
                  <TouchableOpacity onPressIn={pressIn('SELECT')} onPressOut={pressOut('SELECT')} className="bg-zinc-900 px-5 py-2 rounded-xl border border-zinc-800 shadow-sm">
                    <Text className="text-zinc-500 text-[10px] font-black tracking-widest">SELECT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPressIn={pressIn('START')} onPressOut={pressOut('START')} className="bg-zinc-900 px-5 py-2 rounded-xl border border-zinc-800 shadow-sm">
                    <Text className="text-zinc-500 text-[10px] font-black tracking-widest">START</Text>
                  </TouchableOpacity>
               </View>

               <TouchableOpacity
                 onPress={() => { pausarJogo(); setPausado(true); }}
                 className="px-12 py-5 rounded-3xl border-2 border-primary shadow-2xl bg-zinc-900"
                 style={{ borderColor: accentColor }}
               >
                  <Text style={{ color: accentColor, fontSize: 12, fontWeight: '900', letterSpacing: 4 }}>OPÇÕES</Text>
               </TouchableOpacity>
            </View>

            {renderButtons()}
          </View>
        </View>
      )}

      {/* Menu de Pausa Moderno */}
      <Modal visible={pausado} transparent animationType="slide">
        <View className="flex-1 bg-black/90 justify-end">
           <View className="bg-zinc-900 rounded-t-[40px] p-8 border-t-2 border-primary shadow-2xl" style={{ borderTopColor: accentColor }}>
              <Text className="text-white text-3xl font-black mb-8 text-center tracking-tighter">PAUSADO</Text>

              <View className="gap-5">
                 <TouchableOpacity onPress={() => handleSalvar(0)} className="bg-zinc-800 p-6 rounded-2xl flex-row justify-between items-center">
                    <Text className="text-white font-bold">SALVAR ESTADO</Text>
                    <Text className="text-primary font-black" style={{ color: accentColor }}>SLOT 1</Text>
                 </TouchableOpacity>

                 <TouchableOpacity onPress={() => handleCarregar(0)} className="bg-zinc-800 p-6 rounded-2xl flex-row justify-between items-center">
                    <Text className="text-white font-bold">CARREGAR ESTADO</Text>
                    <Text className="text-primary font-black" style={{ color: accentColor }}>SLOT 1</Text>
                 </TouchableOpacity>

                 <View className="flex-row justify-between items-center p-6 bg-zinc-800 rounded-2xl">
                    <View>
                        <Text className="text-white font-bold">FILTRO SCANLINES</Text>
                        <Text className="text-zinc-500 text-[10px]">Simulação de TV antiga</Text>
                    </View>
                    <Switch value={scanlines} onValueChange={toggleScanlines} trackColor={{ false: '#333', true: accentColor }} />
                 </View>
              </View>

              <TouchableOpacity
                onPress={() => { setPausado(false); retomarJogo(); }}
                className="p-6 rounded-2xl mt-10 items-center shadow-xl"
                style={{ backgroundColor: accentColor }}
              >
                 <Text className="text-black font-black text-lg">CONTINUAR</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.goBack()}
                className="mt-4 p-4 items-center"
              >
                 <Text className="text-red-500 font-bold uppercase text-xs">Sair da Emulação</Text>
              </TouchableOpacity>
           </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}
