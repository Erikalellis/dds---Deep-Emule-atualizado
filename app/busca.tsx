/**
 * Deep Emule 2026 - Busca de ROMs Adaptive Master
 */

import React, { useMemo, useState, useEffect } from 'react';
import {
  FlatList,
  RefreshControl,
  useWindowDimensions,
  StyleSheet,
  View,
  Text,
  TextInput,
  ActivityIndicator,
  TouchableOpacity,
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

export default function Busca() {
  const navigation = useNavigation<any>();
  const [searchQuery, setSearchQuery] = useState('');
  const { width } = useWindowDimensions();

  const numColumns = useMemo(() => {
    if (width > 1024) return 6;
    if (width > 768) return 4;
    return 2;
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
    <ScreenContainer>
      <View style={styles.container}>
        {/* Header Adaptativo */}
        <View style={styles.header}>
           <View style={styles.headerContent}>
              <Text style={styles.headerSubtitle}>EXPLORAR CATÁLOGO</Text>
              <View style={styles.searchBar}>
                 <Text style={styles.searchIcon}>🔍</Text>
                 <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar jogos, sistemas, anos..."
                    placeholderTextColor="#52525b"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                 />
                 {searchQuery.length > 0 && (
                   <TouchableOpacity onPress={() => setSearchQuery('')}>
                      <Text style={styles.clearIcon}>✕</Text>
                   </TouchableOpacity>
                 )}
              </View>
           </View>
        </View>

        <FlatList
          key={`${numColumns}`}
          data={games}
          numColumns={numColumns}
          columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : null}
          contentContainerStyle={styles.listContent}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Colors.primary} />
          }
          onEndReached={() => hasNextPage && void loadMore()}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            !loadingInitial ? (
              <View style={styles.emptyContainer}>
                 <Text style={styles.emptyIcon}>🏜️</Text>
                 <Text style={styles.emptyText}>NENHUM TESOURO ENCONTRADO NA ÁREA.</Text>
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
              <View style={styles.footerLoading}>
                 <ActivityIndicator color={Colors.primary} size="large" />
              </View>
            ) : null
          }
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
    backgroundColor: 'rgba(24, 24, 27, 0.5)',
    borderBottomWidth: 1,
    borderBottomColor: '#18181b',
  },
  headerContent: {
    maxWidth: 1000,
    alignSelf: 'center',
    width: '100%',
  },
  headerSubtitle: {
    color: Colors.primary,
    fontWeight: '900',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 3,
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#27272a',
    paddingHorizontal: 20,
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 12,
    opacity: 0.5,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 16,
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  clearIcon: {
    color: '#52525b',
    fontSize: 18,
    padding: 4,
  },
  listContent: {
    paddingTop: 24,
    paddingBottom: 120,
    maxWidth: 1400,
    alignSelf: 'center',
    width: '100%',
  },
  columnWrapper: {
    paddingHorizontal: 16,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 72,
    marginBottom: 32,
    opacity: 0.5,
  },
  emptyText: {
    color: '#52525b',
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 2,
    lineHeight: 24,
  },
  footerLoading: {
    py: 48,
  }
});
