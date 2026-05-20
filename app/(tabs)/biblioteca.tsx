/**
 * Deep Emule 2026 - Biblioteca Adaptativa
 */

import React, { useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  useWindowDimensions
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ScreenContainer } from '@/components/screen-container';
import { useRoms } from '@/hooks/useRoms';
import { ScannedGame } from '@/services/romScanner';
import { RomCard } from '@/components/RomCard';
import { RomCardSkeleton } from '@/components/SkeletonLoader';
import { triggerHaptic } from '@/utils/haptics';
import { Colors } from '@/theme/designSystem';
import { normalizarIdSistema, obterApresentacaoSistema } from '@/services/systemTaxonomy';

import {
  StyledView as View,
  StyledText as Text,
  StyledTouchableOpacity as TouchableOpacity,
} from '@/components/styled';

export default function Biblioteca() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { width } = useWindowDimensions();

  const sistemaFiltro = route.params?.sistema;
  const sistemaInfo = sistemaFiltro ? obterApresentacaoSistema(sistemaFiltro) : null;

  const {
    games,
    statusByRomId,
    loadingInitial,
    loadingMore,
    refreshing,
    hasNextPage,
    loadMore,
    refresh,
  } = useRoms(sistemaFiltro || '');

  // Adaptabilidade de Grid
  const numColumns = useMemo(() => {
    if (width > 1200) return 6;
    if (width > 800) return 4;
    return 3; // 3 colunas no mobile para aproveitar melhor o espaço na biblioteca
  }, [width]);

  const abrirJogo = (game: ScannedGame) => {
    triggerHaptic('click');
    navigation.navigate('DetalhesJogo', { idJogo: game.id, game });
  };

  return (
    <ScreenContainer className="p-0 bg-black">
      {/* Header com Identidade Visual do Sistema */}
      <View className="px-6 pt-16 pb-8 bg-zinc-900/40">
        <View className="flex-row justify-between items-end">
           <View>
              <Text className="text-zinc-500 font-black text-[10px] uppercase tracking-widest mb-1">
                {sistemaInfo ? 'Plataforma' : 'Coleção'}
              </Text>
              <Text className="text-white font-black text-4xl italic tracking-tighter uppercase">
                {sistemaInfo ? sistemaInfo.label : 'Meus Jogos'}
              </Text>
           </View>
           {sistemaInfo && <Text className="text-5xl opacity-40">{sistemaInfo.icon}</Text>}
        </View>
      </View>

      <FlatList
        key={`${numColumns}`}
        data={games}
        numColumns={numColumns}
        columnWrapperStyle={{ paddingHorizontal: 12 }}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 120 }}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Colors.primary} />
        }
        onEndReached={() => hasNextPage && void loadMore()}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={loadingInitial ? (
          <View className="flex-row flex-wrap px-3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
              <View key={i} style={{ width: `${100 / numColumns}%`, padding: 6 }}>
                <RomCardSkeleton />
              </View>
            ))}
          </View>
        ) : null}
        renderItem={({ item, index }) => (
          <View style={{ width: `${100 / numColumns}%`, padding: 6 }}>
             <RomCard
                game={item}
                status={statusByRomId[item.id]}
                onPress={abrirJogo}
                index={index}
             />
          </View>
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
