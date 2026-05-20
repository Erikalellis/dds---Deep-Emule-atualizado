import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  Dimensions,
  RefreshControl
} from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRoms } from '@/hooks/useRoms';
import { ScannedGame } from '@/services/romScanner';
import { obterApresentacaoSistema } from '@/services/systemTaxonomy';
import { RomCard } from '@/components/RomCard';
import { RomCardSkeleton } from '@/components/SkeletonLoader';
import { triggerHaptic } from '@/utils/haptics';
import { Colors } from '@/theme/designSystem';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');
const SISTEMAS_GRID = ['nes', 'snes', 'megadrive', 'gba', 'ps1', 'n64', 'gb', 'mastersystem'];

export default function TelaInicial() {
  const navigation = useNavigation<any>();
  const [jogosRecentes, setJogosRecentes] = useState<ScannedGame[]>([]);

  const {
    loadingInitial,
    refreshing,
    statusByRomId,
    refresh,
  } = useRoms('');

  useEffect(() => {
    const carregarRecentes = async () => {
      const recentsRaw = await AsyncStorage.getItem('jogosRecentes');
      if (recentsRaw) {
        try { setJogosRecentes(JSON.parse(recentsRaw).slice(0, 5)); } catch { setJogosRecentes([]); }
      }
    };
    carregarRecentes();
  }, []);

  const irParaBiblioteca = (systemId?: string) => {
    triggerHaptic('medium');
    navigation.navigate('Tabs', { screen: 'Biblioteca', params: { sistema: systemId } });
  };

  const abrirJogo = (game: ScannedGame) => {
    triggerHaptic('click');
    navigation.navigate('DetalhesJogo', { idJogo: game.id, game });
  };

  return (
    <ScreenContainer refreshable onRefresh={refresh}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Xbox Hero Header */}
        <View style={styles.header}>
           <Text style={styles.headerTitleDeep}>DEEP</Text>
           <View style={styles.headerRow}>
              <Text style={styles.headerTitleEmule}>EMULE</Text>
              <View style={styles.badge}>
                 <Text style={styles.badgeText}>v3.5.2 PRO</Text>
              </View>
           </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
           <TouchableOpacity
              onPress={() => irParaBiblioteca()}
              style={styles.mainActionButton}
              activeOpacity={0.7}
           >
              <LinearGradient
                 colors={['#107C10', '#0a4d0a']}
                 style={styles.mainActionGradient}
                 start={{x:0, y:0}} end={{x:1, y:1}}
              >
                 <Text style={styles.mainActionTitle}>BIBLIOTECA</Text>
                 <Text style={styles.mainActionSubtitle}>ACESSAR COLEÇÃO COMPLETA</Text>
              </LinearGradient>
           </TouchableOpacity>

           <TouchableOpacity
              onPress={() => navigation.navigate('Tabs', { screen: 'Configuracoes' })}
              style={styles.settingsButton}
           >
              <Text style={styles.settingsIcon}>⚙️</Text>
           </TouchableOpacity>
        </View>

        {/* Continue Playing */}
        {jogosRecentes.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>CONTINUAR JOGANDO</Text>
            <FlatList
              data={jogosRecentes}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
              renderItem={({ item, index }) => (
                <View style={{ width: 150 }}>
                  <RomCard game={item} status={statusByRomId[item.id]} onPress={abrirJogo} index={index} />
                </View>
              )}
              keyExtractor={(item) => item.id}
            />
          </View>
        )}

        {/* Systems Grid */}
        <View style={styles.section}>
           <Text style={styles.sectionTitle}>PLATAFORMAS</Text>
           <View style={styles.grid}>
              {SISTEMAS_GRID.map((sysId) => {
                const sys = obterApresentacaoSistema(sysId);
                return (
                  <TouchableOpacity
                    key={sysId}
                    onPress={() => irParaBiblioteca(sysId)}
                    style={styles.gridItem}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.gridIcon}>{sys.icon}</Text>
                    <Text style={styles.gridLabel}>{sys.label}</Text>
                    <View style={styles.gridFooter}>
                       <Text style={styles.gridFooterText}>EXPLORAR</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
           </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 30,
  },
  headerTitleDeep: {
    color: '#FFFFFF',
    fontSize: 56,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -2,
    lineHeight: 50,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitleEmule: {
    color: Colors.primary,
    fontSize: 56,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -2,
    lineHeight: 60,
  },
  badge: {
    marginLeft: 15,
    backgroundColor: 'rgba(16, 124, 16, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  badgeText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    gap: 12,
    marginBottom: 40,
  },
  mainActionButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 8,
  },
  mainActionGradient: {
    padding: 20,
    justifyContent: 'center',
  },
  mainActionTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  mainActionSubtitle: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
  },
  settingsButton: {
    width: 70,
    backgroundColor: '#18181b',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272a',
  },
  settingsIcon: {
    fontSize: 24,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    color: '#52525b',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 3,
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  horizontalList: {
    paddingHorizontal: 24,
    gap: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
  },
  gridItem: {
    width: (width - 32) / 2 - 16,
    margin: 8,
    backgroundColor: '#09090b',
    borderRadius: 12,
    padding: 20,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    borderWidth: 1,
    borderColor: '#18181b',
  },
  gridIcon: {
    fontSize: 32,
    marginBottom: 12,
  },
  gridLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    fontStyle: 'italic',
    textTransform: 'uppercase',
  },
  gridFooter: {
    marginTop: 8,
  },
  gridFooterText: {
    color: Colors.primary,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 2,
  }
});
