import { FlatList, RefreshControl, ScrollView } from 'react-native';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { ScreenContainer } from '@/components/screen-container';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { gerenciadorEmulador } from '@/lib/libretro-emulador';
import { useRoms } from '@/hooks/useRoms';
import { SystemRow } from '@/components/SystemRow';
import { ScannedGame } from '@/services/romScanner';
import { obterApresentacaoSistema } from '@/services/systemTaxonomy';
import {
  StyledView as View,
  StyledText as Text,
  StyledTouchableOpacity as TouchableOpacity,
  StyledImage as Image,
  StyledActivityIndicator as ActivityIndicator,
  StyledTextInput as TextInput,
} from '@/components/styled';
import { triggerHaptic } from '@/utils/haptics';

interface JogoRecente {
  id: string;
  titulo: string;
  sistema: string;
  capa: string;
  romPath: string;
}

const MAIN_APP_ICON = require('../../Icon Pack/WS.png');

const SISTEMAS_GRID = ['nes', 'snes', 'megadrive', 'gba', 'ps1', 'n64', 'gb', 'mastersystem'];

export default function TelaInicial() {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();

  const [jogosRecentes, setJogosRecentes] = useState<JogoRecente[]>([]);
  const [pastaSelecionada, setPastaSelecionada] = useState(false);

  const {
    groupedBySystem,
    loadingInitial,
    loadingMore,
    refreshing,
    error,
    search,
    setSearch,
    statusByRomId,
    refresh,
    loadMore,
  } = useRoms('');

  const systemsGridData = useMemo(() => {
    return SISTEMAS_GRID.map(id => obterApresentacaoSistema(id));
  }, []);

  const countsBySystem = useMemo(() => {
    const counts: Record<string, number> = {};
    groupedBySystem.forEach(g => {
        counts[g.sistema.id] = g.jogos.length;
    });
    return counts;
  }, [groupedBySystem]);

  useEffect(() => {
    if (!isFocused) return;

    const carregarContexto = async () => {
      const [recentsRaw, pastaSaf] = await Promise.all([
        AsyncStorage.getItem('jogosRecentes'),
        gerenciadorEmulador.obterPastaRomsSaf(),
      ]);

      if (recentsRaw) {
        try {
          setJogosRecentes(JSON.parse(recentsRaw).slice(0, 8));
        } catch {
          setJogosRecentes([]);
        }
      }

      setPastaSelecionada(!!pastaSaf);
    };

    void carregarContexto();
  }, [isFocused]);

  const selecionarPasta = async () => {
    await gerenciadorEmulador.selecionarPastaRomsSaf();
    setPastaSelecionada(true);
    await refresh();
  };

  const abrirRom = useCallback(async (game: ScannedGame) => {
    try {
      triggerHaptic('click');
      navigation.navigate('DetalhesJogo', {
        idJogo: game.id,
        game,
        sharedElementId: `rom.${game.id}.image`,
      });
    } catch (e: any) {
      triggerHaptic('error');
      console.error('[Home] Falha ao abrir ROM', e);
    }
  }, [navigation]);

  const abrirRecente = async (item: JogoRecente) => {
    try {
      triggerHaptic('click');
      await gerenciadorEmulador.iniciarJogo(item.romPath, undefined, item.sistema);
    } catch (e: any) {
      Alert.alert("Erro", "Não foi possível abrir o jogo.");
    }
  };

  const irParaSistema = (systemId: string) => {
    triggerHaptic('click');
    navigation.navigate('Tabs', {
        screen: 'Biblioteca',
        params: { sistema: systemId },
    });
  };

  return (
    <ScreenContainer className="p-0 bg-black">
      <FlatList
        data={groupedBySystem}
        keyExtractor={(item) => item.sistema.id}
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          void loadMore();
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor="#FFD700" />}
        ListHeaderComponent={(
          <>
            <View className="px-6 pt-12 pb-4">
              <View className="w-12 h-12 rounded-xl overflow-hidden mb-2 border border-zinc-700">
                <Image source={MAIN_APP_ICON} className="w-full h-full" resizeMode="contain" />
              </View>
              <Text className="text-5xl font-black text-white tracking-tighter">DEEP</Text>
              <Text className="text-4xl font-black text-primary -mt-3 tracking-tighter">EMULE</Text>
            </View>

            <View className="px-6 pb-5">
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar ROMs no servidor..."
                placeholderTextColor="#64748b"
                className="bg-zinc-900 border border-zinc-800 text-white rounded-2xl px-4 py-3"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {!pastaSelecionada && groupedBySystem.length === 0 && (
              <View className="mx-6 my-2 bg-zinc-900 rounded-3xl p-6 border border-primary/30">
                <Text className="text-white font-black text-xl mb-2">Configure sua Biblioteca</Text>
                <Text className="text-zinc-400 text-sm mb-6">
                  Selecione a pasta local ou jogue direto da nuvem com download sob demanda.
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    void selecionarPasta();
                  }}
                  className="bg-primary py-4 rounded-2xl items-center"
                >
                  <Text className="text-black font-black text-sm">SELECIONAR PASTA DE ROMS</Text>
                </TouchableOpacity>
              </View>
            )}

            {jogosRecentes.length > 0 && (
              <View className="py-5">
                <View className="px-6 flex-row justify-between items-center mb-3">
                  <Text className="text-xl font-black text-white">CONTINUAR JOGANDO</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('Tabs', { screen: 'Biblioteca' })}>
                    <Text className="text-primary text-xs font-bold uppercase">Ver Biblioteca</Text>
                  </TouchableOpacity>
                </View>

                <FlatList
                  data={jogosRecentes}
                  horizontal
                  keyExtractor={(item) => item.id}
                  contentContainerStyle={{ paddingHorizontal: 24, gap: 14 }}
                  showsHorizontalScrollIndicator={false}
                  renderItem={({ item }) => (
                    <TouchableOpacity onPress={() => abrirRecente(item)} className="w-36">
                      <View className="w-36 h-48 rounded-3xl overflow-hidden bg-zinc-900 border border-zinc-800">
                        {item.capa ? (
                          <Image source={{ uri: item.capa }} className="w-full h-full" resizeMode="cover" />
                        ) : (
                          <View className="flex-1 justify-center items-center bg-gradient-to-br from-primary/10 to-zinc-900">
                            <Text className="text-4xl">🎮</Text>
                          </View>
                        )}
                      </View>
                      <Text className="text-white font-bold text-xs mt-3 px-1" numberOfLines={2}>{item.titulo} - {item.sistema}</Text>
                      <Text className="text-zinc-500 text-[10px] uppercase font-bold px-1">{item.sistema}</Text>
                    </TouchableOpacity>
                  )}
                />
              </View>
            )}

            {!!error && (
              <View className="mx-6 mb-4 p-4 rounded-2xl border border-red-500/40 bg-red-900/20">
                <Text className="text-red-200 text-xs font-bold">{error}</Text>
              </View>
            )}

            {loadingInitial ? (
              <View className="py-8 items-center">
                <ActivityIndicator size="large" color="#FFD700" />
                <Text className="text-zinc-400 text-sm mt-3">Carregando catálogo...</Text>
              </View>
            ) : (
              <View className="px-6 pb-3">
                <Text className="text-zinc-500 text-xs uppercase tracking-[0.25em] mb-4">Sistemas Disponíveis</Text>
                <View className="flex-row flex-wrap justify-between gap-y-3">
                    {systemsGridData.map((sys) => (
                        <TouchableOpacity
                            key={sys.id}
                            onPress={() => irParaSistema(sys.id)}
                            activeOpacity={0.7}
                            className="w-[48%] bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 flex-row items-center"
                        >
                            <View
                                className="w-10 h-10 rounded-xl items-center justify-center mr-3"
                                style={{ backgroundColor: `${sys.color}33`, borderWidth: 1, borderColor: `${sys.color}66` }}
                            >
                                <Text className="text-xl">{sys.icon}</Text>
                            </View>
                            <View className="flex-1">
                                <Text className="text-white font-black text-sm" numberOfLines={1}>{sys.label}</Text>
                                <Text className="text-zinc-500 text-[10px] font-bold uppercase">
                                    {(countsBySystem[sys.id] || 0)} JOGOS
                                </Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>
                <View className="h-8" />
                <Text className="text-zinc-500 text-xs uppercase tracking-[0.25em]">Destaques por Sistema</Text>
              </View>
            )}
          </>
        )}
        ListFooterComponent={loadingMore ? (
          <View className="py-8 items-center">
            <ActivityIndicator size="small" color="#FFD700" />
            <Text className="text-zinc-500 text-xs mt-2">Carregando mais ROMs...</Text>
          </View>
        ) : <View className="h-10" />}
        renderItem={({ item }) => (
          <SystemRow
            system={item.sistema}
            games={item.jogos}
            statusByRomId={statusByRomId}
            onPressGame={(game) => { void abrirRom(game); }}
            onPressSeeAll={(systemId) => {
              navigation.navigate('Tabs', {
                screen: 'Biblioteca',
                params: { sistema: systemId },
              });
            }}
          />
        )}
      />
    </ScreenContainer>
  );
}
