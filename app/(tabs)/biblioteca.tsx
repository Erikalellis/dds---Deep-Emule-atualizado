import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ScreenContainer } from '@/components/screen-container';
import { useRoms } from '@/hooks/useRoms';
import { ScannedGame } from '@/services/romScanner';
import { RomCard } from '@/components/RomCard';
import { RomCardSkeleton } from '@/components/SkeletonLoader';
import { triggerHaptic } from '@/utils/haptics';
import { Colors } from '@/theme/designSystem';
import { obterApresentacaoSistema } from '@/services/systemTaxonomy';

const { width } = Dimensions.get('window');

export default function Biblioteca() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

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

  const numColumns = width > 768 ? 4 : 2;

  const abrirJogo = (game: ScannedGame) => {
    triggerHaptic('click');
    navigation.navigate('DetalhesJogo', { idJogo: game.id, game });
  };

  return (
    <ScreenContainer refreshable onRefresh={refresh}>
      {/* Dynamic Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
           <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
           >
              <Text style={styles.backText}>VOLTAR</Text>
           </TouchableOpacity>
           {sistemaInfo && <Text style={styles.headerIcon}>{sistemaInfo.icon}</Text>}
        </View>

        <Text style={styles.headerSub}>
          {sistemaInfo ? 'PLATAFORMA' : 'COLEÇÃO UNIVERSAL'}
        </Text>
        <Text style={styles.headerTitle}>
          {sistemaInfo ? sistemaInfo.label : 'MEUS JOGOS'}
        </Text>
      </View>

      <FlatList
        data={games}
        numColumns={numColumns}
        key={numColumns}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.primary} />
        }
        onEndReached={() => hasNextPage && void loadMore()}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={loadingInitial ? (
          <View style={styles.loadingContainer}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <View key={i} style={{ width: (width - 64) / numColumns }}>
                <RomCardSkeleton />
              </View>
            ))}
          </View>
        ) : null}
        renderItem={({ item, index }) => (
          <View style={{ width: (width - 64) / numColumns }}>
             <RomCard
                game={item}
                status={statusByRomId[item.id]}
                onPress={abrirJogo}
                index={index}
             />
          </View>
        )}
        ListEmptyComponent={!loadingInitial && (
          <View style={styles.emptyContainer}>
             <Text style={styles.emptyIcon}>🏜️</Text>
             <Text style={styles.emptyText}>NENHUM JOGO ENCONTRADO NESTA ÁREA.</Text>
          </View>
        )}
        ListFooterComponent={loadingMore && (
           <View style={styles.footerLoading}>
              <ActivityIndicator color={Colors.primary} />
           </View>
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 24,
    backgroundColor: '#09090b',
    borderBottomWidth: 1,
    borderBottomColor: '#18181b',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#18181b',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  backText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  headerIcon: {
    fontSize: 32,
    opacity: 0.5,
  },
  headerSub: {
    color: '#52525b',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 3,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    fontStyle: 'italic',
    textTransform: 'uppercase',
  },
  columnWrapper: {
    paddingHorizontal: 24,
    gap: 16,
    marginBottom: 16,
  },
  listContent: {
    paddingTop: 24,
    paddingBottom: 150,
  },
  loadingContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 24,
    gap: 16,
  },
  footerLoading: {
    paddingVertical: 30,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 20,
  },
  emptyText: {
    color: '#52525b',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 2,
  }
});
