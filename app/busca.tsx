/**
 * Deep Emule 2026 - Busca de ROMs Elite
 */

import React, { useCallback, useMemo, useState, useEffect, useRef } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  Platform,
  ViewToken,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Animated, {
  useSharedValue,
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
      <View className="px-8 pt-16 pb-6 bg-zinc-900/50 border-b border-zinc-800">
         <Text className="text-primary font-black text-[10px] uppercase tracking-widest mb-4">Explorar Catálogo</Text>
         <View className="flex-row items-center bg-black/40 rounded-lg border border-zinc-800 px-4">
            <Text className="text-zinc-600 mr-2">🔍</Text>
            <TextInput
               className="flex-1 py-4 text-white font-bold"
               placeholder="Buscar jogos, sistemas..."
               placeholderTextColor="#52525b"
               value={searchQuery}
               onChangeText={setSearchQuery}
            />
         </View>
      </View>

      <FlatList
        data={games}
        numColumns={2}
        columnWrapperStyle={{ paddingHorizontal: 24, gap: 16 }}
        contentContainerStyle={{ paddingTop: 20, paddingBottom: 100 }}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Colors.primary} />
        }
        onEndReached={() => hasNextPage && void loadMore()}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          !loadingInitial ? (
            <View className="flex-1 items-center justify-center pt-40 px-10">
               <Text className="text-zinc-600 text-6xl mb-6">🏜️</Text>
               <Text className="text-zinc-500 font-black text-center uppercase tracking-widest">Nenhum tesouro encontrado.</Text>
            </View>
          ) : null
        }
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 50).duration(400)} className="w-[48%] mb-6">
             <RomCard game={item} status={statusByRomId[item.id]} onPress={abrirJogo} index={index} />
          </Animated.View>
        )}
        ListFooterComponent={
          loadingMore ? (
            <View className="py-10">
               <ActivityIndicator color={Colors.primary} />
            </View>
          ) : null
        }
      />
    </ScreenContainer>
  );
}
