import { Alert, FlatList, RefreshControl, useWindowDimensions } from 'react-native';
import { useMemo, useCallback } from 'react';
import { ScreenContainer } from '@/components/screen-container';
import { useNavigation, useRoute } from '@react-navigation/native';
import { inferirNucleoPorExtensao } from '@/lib/libretro-emulador';
import { useRoms } from '@/hooks/useRoms';
import { RomCard } from '@/components/RomCard';
import { normalizarIdSistema, obterApresentacaoSistema } from '@/services/systemTaxonomy';
import { ScannedGame } from '@/services/romScanner';
import {
  StyledView as View,
  StyledText as Text,
  StyledTouchableOpacity as TouchableOpacity,
  StyledTextInput as TextInput,
  StyledActivityIndicator as ActivityIndicator,
} from '@/components/styled';
import { Colors, Spacing, Typography } from '@/theme/designSystem';
import { triggerHaptic } from '@/utils/haptics';

export default function Biblioteca() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const filtroSistema = route.params?.sistema as string | undefined;
  const { width } = useWindowDimensions();
  const numColumns = width >= 980 ? 4 : width >= 680 ? 3 : width >= 420 ? 2 : 1;
  const horizontalPadding = width < 390 ? Spacing.lg : Spacing.xl;

  const {
    games,
    loadingInitial,
    loadingMore,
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
    try {
      const pronto = await ensureRomReady(game);
      const romPath = pronto.localPath ?? pronto.caminhoArquivo;

      triggerHaptic('click');
      navigation.navigate('Emulador', {
        idJogo: pronto.id,
        titulo: pronto.nome,
        romPath,
        coreId: inferirNucleoPorExtensao(romPath),
      });
    } catch (e: any) {
      triggerHaptic('error');
      Alert.alert('Falha ao abrir ROM', e?.message ?? 'Não foi possível preparar a ROM.');
    }
  }, [ensureRomReady, navigation]);

  return (
    <ScreenContainer className="p-0" style={{ backgroundColor: Colors.background }}>
      <View className="flex-1">
        <View style={{ paddingHorizontal: horizontalPadding, paddingTop: Spacing.xxl + Spacing.sm, paddingBottom: Spacing.md }}>
          <Text className="font-black tracking-tighter" style={{ color: Colors.text, fontSize: 34 }}>BIBLIOTECA</Text>
          <Text className="uppercase" style={{ color: Colors.primary, ...Typography.small, fontWeight: '700' }}>
            {tituloSistema ? `Sistema: ${tituloSistema}` : 'Todos os Sistemas'}
          </Text>
        </View>

        <View style={{ paddingHorizontal: horizontalPadding, paddingBottom: Spacing.md }}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar por nome da ROM..."
            placeholderTextColor={Colors.textMuted}
            className="text-white rounded-2xl px-4 py-3"
            style={{ backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, color: Colors.text }}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {filtroSistema ? (
          <View className="pb-3 flex-row items-center justify-between" style={{ paddingHorizontal: horizontalPadding }}>
            <Text className="uppercase" style={{ color: Colors.textMuted, ...Typography.small }}>Filtro ativo</Text>
            <TouchableOpacity
              onPress={() => navigation.setParams({ sistema: null })}
              className="px-3 py-2 rounded-full"
              style={{ borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface }}
            >
              <Text className="uppercase" style={{ color: Colors.text, ...Typography.small, fontWeight: '700' }}>Ver todos</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {!!error && (
          <View className="mb-3 p-4 rounded-2xl" style={{ marginHorizontal: horizontalPadding, borderWidth: 1, borderColor: `${Colors.danger}66`, backgroundColor: `${Colors.danger}22` }}>
            <Text className="font-bold" style={{ color: '#FFD8D8', ...Typography.small }}>{error}</Text>
          </View>
        )}

        <FlatList
          data={jogosFiltrados}
          keyExtractor={(item) => item.id}
          numColumns={numColumns}
          key={`biblioteca-${numColumns}`}
          onEndReachedThreshold={0.55}
          onEndReached={() => {
            if (hasNextPage) {
              void loadMore();
            }
          }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Colors.primary} />}
          columnWrapperStyle={numColumns > 1 ? { gap: Spacing.md, paddingHorizontal: horizontalPadding } : undefined}
          contentContainerStyle={{ gap: Spacing.md, paddingBottom: Spacing.xl + Spacing.sm, paddingHorizontal: numColumns === 1 ? horizontalPadding : 0 }}
          ListHeaderComponent={loadingInitial ? (
            <View className="py-8 items-center">
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text className="mt-3" style={{ color: Colors.textMuted, ...Typography.body }}>Carregando biblioteca...</Text>
            </View>
          ) : null}
          ListEmptyComponent={!loadingInitial ? (
            <View className="py-10 items-center" style={{ paddingHorizontal: horizontalPadding }}>
              <Text className="text-center" style={{ color: Colors.textMuted, ...Typography.body }}>Nenhuma ROM encontrada para esse filtro.</Text>
            </View>
          ) : null}
          ListFooterComponent={loadingMore ? (
            <View className="py-6 items-center">
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text className="mt-2" style={{ color: Colors.textMuted, ...Typography.small }}>Carregando proxima pagina...</Text>
            </View>
          ) : <View className="h-6" />}
          windowSize={9}
          initialNumToRender={10}
          maxToRenderPerBatch={12}
          removeClippedSubviews
          renderItem={({ item }) => (
            <RomCard
              game={item}
              status={statusByRomId[item.id]}
              accentColor={obterApresentacaoSistema(item.plataforma).color}
              onPress={(game) => {
                void abrirRom(game);
              }}
              style={{ width: '100%' } as any}
            />
          )}
        />
      </View>
    </ScreenContainer>
  );
}
