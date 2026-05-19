import { Alert, FlatList, RefreshControl, useWindowDimensions } from 'react-native';
import { useMemo, useCallback } from 'react';
import { ScreenContainer } from '@/components/screen-container';
import { useNavigation, useRoute } from '@react-navigation/native';
import { inferirNucleoPorExtensao } from '@/lib/libretro-emulador';
import { useRoms } from '@/hooks/useRoms';
import { RomCard } from '@/components/RomCard';
import { Skeleton, RomCardSkeleton } from '@/components/SkeletonLoader';
import { normalizarIdSistema, obterApresentacaoSistema } from '@/services/systemTaxonomy';

import { ScannedGame } from '@/services/romScanner';
import {
  StyledView as View,
  StyledText as Text,
  StyledTouchableOpacity as TouchableOpacity,
  StyledTextInput as TextInput,
  StyledActivityIndicator as ActivityIndicator,
} from '@/components/styled';
import { Colors } from '@/theme/designSystem';
import { triggerHaptic } from '@/utils/haptics';

export default function Biblioteca() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const filtroSistema = route.params?.sistema as string | undefined;
  const { width } = useWindowDimensions();
  const numColumns = width >= 600 ? 3 : 2;

  const {
    games,
    loadingInitial,
    refreshing,
    error,
    search,
    setSearch,
    statusByRomId,
    ensureRomReady,
    refresh,
    loadMore,
    hasNextPage,
  } = useRoms('');

  const filtroSistemaId = filtroSistema ? normalizarIdSistema(String(filtroSistema)) : null;
  const tituloSistema = filtroSistema ? obterApresentacaoSistema(String(filtroSistema)).label : null;

  const jogosFiltrados = useMemo(() => {
    if (!filtroSistemaId) return games;
    return games.filter((jogo) => normalizarIdSistema(jogo.plataforma) === filtroSistemaId);
  }, [filtroSistemaId, games]);

  const abrirRom = useCallback(async (game: ScannedGame) => {
    triggerHaptic('click');
    navigation.navigate('DetalhesJogo', { idJogo: game.id, game });
  }, [navigation]);


  return (
    <ScreenContainer className="p-0 bg-black">
      <View className="flex-1">
        {/* Modern Header */}
        <View className="px-8 pt-16 pb-8">
           <Text className="text-white font-black text-4xl italic tracking-tighter">Biblioteca</Text>
           <Text className="text-primary font-black text-[10px] uppercase tracking-[0.2em]">
              {tituloSistema ? `FILTRADO: ${tituloSistema}` : 'Sua Coleção Universal'}
           </Text>
        </View>

        {/* Xbox Search Blade */}
        <View className="px-8 pb-8">
           <View className="bg-zinc-900 border border-zinc-800 rounded-md flex-row items-center px-4">
              <Text className="text-zinc-500 mr-2">🔍</Text>
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="PROCURAR TÍTULO..."
                placeholderTextColor="#52525b"
                className="flex-1 text-white py-4 font-black text-xs uppercase"
                autoCapitalize="none"
                autoCorrect={false}
              />
           </View>
        </View>

        {filtroSistema && (
           <TouchableOpacity
              onPress={() => navigation.setParams({ sistema: null })}
              className="mx-8 mb-6 bg-zinc-800 py-3 rounded items-center border border-zinc-700 active:bg-zinc-700"
           >
              <Text className="text-white font-black text-[9px] uppercase tracking-widest">Remover Filtro de Sistema</Text>
           </TouchableOpacity>
        )}

        <FlatList
          data={jogosFiltrados}
          keyExtractor={(item) => item.id}
          numColumns={numColumns}
          onEndReached={() => hasNextPage && loadMore()}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Colors.primary} />}
          contentContainerStyle={{ paddingHorizontal: 32, paddingBottom: 40 }}
          columnWrapperStyle={{ gap: 16 }}
          ListHeaderComponent={loadingInitial ? (
            <View className="flex-row flex-wrap gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <RomCardSkeleton key={i} />
              ))}
            </View>
          ) : null}

          ListEmptyComponent={!loadingInitial ? (
            <View className="py-20 items-center">
              <Text className="text-zinc-500 font-black text-xs uppercase tracking-widest">Nenhum Jogo Encontrado</Text>
            </View>
          ) : null}
          renderItem={({ item, index }) => (
            <RomCard
              game={item}
              status={statusByRomId[item.id]}
              onPress={abrirRom}
              index={index}
              style={{ width: '100%' }}
            />
          )}
        />
      </View>
    </ScreenContainer>
  );
}
