import { useNavigation, useRoute } from '@react-navigation/native';
import { appStateService } from '@/services/appStateService';
import { ScannedGame } from '@/services/romScanner';
import { ScreenContainer } from "@/components/screen-container";
import { useMemo, useState, useEffect } from 'react';
import { inferirNucleoPorExtensao } from '@/lib/libretro-emulador';
import { useRoms } from '@/hooks/useRoms';
import { triggerHaptic } from '@/utils/haptics';
import { Colors } from '@/theme/designSystem';
import LinearGradient from 'react-native-linear-gradient';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  Dimensions,
  Platform,
  StatusBar
} from 'react-native';

const { width, height } = Dimensions.get('window');

export default function DetalhesJogo() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { ensureRomReady } = useRoms('');

  const gameFromRoute = route.params?.game as ScannedGame | undefined;

  const jogo = useMemo(() => {
    if (gameFromRoute) {
      return {
        id: gameFromRoute.id,
        titulo: gameFromRoute.nome,
        sistema: gameFromRoute.plataforma,
        desenvolvedora: gameFromRoute.publisher || 'N/A',
        ano: gameFromRoute.year || 'N/A',
        descricao: gameFromRoute.descricao || 'Nenhuma informação adicional disponível para este título clássico.',
        capa: gameFromRoute.capa || '',
        nucleo: inferirNucleoPorExtensao(gameFromRoute.localPath ?? gameFromRoute.caminhoArquivo),
        romPath: gameFromRoute.localPath ?? gameFromRoute.caminhoArquivo,
        originalGame: gameFromRoute,
      };
    }
    return null;
  }, [gameFromRoute]);

  const [favorito, setFavorito] = useState(false);
  const [iniciando, setIniciando] = useState(false);

  const manipularJogar = async () => {
    try {
      if (iniciando || !jogo) return;
      setIniciando(true);
      triggerHaptic('click');

      if (jogo.originalGame) {
        await appStateService.addRecentlyPlayed(jogo.originalGame);
      }

      const finalPath = jogo.originalGame
        ? (await ensureRomReady(jogo.originalGame)).localPath ?? jogo.originalGame.caminhoArquivo
        : jogo.romPath;

      navigation.navigate('emulador', {
        idJogo: jogo.id,
        titulo: jogo.titulo,
        romPath: finalPath,
        coreId: jogo.nucleo,
        game: jogo.originalGame
      });

    } catch (erro) {
      triggerHaptic('error');
      console.error("Erro ao iniciar jogo:", erro);
    } finally {
      setIniciando(false);
    }
  };

  if (!jogo) return <View style={{ flex: 1, backgroundColor: '#000' }} />;

  return (
    <ScreenContainer>
      <StatusBar hidden />
      <View style={styles.container}>
        {/* Camada de Fundo - Imagem Borrada */}
        <View style={styles.backgroundContainer}>
           {jogo.capa ? (
             <Image
                source={{ uri: jogo.capa }}
                style={styles.backgroundImage}
                blurRadius={Platform.OS === 'ios' ? 20 : 10}
             />
           ) : (
             <View style={{ flex: 1, backgroundColor: '#111' }} />
           )}
           <LinearGradient
              colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.8)', '#000000']}
              style={StyleSheet.absoluteFill}
           />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header Action */}
          <View style={styles.header}>
             <TouchableOpacity
                onPress={() => { triggerHaptic('light'); navigation.goBack(); }}
                style={styles.backButton}
             >
                <Text style={styles.backText}>VOLTAR</Text>
             </TouchableOpacity>
          </View>

          {/* Top Section: Cover & Title */}
          <View style={styles.mainInfo}>
             <View style={styles.coverContainer}>
                {jogo.capa ? (
                  <Image source={{ uri: jogo.capa }} style={styles.cover} resizeMode="cover" />
                ) : (
                  <View style={styles.coverPlaceholder}>
                    <Text style={{ fontSize: 40 }}>🎮</Text>
                  </View>
                )}
             </View>

             <View style={styles.titleInfo}>
                <Text style={styles.title} numberOfLines={2}>{jogo.titulo}</Text>
                <View style={styles.metaRow}>
                   <View style={styles.systemBadge}>
                      <Text style={styles.systemText}>{jogo.sistema}</Text>
                   </View>
                   <Text style={styles.yearText}>{jogo.ano}</Text>
                </View>
             </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionRow}>
             <TouchableOpacity
                disabled={iniciando}
                onPress={manipularJogar}
                style={styles.playButton}
                activeOpacity={0.8}
             >
                <Text style={styles.playButtonText}>
                  {iniciando ? 'CARREGANDO...' : 'INICIAR JOGO'}
                </Text>
             </TouchableOpacity>

             <View style={styles.secondaryActions}>
                <TouchableOpacity
                  onPress={() => { setFavorito(!favorito); triggerHaptic('medium'); }}
                  style={[styles.smallAction, favorito && { borderColor: Colors.primary }]}
                >
                   <Text style={styles.smallActionText}>
                     {favorito ? '★ FAVORITO' : '☆ FAVORITAR'}
                   </Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.smallAction}>
                   <Text style={{ color: '#FFF', fontSize: 16 }}>⚙️</Text>
                </TouchableOpacity>
             </View>
          </View>

          {/* Description Blade */}
          <View style={styles.descriptionBlade}>
             <Text style={styles.sectionHeader}>SOBRE O JOGO</Text>
             <View style={styles.infoCard}>
                <Text style={styles.descriptionText}>{jogo.descricao}</Text>

                <View style={styles.statsGrid}>
                   <View style={styles.statItem}>
                      <Text style={styles.statLabel}>PUBLISHER</Text>
                      <Text style={styles.statValue}>{jogo.desenvolvedora}</Text>
                   </View>
                   <View style={styles.statItem}>
                      <Text style={styles.statLabel}>MOTOR JNI</Text>
                      <Text style={styles.statValue} numberOfLines={1}>{jogo.nucleo}</Text>
                   </View>
                </View>
             </View>
          </View>

          <View style={{ height: 60 }} />
        </ScrollView>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  backgroundContainer: {
    ...StyleSheet.absoluteFillObject,
    height: height * 0.6,
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
    opacity: 0.5,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 20,
  },
  backButton: {
    width: 100,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  backText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
  },
  mainInfo: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    alignItems: 'flex-end',
    marginTop: 20,
  },
  coverContainer: {
    width: 150,
    height: 220,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    elevation: 20,
    backgroundColor: '#111',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleInfo: {
    flex: 1,
    marginLeft: 20,
    paddingBottom: 10,
  },
  title: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '900',
    textTransform: 'uppercase',
    fontStyle: 'italic',
    lineHeight: 32,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  systemBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  systemText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '900',
  },
  yearText: {
    color: '#888',
    marginLeft: 12,
    fontSize: 12,
    fontWeight: 'bold',
  },
  actionRow: {
    paddingHorizontal: 24,
    marginTop: 30,
  },
  playButton: {
    backgroundColor: Colors.primary,
    height: 60,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
  },
  playButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 4,
    fontStyle: 'italic',
  },
  secondaryActions: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 12,
  },
  smallAction: {
    flex: 1,
    height: 48,
    backgroundColor: '#18181b',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallActionText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  descriptionBlade: {
    paddingHorizontal: 24,
    marginTop: 40,
  },
  sectionHeader: {
    color: '#52525b',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 3,
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: 'rgba(24, 24, 27, 0.5)',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  descriptionText: {
    color: '#d4d4d8',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },
  statsGrid: {
    marginTop: 24,
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#27272a',
    paddingTop: 20,
    gap: 30,
  },
  statItem: {
    flex: 1,
  },
  statLabel: {
    color: '#52525b',
    fontSize: 9,
    fontWeight: '900',
    marginBottom: 4,
  },
  statValue: {
    color: '#a1a1aa',
    fontSize: 11,
    fontWeight: 'bold',
  }
});
