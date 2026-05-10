/**
 * Deep Emule 2026 - Busca de ROMs com Performance Extrema
 * @module Busca
 * @description Tela de busca com virtualização otimizada, cache inteligente e acessibilidade
 * @version 3.0.0
 * @since 2026-05-07
 */

import React, { useCallback, useMemo, useState, useEffect, useRef } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  Platform,
  ViewToken,
  InteractionManager,
  LayoutAnimation,
  UIManager,
  findNodeHandle,
  AccessibilityInfo,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView, Swipeable } from 'react-native-gesture-handler';
import Animated, {
  FadeInDown,
  FadeOutUp,
  Layout as ReLayout,
  useAnimatedScrollHandler,
  useSharedValue,
  useAnimatedStyle,
  interpolate,
  Extrapolate,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { BlurView } from '@react-native-community/blur';
import { useNavigation } from '@react-navigation/native';
import { useRoms } from '@/hooks/useRoms';
import { RomCard } from '@/components/RomCard';
import { ScannedGame } from '@/services/romScanner';
import { inferirNucleoPorExtensao } from '@/lib/libretro-emulador';
import { ScreenContainer } from '@/components/screen-container';
// Mocks para dependências ausentes
const usePerformance = () => ({ measurePerformance: () => {}, markMetric: () => {} });
const useAnalytics = () => ({ trackScreenView: () => {}, trackEvent: () => {} });
const AudioManager = { playSound: async () => {} };
const HapticFeedback = { impactLight: async () => {}, impactMedium: async () => {}, notificationError: async () => {} };
const ImagePreloader = { preloadImages: async () => {}, clearCache: () => {} };

// import { usePerformance } from '@/hooks/usePerformance';
// import { useAnalytics } from '@/hooks/useAnalytics';
// import { AudioManager } from '@/services/audioManager';
// import { HapticFeedback } from '@/services/haptics';
// import { ImagePreloader } from '@/services/imagePreloader';

// Styled Components with Performance
import {
  StyledView as View,
  StyledText as Text,
  StyledTextInput as TextInput,
  StyledActivityIndicator as ActivityIndicator,
  StyledTouchableOpacity as TouchableOpacity,
} from '@/components/styled';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ==================== CONSTANTES ====================
const COLUMN_COUNT = 2;
const CARD_GAP = 14;
const ON_END_REACHED_THRESHOLD = 0.55;
const SEARCH_DEBOUNCE_MS = 300;
const MAX_PREFETCH_IMAGES = 6;
const ANIMATION_DURATION = 300;

// ==================== TIPOS ====================
interface BuscaProps {
  initialSearchQuery?: string;
  preselectedGenre?: string;
}

interface ViewableItem {
  item: ScannedGame;
  index: number;
  viewableItems: ViewToken[];
}

// ==================== COMPONENTE PRINCIPAL ====================
export default function Busca({ initialSearchQuery = '', preselectedGenre }: BuscaProps) {
  const navigation = useNavigation<any>();
  const { trackScreenView, trackEvent } = useAnalytics();
  const { measurePerformance, markMetric } = usePerformance();
  const flatListRef = useRef<FlatList>(null);
  const searchInputRef = useRef<any>(null);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearchQuery);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [layoutReady, setLayoutReady] = useState(false);
  const scrollY = useSharedValue(0);
  const headerOpacity = useSharedValue(1);

  // Hooks customizados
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
    totalGames,
    lastUpdated,
  } = useRoms(debouncedSearch, preselectedGenre);

  // ==================== EFETOS E CICLO DE VIDA ====================
  
  // Debounce da busca
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setSearch(searchQuery);
      
      // Analytics: busca realizada
      if (searchQuery.length > 2) {
        trackEvent('search_performed', { query: searchQuery, results: games.length });
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchQuery, setSearch, games.length, trackEvent]);

  // Pré-carregamento de imagens das ROMs visíveis
  useEffect(() => {
    if (games.length > 0 && !loadingInitial) {
      const imagesToPreload = games.slice(0, MAX_PREFETCH_IMAGES).map(game => game.capaUrl);
      ImagePreloader.preloadImages(imagesToPreload);
    }
  }, [games, loadingInitial]);

  // Track de tela ao focar
  useFocusEffect(
    useCallback(() => {
      trackScreenView('Busca', { totalGames, searchActive: debouncedSearch.length > 0 });
      markMetric('screen_load_time', Date.now());
      
      // Acessibilidade: anunciar ao usuário
      AccessibilityInfo.announceForAccessibility(
        `Tela de busca carregada. ${totalGames} jogos disponíveis.`
      );
      
      return () => {
        // Cleanup quando sair da tela
        ImagePreloader.clearCache();
      };
    }, [trackScreenView, totalGames, debouncedSearch, markMetric])
  );

  // ==================== HANDLERS ====================

  /**
   * Abre uma ROM com tratamento de erro premium e analytics
   */
  const abrirRom = useCallback(async (game: ScannedGame, position: number) => {
    const startTime = Date.now();
    
    try {
      // Haptic feedback
      HapticFeedback.impactLight();
      
      // Play subtle sound effect (se ativado)
      await AudioManager.playSound('select', { volume: 0.3 });
      
      // Analytics: tentativa de abertura
      trackEvent('game_launch_attempt', {
        gameId: game.id,
        gameName: game.nome,
        console: game.console,
        fileSize: game.tamanhoArquivo,
        position,
      });

      // Verificar ROM
      const pronto = await measurePerformance('ensure_rom_ready', async () => {
        return await ensureRomReady(game);
      });
      
      const romPath = pronto.localPath ?? pronto.caminhoArquivo;
      const coreId = inferirNucleoPorExtensao(romPath);
      
      // Validar core antes de navegar
      if (!coreId) {
        throw new Error(`Nenhum núcleo compatível encontrado para: ${romPath}`);
      }
      
      // Performance metric
      const loadTime = Date.now() - startTime;
      markMetric('rom_load_time', loadTime);
      
      // Analytics: sucesso
      trackEvent('game_launch_success', {
        gameId: game.id,
        coreId,
        loadTime,
        romSize: game.tamanhoArquivo,
      });

      // Navegar com animação
      requestAnimationFrame(() => {
        navigation.navigate('Emulador', {
          idJogo: pronto.id,
          titulo: pronto.nome,
          romPath,
          coreId,
          consoleType: game.console,
          lastPlayed: Date.now(),
          source: 'busca',
        });
      });
      
    } catch (error: any) {
      // Error tracking
      console.error('[Busca] Erro ao abrir ROM:', error);
      
      trackEvent('game_launch_error', {
        gameId: game.id,
        error: error.message,
        stack: error.stack,
      });
      
      // Haptic error feedback
      HapticFeedback.notificationError();
      
      // Mensagem amigável
      Alert.alert(
        '🎮 Não foi possível abrir o jogo',
        error?.message ?? 'Verifique se a ROM está íntegra e tente novamente.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { 
            text: 'Tentar Novamente', 
            onPress: () => abrirRom(game, position),
            style: 'default',
          },
          {
            text: 'Verificar ROM',
            onPress: () => navigation.navigate('DetalhesROM', { gameId: game.id }),
          },
        ]
      );
    }
  }, [ensureRomReady, navigation, trackEvent, measurePerformance, markMetric]);

  /**
   * Scroll suave para o topo
   */
  const scrollToTop = useCallback(() => {
    HapticFeedback.impactLight();
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    trackEvent('scroll_to_top', { source: 'busca' });
  }, [trackEvent]);

  /**
   * Atualização otimizada com LayoutAnimation
   */
  const handleRefresh = useCallback(async () => {
    HapticFeedback.impactMedium();
    trackEvent('refresh_games', { currentCount: games.length });
    
    await refresh();
    
    // Animar após refresh
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    
  }, [refresh, games.length, trackEvent]);

  /**
   * Load more com debounce
   */
  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !loadingMore && !refreshing) {
      trackEvent('load_more_games', { currentCount: games.length });
      loadMore();
    }
  }, [hasNextPage, loadingMore, refreshing, loadMore, games.length, trackEvent]);

  /**
   * Renderização otimizada do header
   */
  const renderHeader = useCallback(() => {
    const animatedHeaderStyle = useAnimatedStyle(() => ({
      opacity: interpolate(
        scrollY.value,
        [0, 100],
        [1, 0.95],
        Extrapolate.CLAMP
      ),
      transform: [{ translateY: interpolate(scrollY.value, [0, 100], [0, -10]) }],
    }));

    return (
      <Animated.View entering={FadeInDown.duration(400)} style={animatedHeaderStyle}>
        <View className="px-6 pt-12 pb-4">
          <View className="flex-row justify-between items-start">
            <View>
              <Text className="text-5xl font-black text-white" accessibilityRole="header">
                BUSCA
                {totalGames > 0 && (
                  <Text className="text-primary text-2xl"> {totalGames}</Text>
                )}
              </Text>
              <Text className="text-primary text-xs font-bold uppercase tracking-[0.2em]">
                Global • Atualizado {lastUpdated}
              </Text>
            </View>
            
            {/* Botão scroll to top */}
            {games.length > 6 && (
              <TouchableOpacity
                onPress={scrollToTop}
                className="bg-zinc-800/50 backdrop-blur-xl rounded-full p-3"
                accessibilityLabel="Voltar ao topo"
              >
                <Text className="text-primary text-lg">⬆️</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Barra de busca animada */}
        <View className="px-6 pb-4">
          <Animated.View
            className={`rounded-2xl border ${
              isSearchFocused ? 'border-primary border-2' : 'border-zinc-800'
            } bg-zinc-900/50 backdrop-blur-sm`}
          >
            <TextInput
              ref={searchInputRef}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="🔍 Buscar jogos no catálogo..."
              placeholderTextColor="#64748b"
              className="text-white px-4 py-4 text-base"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="while-editing"
              onFocus={() => {
                setIsSearchFocused(true);
                HapticFeedback.impactLight();
                trackEvent('search_focused', {});
              }}
              onBlur={() => setIsSearchFocused(false)}
              onSubmitEditing={() => {
                trackEvent('search_submitted', { query: searchQuery });
              }}
            />
          </Animated.View>
        </View>

        {/* Indicador de resultados */}
        {!loadingInitial && debouncedSearch.length > 0 && (
          <View className="px-6 pb-2">
            <Text className="text-zinc-400 text-sm">
              {games.length === 0 
                ? `😢 Nenhum resultado para "${debouncedSearch}"`
                : `🎮 ${games.length} jogo${games.length !== 1 ? 's' : ''} encontrado${games.length !== 1 ? 's' : ''}`
              }
            </Text>
          </View>
        )}
      </Animated.View>
    );
  }, [searchQuery, isSearchFocused, games.length, totalGames, lastUpdated, scrollToTop, scrollY, trackEvent, loadingInitial, debouncedSearch]);

  /**
   * Renderização do card com swipe actions
   */
  const renderRomCard = useCallback(({ item, index }: { item: ScannedGame; index: number }) => {
    const renderRightActions = () => (
      <View className="flex-row items-center ml-2">
        <TouchableOpacity
          className="bg-primary/20 rounded-2xl p-4 mx-1 justify-center items-center"
          onPress={() => {
            HapticFeedback.impactLight();
            navigation.navigate('DetalhesROM', { gameId: item.id });
          }}
          accessibilityLabel="Detalhes do jogo"
        >
          <Text className="text-primary text-lg">ℹ️</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="bg-zinc-800 rounded-2xl p-4 mx-1 justify-center items-center"
          onPress={() => {
            HapticFeedback.impactLight();
            navigation.navigate('Favoritos', { addGameId: item.id });
          }}
          accessibilityLabel="Adicionar aos favoritos"
        >
          <Text className="text-yellow-500 text-lg">⭐</Text>
        </TouchableOpacity>
      </View>
    );

    const animationDelay = Math.min(index * 50, 300);

    return (
      <Animated.View
        entering={FadeInDown.duration(400).delay(animationDelay).springify()}
        exiting={FadeOutUp.duration(200)}
        layout={ReLayout.springify()}
        className="flex-1"
        style={{ marginLeft: index % COLUMN_COUNT === 0 ? 0 : CARD_GAP }}
      >
        <Swipeable renderRightActions={renderRightActions} overshootRight={false}>
          <RomCard
            game={item}
            status={statusByRomId[item.id]}
            onPress={(game) => abrirRom(game, index)}
            style={{ width: '100%' }}
            index={index}
            testID={`rom-card-${item.id}`}
          />
        </Swipeable>
      </Animated.View>
    );
  }, [statusByRomId, abrirRom, navigation]);

  /**
   * Renderização do footer
   */
  const renderFooter = useCallback(() => {
    if (!loadingMore) return null;
    
    return (
      <Animated.View entering={FadeInDown.duration(300)} className="py-8 items-center">
        <ActivityIndicator size="large" color="#FFD700" />
        <Text className="text-zinc-500 mt-3 text-sm">Carregando mais jogos...</Text>
      </Animated.View>
    );
  }, [loadingMore]);

  /**
   * Renderização do empty state
   */
  const renderEmptyState = useCallback(() => {
    if (loadingInitial) return null;
    
    return (
      <Animated.View entering={FadeInDown.duration(400)} className="py-20 items-center px-6">
        <Text className="text-6xl mb-4">🎮</Text>
        <Text className="text-white text-xl font-bold text-center mb-2">
          {debouncedSearch ? 'Nenhum jogo encontrado' : 'Sua biblioteca está vazia'}
        </Text>
        <Text className="text-zinc-400 text-center">
          {debouncedSearch 
            ? `Tente buscar por outro termo ou verifique se os arquivos estão no dispositivo.`
            : `Adicione ROMs na pasta Documents/DeepEmule/Roms e volte para atualizar.`
          }
        </Text>
        {!debouncedSearch && (
          <TouchableOpacity
            className="mt-6 bg-primary/20 px-6 py-3 rounded-full"
            onPress={() => {
              HapticFeedback.impactMedium();
              navigation.navigate('Configuracoes', { tab: 'biblioteca' });
            }}
          >
            <Text className="text-primary font-semibold">⚙️ Configurar Biblioteca</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    );
  }, [loadingInitial, debouncedSearch, navigation]);

  /**
   * Scroll handler animado
   */
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  /**
   * Viewability config otimizada
   */
  const onViewableItemsChanged = useCallback(({ viewableItems }: ViewableItem) => {
    // Pré-carregar imagens dos cards que estão entrando na viewport
    const itemsToPreload = viewableItems.slice(0, 4).map(item => item.item.capaUrl);
    if (itemsToPreload.length) {
      InteractionManager.runAfterInteractions(() => {
        ImagePreloader.preloadImages(itemsToPreload);
      });
    }
    
    // Analytics: visualizações
    viewableItems.forEach(item => {
      trackEvent('game_impression', {
        gameId: item.item.id,
        gameName: item.item.nome,
        position: item.index,
      });
    });
  }, [trackEvent]);

  const viewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 300,
  }), []);

  // ==================== RENDER PRINCIPAL ====================
  
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ScreenContainer className="p-0 bg-black" edges={['top']}>
        {/* Background gradient blur */}
        <BlurView
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
          blurType="dark"
          blurAmount={5}
          reducedTransparencyFallbackColor="black"
        />
        
        {/* Conteúdo principal */}
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <Animated.FlatList
            ref={flatListRef}
            data={games}
            keyExtractor={(item, index) => `${item.id}_${index}`}
            numColumns={COLUMN_COUNT}
            onScroll={scrollHandler}
            scrollEventThrottle={16}
            onEndReachedThreshold={ON_END_REACHED_THRESHOLD}
            onEndReached={handleLoadMore}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#FFD700"
                colors={['#FFD700', '#FFA500']}
                progressBackgroundColor="#1a1a1a"
              />
            }
            columnWrapperStyle={{ gap: CARD_GAP, paddingHorizontal: 24 }}
            contentContainerStyle={{ 
 gap: CARD_GAP, 
              paddingBottom: 32,
              paddingTop: layoutReady ? 0 : 100,
            }}
            ListHeaderComponent={renderHeader}
            ListFooterComponent={renderFooter}
            ListEmptyComponent={renderEmptyState}
            renderItem={renderRomCard}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            initialNumToRender={6}
            maxToRenderPerBatch={4}
            windowSize={5}
            updateCellsBatchingPeriod={50}
            removeClippedSubviews={Platform.OS === 'android'}
            onLayout={() => setLayoutReady(true)}
            showsVerticalScrollIndicator={false}
            accessibilityLabel="Lista de jogos disponíveis"
          />
        </SafeAreaView>
      </ScreenContainer>
    </GestureHandlerRootView>
  );
}
