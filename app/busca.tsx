/**
 * Deep Emule 2026 - Busca de ROMs Adaptive Master
 */

import React, { useCallback, useMemo, useState, useEffect, useRef } from 'react';
import {
  FlatList,
  RefreshControl,
  useWindowDimensions,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Animated, {
  FadeInDown,
} from 'react-native-reanimated';
import { useRoms } from '@/hooks/useRoms';
import { RomCard } from '@/components/RomCard';
import { ScannedGame } from '@/services/romScanner';
import { ScreenContainer } from '@/components/screen-container';
import { triggerHaptic } from '@/utils/haptics';
import { Colors } from '@/theme/designSystem';

import {
  StyledView as View,
  StyledText as Text,
  StyledTextInput as TextInput,
  StyledActivityIndicator as ActivityIndicator,
  StyledTouchableOpacity as TouchableOpacity,
} from '@/components/styled';

export default function Busca() {
  const navigation = useNavigation<any>();
  const [searchQuery, setSearchQuery] = useState('');
  const { width } = useWindowDimensions();

  // Cálculo de colunas auto-adaptável (Mobile vs Tablet)
  const numColumns = useMemo(() => {
    if (width > 1024) return 6; // Tablet Landscape / TV
    if (width > 768) return 4;  // Tablet Portrait
    return 2;                   // Celular
  }, [width]);

  const {
    games,
    setSearch,
    statusByRomId,
    loadingInitial,
    loadingMore,
    refreshing,
    hasNextPage,
    loadMore,
    refresh,
  } = useRoms('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchQuery);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, setSearch]);

  const abrirJogo = (game: ScannedGame) => {
    triggerHaptic('click');
    navigation.navigate('DetalhesJogo', { idJogo: game.id, game });
  };

  return (
    <ScreenContainer className="p-0 bg-black">
      {/* Header Adaptativo */}
      <View className="px-6 pt-16 pb-6 bg-zinc-900/50 border-b border-zinc-800">
         <View className="max-w-5xl self-center w-full">
            <Text className="text-primary font-black text-[10px] uppercase tracking-widest mb-4">Explorar Catálogo</Text>
            <View className="flex-row items-center bg-black/40 rounded-xl border border-zinc-800 px-5">
               <Text className="text-zinc-600 text-lg mr-3">🔍</Text>
               <TextInput
                  className="flex-1 py-5 text-white font-bold text-base"
                  placeholder="Buscar jogos, sistemas, anos..."
                  placeholderTextColor="#52525b"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
               />
            </View>
         </View>
      </View>

      <FlatList
        key={`${numColumns}`} // Forçar re-render ao mudar colunas
        data={games}
        numColumns={numColumns}
        columnWrapperStyle={numColumns > 1 ? { paddingHorizontal: 16, gap: 16 } : null}
        contentContainerStyle={{ paddingTop: 24, paddingBottom: 120, alignSelf: 'center', width: '100%', maxWidth: 1400 }}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Colors.primary} />
        }
        onEndReached={() => hasNextPage && void loadMore()}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          !loadingInitial ? (
            <View className="flex-1 items-center justify-center pt-40 px-10">
               <Text className="text-zinc-600 text-7xl mb-8">🏜️</Text>
               <Text className="text-zinc-500 font-black text-center uppercase tracking-[0.2em]">Nenhum tesouro encontrado na área.</Text>
            </View>
          ) : null
        }
        renderItem={({ item, index }) => (
          <Animated.View
            entering={FadeInDown.delay((index % numColumns) * 100).duration(500)}
            style={{ width: `${100 / numColumns}%`, padding: 8 }}
          >
             <RomCard game={item} status={statusByRomId[item.id]} onPress={abrirJogo} index={index} />
          </Animated.View>
        )}
        ListFooterComponent={
          loadingMore ? (
            <View className="py-12">
               <ActivityIndicator color={Colors.primary} size="large" />
            </View>
          ) : null
        }
      />
    </ScreenContainer>
  );
}
