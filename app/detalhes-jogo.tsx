import { appStateService } from '@/services/appStateService';
import { ScannedGame } from '@/services/romScanner';
import { ScreenContainer } from "@/components/screen-container";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMemo, useState, useCallback } from 'react';
import { gerenciadorEmulador, inferirNucleoPorExtensao } from '@/lib/libretro-emulador';
import { useRoms } from '@/hooks/useRoms';
import { triggerHaptic } from '@/utils/haptics';
import { Colors } from '@/theme/designSystem';

import { StyledView as View, StyledText as Text, StyledTouchableOpacity as TouchableOpacity, StyledImage as Image, StyledScrollView as ScrollView } from "@/components/styled";
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  FadeInUp,
  withSpring,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolate,
  useDerivedValue
} from 'react-native-reanimated';


let SharedElementView: React.ComponentType<any> | null = null;
try {
  SharedElementView = require('react-native-shared-element').SharedElement;
} catch {
  SharedElementView = null;
}

export default function DetalhesJogo() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { ensureRomReady } = useRoms('');

  const idJogo = typeof route.params?.idJogo === 'string' ? route.params.idJogo : '1';
  const gameFromRoute = route.params?.game as ScannedGame | undefined;
  const sharedElementId = typeof route.params?.sharedElementId === 'string'
    ? route.params.sharedElementId
    : `rom.${idJogo}.image`;

  const jogo = useMemo(() => {
    if (gameFromRoute) {
      return {
        id: gameFromRoute.id,
        titulo: gameFromRoute.nome,
        sistema: gameFromRoute.plataforma,
        desenvolvedora: gameFromRoute.publisher || 'N/A',
        ano: gameFromRoute.year || 'N/A',
        descricao: gameFromRoute.descricao || 'Nenhuma informação adicional disponível para este título clássico.',
        capa: gameFromRoute.capa || '',
        nucleo: inferirNucleoPorExtensao(gameFromRoute.localPath ?? gameFromRoute.caminhoArquivo),
        romPath: gameFromRoute.localPath ?? gameFromRoute.caminhoArquivo,
        originalGame: gameFromRoute,
      };
    }
    return null;
  }, [gameFromRoute]);

  const [favorito, setFavorito] = useState(false);
  const [iniciando, setIniciando] = useState(false);
  const playScale = useSharedValue(1);
  const bgOpacity = useSharedValue(0);

  useEffect(() => {
    bgOpacity.value = withTiming(0.4, { duration: 1000 });
  }, []);

  const animatedPlayStyle = useAnimatedStyle(() => ({
    transform: [{ scale: playScale.value }]
  }));

  const animatedBgStyle = useAnimatedStyle(() => ({
    opacity: bgOpacity.value
  }));


  const manipularJogar = async () => {
    try {
      if (iniciando || !jogo) return;
      setIniciando(true);
      triggerHaptic('click');
      playScale.value = withSpring(0.95);

      if (jogo.originalGame) {
        await appStateService.addRecentlyPlayed(jogo.originalGame);
      }

      const finalPath = jogo.originalGame
        ? (await ensureRomReady(jogo.originalGame)).localPath ?? jogo.originalGame.caminhoArquivo
        : jogo.romPath;

      navigation.navigate('Emulador', {
        idJogo: jogo.id,
        titulo: jogo.titulo,
        romPath: finalPath,
        coreId: jogo.nucleo,
        game: jogo.originalGame
      });

    } catch (erro) {
      triggerHaptic('error');
      console.error("Erro ao iniciar jogo:", erro);
    } finally {
      setIniciando(false);
      playScale.value = withSpring(1);
    }
  };

  if (!jogo) return <View className="flex-1 bg-black" />;

  return (
    <ScreenContainer className="p-0 bg-black">
      <View className="flex-1">
        {/* Background Immersive Cover */}
        <Animated.View style={[{ position: 'absolute', inset: 0 }, animatedBgStyle]}>
           {jogo.capa ? <Image source={{ uri: jogo.capa }} className="w-full h-full" blurRadius={30} /> : <View className="flex-1 bg-zinc-900" />}
           <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)', 'black']} className="absolute inset-0" />
        </Animated.View>


        <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
          {/* Header */}
          <View className="flex-row items-center px-8 pt-12 pb-6">
            <TouchableOpacity onPress={() => { triggerHaptic('light'); navigation.goBack(); }} className="bg-zinc-900/80 p-3 rounded-full border border-zinc-800">
               <Text className="text-primary font-black text-xs uppercase">Voltar</Text>
            </TouchableOpacity>
          </View>

          {/* Main Info */}
          <View className="px-8 flex-row gap-8 items-end">
             <Animated.View entering={FadeInUp.duration(600).springify()} className="w-44 h-64 rounded-lg overflow-hidden border-2 border-zinc-800 shadow-2xl">
                {jogo.capa ? (
                  <Animated.Image
                    source={{ uri: jogo.capa }}
                    className="w-full h-full"
                    resizeMode="cover"
                    sharedTransitionTag={`rom.${jogo.id}.image`}
                  />
                ) : (
                  <View className="flex-1 bg-zinc-800 items-center justify-center">
                    <Text className="text-4xl">🎮</Text>
                  </View>
                )}
             </Animated.View>


             <View className="flex-1 pb-2">
                <Text className="text-white font-black text-4xl uppercase tracking-tighter italic leading-tight">{jogo.titulo}</Text>
                <View className="flex-row items-center mt-2">
                   <Text className="text-primary font-black text-xs uppercase tracking-widest">{jogo.sistema}</Text>
                   <View className="mx-3 w-1 h-1 bg-zinc-700 rounded-full" />
                   <Text className="text-zinc-500 font-bold text-xs">{jogo.ano}</Text>
                </View>
             </View>
          </View>

          {/* Action Blades */}
          <View className="px-8 mt-10 gap-4">
             <Animated.View style={animatedPlayStyle}>
                <TouchableOpacity
                   disabled={iniciando}
                   onPress={manipularJogar}
                   className="bg-primary flex-row items-center justify-center py-5 rounded-md active:bg-primaryDark"
                >
                   <Text className="text-white font-black text-lg uppercase italic tracking-widest">{iniciando ? 'Sincronizando...' : 'Iniciar Jogo'}</Text>
                </TouchableOpacity>
             </Animated.View>

             <View className="flex-row gap-4">
                <TouchableOpacity
                  onPress={() => { setFavorito(!favorito); triggerHaptic('medium'); }}
                  className="flex-1 bg-zinc-900 border border-zinc-800 py-4 items-center rounded-md active:bg-zinc-800"
                >
                   <Text className="text-white font-black text-[10px] uppercase tracking-widest">{favorito ? '★ Favorito' : '☆ Favoritar'}</Text>
                </TouchableOpacity>
                <TouchableOpacity className="w-20 bg-zinc-900 border border-zinc-800 py-4 items-center rounded-md active:bg-zinc-800">
                   <Text className="text-white">⚙️</Text>
                </TouchableOpacity>
             </View>
          </View>

          {/* Description Block */}
          <View className="px-8 mt-10">
             <Text className="text-zinc-500 font-black text-[10px] uppercase tracking-[0.3em] mb-4">Informações</Text>
             <View className="bg-zinc-900/50 p-6 rounded-lg border border-zinc-800">
                <Text className="text-zinc-300 font-bold text-sm leading-relaxed uppercase">{jogo.descricao}</Text>

                <View className="mt-8 flex-row flex-wrap gap-x-8 gap-y-4">
                   <View>
                      <Text className="text-zinc-600 font-black text-[9px] uppercase">Publisher</Text>
                      <Text className="text-zinc-400 font-bold text-xs mt-1 uppercase tracking-tight">{jogo.desenvolvedora}</Text>
                   </View>
                   <View>
                      <Text className="text-zinc-600 font-black text-[9px] uppercase">Núcleo</Text>
                      <Text className="text-zinc-400 font-bold text-xs mt-1 uppercase tracking-tight">{jogo.nucleo}</Text>
                   </View>
                </View>
             </View>
          </View>
        </ScrollView>
      </View>
    </ScreenContainer>
  );
}
