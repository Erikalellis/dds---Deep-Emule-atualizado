import { Alert, FlatList, RefreshControl } from 'react-native';
import { useCallback } from 'react';
import { ScreenContainer } from '@/components/screen-container';
import { useNavigation } from '@react-navigation/native';
import { inferirNucleoPorExtensao } from '@/lib/libretro-emulador';
import { useRoms } from '@/hooks/useRoms';
import { RomCard } from '@/components/RomCard';
import { ScannedGame } from '@/services/romScanner';
import {
  StyledView as View,
  StyledText as Text,
  StyledTextInput as TextInput,
  StyledActivityIndicator as ActivityIndicator,
} from '@/components/styled';

export default function Busca() {
  const navigation = useNavigation<any>();

  const {
    games,
    search,
    setSearch,
    statusByRomId,
    ensureRomReady,
    loadingInitial,
    loadingMore,
    refreshing,
    hasNextPage,
    loadMore,
    refresh,
  } = useRoms('');

  const abrirRom = useCallback(async (game: ScannedGame) => {
    try {
      const pronto = await ensureRomReady(game);
      const romPath = pronto.localPath ?? pronto.caminhoArquivo;
      navigation.navigate('Emulador', {
        idJogo: pronto.id,
        titulo: pronto.nome,
        romPath,
        coreId: inferirNucleoPorExtensao(romPath),
      });
    } catch (e: any) {
      Alert.alert('Erro', e?.message ?? 'Falha ao abrir ROM.');
    }
  }, [ensureRomReady, navigation]);

  return (
    <ScreenContainer className="p-0 bg-black">
      <View className="flex-1">
        <View className="px-6 pt-12 pb-4">
          <Text className="text-4xl font-black text-white">BUSCA</Text>
          <Text className="text-primary text-xs font-bold uppercase tracking-[0.2em]">Global</Text>
        </View>

        <View className="px-6 pb-4">
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar no catálogo..."
            placeholderTextColor="#64748b"
            className="bg-zinc-900 border border-zinc-800 text-white rounded-2xl px-4 py-3"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <FlatList
          data={games}
          keyExtractor={(item) => item.id}
          numColumns={2}
          onEndReachedThreshold={0.55}
          onEndReached={() => { if (hasNextPage) void loadMore(); }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor="#FFD700" />}
          columnWrapperStyle={{ gap: 14, paddingHorizontal: 24 }}
          contentContainerStyle={{ gap: 14, paddingBottom: 24 }}
          ListHeaderComponent={loadingInitial ? (
            <View className="py-8 items-center">
              <ActivityIndicator size="large" color="#FFD700" />
            </View>
          ) : null}
          ListFooterComponent={loadingMore ? (
            <View className="py-6 items-center">
              <ActivityIndicator size="small" color="#FFD700" />
            </View>
          ) : null}
          renderItem={({ item }) => (
            <RomCard game={item} status={statusByRomId[item.id]} onPress={(game) => { void abrirRom(game); }} style={{ width: '100%' } as any} />
          )}
        />
      </View>
    </ScreenContainer>
  );
}

