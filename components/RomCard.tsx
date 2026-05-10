/**
 * Deep Emule 2026 - Componente de Card para ROMs
 * @module RomCard
 * @description Exibe informações do jogo com animações, suporte a toque e feedback háptico
 * @version 3.0.0
 * 
 * Deep Darkness Studios - Erika Lellis
 * "Where shadows become games"
 */

import React, { memo, useState, useCallback, useRef, useEffect } from 'react';
import {
  ActivityIndicator,
  ViewStyle,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import Animated, { 
  FadeInDown, 
  useAnimatedStyle, 
  useSharedValue, 
  withSpring,
  withTiming,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { ScannedGame } from '@/services/romScanner';
import { RomRuntimeStatus } from '@/hooks/useRoms';
import { StyledImage as Image, StyledText as Text, StyledView as View } from '@/components/styled';
import { Colors, Spacing, StatusColors, Typography } from '@/theme/designSystem';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { triggerHaptic } from '@/utils/haptics';

// ==================== SHARED ELEMENT ====================

let SharedElementView: React.ComponentType<any> | null = null;
try {
  SharedElementView = require('react-native-shared-element').SharedElement;
} catch {
  SharedElementView = null;
}

// ==================== TIPOS ====================

export interface RomCardProps {
  game: ScannedGame;
  status?: RomRuntimeStatus;
  onPress: (game: ScannedGame) => void;
  onLongPress?: (game: ScannedGame) => void;
  onFavoritePress?: (game: ScannedGame, isFavorite: boolean) => void;
  style?: ViewStyle;
  accentColor?: string;
  sharedElementId?: string;
  showFavoriteButton?: boolean;
  showPlayButton?: boolean;
  index?: number;
}

// ==================== FUNÇÕES AUXILIARES ====================

function statusLabel(status?: RomRuntimeStatus, fallbackInstalled = false): string {
  if (!status) return fallbackInstalled ? 'INSTALADO' : 'BAIXAR';
  if (status.status === 'installed') return 'INSTALADO';
  if (status.status === 'extracting') return 'EXTRAINDO...';
  if (status.status === 'downloading') {
    return typeof status.progress === 'number' ? `BAIXANDO ${status.progress}%` : 'BAIXANDO';
  }
  return fallbackInstalled ? 'INSTALADO' : 'BAIXAR';
}

function resolveStatusColor(status?: RomRuntimeStatus, installed?: boolean): string {
  if (!status) {
    return installed ? StatusColors.installed : StatusColors.idle;
  }
  return StatusColors[status.status] ?? StatusColors.idle;
}

function formatFileSize(bytes?: number): string {
  if (!bytes) return 'Desconhecido';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

function getConsoleIcon(consoleName: string): string {
  const consoles: Record<string, string> = {
    'NES': 'videogame-asset',
    'SNES': 'controller-classic',
    'N64': 'gamepad',
    'PS1': 'playstation',
    'PSX': 'playstation',
    'GBA': 'gamepad',
    'GB': 'gamepad',
    'GBC': 'gamepad',
    'MEGA DRIVE': 'gamepad',
    'GENESIS': 'gamepad',
    'MASTER SYSTEM': 'gamepad',
    'NEO GEO': 'gamepad',
  };
  return consoles[consoleName.toUpperCase()] || 'sports-esports';
}

// ==================== COMPONENTE PRINCIPAL ====================

export const RomCard = memo(function RomCard({ 
  game, 
  status, 
  onPress, 
  onLongPress,
  onFavoritePress,
  style, 
  accentColor, 
  sharedElementId,
  showFavoriteButton = true,
  showPlayButton = false,
  index = 0,
}: RomCardProps) {
  const installed = game.isDownloaded || game.source === 'local' || status?.status === 'installed';
  const loading = status?.status === 'downloading' || status?.status === 'extracting';
  const isFavorite = game.favorite || status?.isFavorite || false;
  const [imageError, setImageError] = useState(false);
  const { width } = useWindowDimensions();
  
  // Dimensões responsivas
  const cardWidth = Math.max(140, Math.min(180, Math.floor(width * 0.4)));
  const coverHeight = Math.round(cardWidth * 1.35);
  const resolvedAccent = accentColor ?? Colors.primary;
  
  // Animações
  const pressScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);
  const favoriteScale = useSharedValue(isFavorite ? 1 : 0.8);
  
  // Delay para animação de entrada (baseado no índice)
  const animationDelay = Math.min(index * 50, 400);
  
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));
  
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));
  
  const favoriteStyle = useAnimatedStyle(() => ({
    transform: [{ scale: favoriteScale.value }],
  }));
  
  // Handlers
  const onPressIn = useCallback(() => {
    triggerHaptic('light');
    pressScale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
    glowOpacity.value = withTiming(0.3, { duration: 100 });
  }, []);
  
  const onPressOut = useCallback(() => {
    pressScale.value = withSpring(1, { damping: 15, stiffness: 300 });
    glowOpacity.value = withTiming(0, { duration: 200 });
  }, []);
  
  const handlePress = useCallback(() => {
    triggerHaptic('click');
    onPress(game);
  }, [game, onPress]);
  
  const handleLongPress = useCallback(() => {
    triggerHaptic('heavy');
    onLongPress?.(game);
  }, [game, onLongPress]);
  
  const handleFavoritePress = useCallback(() => {
    triggerHaptic('medium');
    favoriteScale.value = withSpring(isFavorite ? 0.8 : 1.2, { damping: 10, stiffness: 200 });
    setTimeout(() => {
      favoriteScale.value = withSpring(isFavorite ? 0.8 : 1, { damping: 10, stiffness: 200 });
    }, 150);
    onFavoritePress?.(game, !isFavorite);
  }, [game, isFavorite, onFavoritePress, favoriteScale]);
  
  const handleImageError = useCallback(() => {
    setImageError(true);
  }, []);
  
  // Efeito para quando favorito muda
  useEffect(() => {
    favoriteScale.value = withSpring(isFavorite ? 1 : 0.8, { damping: 12, stiffness: 200 });
  }, [isFavorite, favoriteScale]);

  // ==================== RENDER ====================
  
  return (
    <Animated.View
      entering={FadeInDown.duration(400).delay(animationDelay).springify()}
      style={[
        {
          width: cardWidth,
          backgroundColor: Colors.card,
          borderColor: Colors.border,
          borderWidth: 1,
          borderRadius: 20,
          overflow: 'hidden',
          marginBottom: Spacing.md,
        },
        style,
        animatedStyle,
      ]}
    >
      <TouchableOpacity
        disabled={loading}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={handlePress}
        onLongPress={handleLongPress}
        delayLongPress={500}
        activeOpacity={0.95}
        style={{ flex: 1 }}
      >
        {/* Container da Imagem/Capa */}
        <View style={{ height: coverHeight, backgroundColor: Colors.surface, position: 'relative' }}>
          {/* Imagem de Fundo */}
          {sharedElementId && SharedElementView && game.capa && !imageError ? (
            <SharedElementView id={sharedElementId} style={{ flex: 1 }}>
              <Image 
                source={{ uri: game.capa }} 
                style={{ width: '100%', height: '100%' }} 
                resizeMode="cover" 
              />
            </SharedElementView>
          ) : game.capa && !imageError ? (
            <Image 
              source={{ uri: game.capa }} 
              style={{ width: '100%', height: '100%' }} 
              resizeMode="cover"
              onError={handleImageError}
            />
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.md }}>
              {/* Ícone do console */}
              <IconSymbol 
                name={getConsoleIcon(game.console)} 
                size={48} 
                color={resolvedAccent}
              />
              <Text 
                style={{ color: Colors.textMuted, ...Typography.small, marginTop: Spacing.sm, textAlign: 'center' }} 
                numberOfLines={2}
              >
                {game.nome}
              </Text>
            </View>
          )}
          
          {/* Gradiente Sutil no Fundo */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.6)']}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          />
          
          {/* Glow Effect ao Pressionar */}
          <Animated.View
            style={[
              StyleSheet.absoluteFillObject,
              {
                backgroundColor: resolvedAccent,
                opacity: 0,
              },
              glowStyle,
            ]}
            pointerEvents="none"
          />
          
          {/* Botão Favorito (canto superior direito) */}
          {showFavoriteButton && (
            <Animated.View style={[styles.favoriteButton, favoriteStyle]}>
              <TouchableOpacity
                onPress={handleFavoritePress}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <IconSymbol
                  name={isFavorite ? 'favorite' : 'favorite-border'}
                  size={20}
                  color={isFavorite ? '#FFD700' : '#FFFFFF'}
                />
              </TouchableOpacity>
            </Animated.View>
          )}
          
          {/* Badge de Console (canto superior esquerdo) */}
          <View style={styles.consoleBadge}>
            <Text style={styles.consoleBadgeText}>
              {game.console}
            </Text>
          </View>
          
          {/* Badge de Tamanho (canto inferior direito) */}
          {game.tamanhoArquivo && (
            <View style={styles.sizeBadge}>
              <Text style={styles.sizeBadgeText}>
                {formatFileSize(game.tamanhoArquivo)}
              </Text>
            </View>
          )}
        </View>
        
        {/* Informações do Jogo */}
        <View style={{ padding: Spacing.md, gap: Spacing.xs }}>
          {/* Título */}
          <Text 
            style={{ color: Colors.text, ...Typography.body, fontWeight: '700' }} 
            numberOfLines={2}
          >
            {game.nomeLimpo || game.nome}
          </Text>
          
          {/* Status */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
            <View 
              style={[
                styles.statusDot, 
                { backgroundColor: resolveStatusColor(status, installed) }
              ]} 
            />
            <Text 
              style={{ 
                color: resolveStatusColor(status, installed), 
                ...Typography.small, 
                fontWeight: '600',
                textTransform: 'uppercase',
              }}
            >
              {statusLabel(status, installed)}
            </Text>
          </View>
          
          {/* Ano e Publisher */}
          {(game.year || game.publisher) && (
            <Text style={{ color: Colors.textMuted, ...Typography.small }} numberOfLines={1}>
              {game.year && `${game.year}`}
              {game.year && game.publisher && ' • '}
              {game.publisher && game.publisher}
            </Text>
          )}
          
          {/* Progress Bar para Download/Extração */}
          {loading && status?.status === 'downloading' && typeof status.progress === 'number' ? (
            <View style={{ marginTop: Spacing.xs }}>
              <View style={styles.progressBarContainer}>
                <View 
                  style={[
                    styles.progressBarFill,
                    { width: `${status.progress}%`, backgroundColor: resolvedAccent }
                  ]} 
                />
              </View>
              <Text style={{ color: Colors.textMuted, ...Typography.xsmall, marginTop: 4, textAlign: 'right' }}>
                {status.progress}%
              </Text>
            </View>
          ) : loading && status?.status === 'extracting' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginTop: Spacing.xs }}>
              <ActivityIndicator size="small" color={Colors.warning} />
              <Text style={{ color: Colors.textMuted, ...Typography.small }}>
                {status?.message ?? 'Extraindo...'}
              </Text>
            </View>
          ) : null}
          
          {/* Botão Play (opcional) */}
          {showPlayButton && installed && !loading && (
            <TouchableOpacity 
              style={[styles.playButton, { backgroundColor: resolvedAccent }]}
              onPress={handlePress}
              activeOpacity={0.8}
            >
              <IconSymbol name="play-arrow" size={16} color="#000" />
              <Text style={styles.playButtonText}>JOGAR</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

// ==================== ESTILOS ====================

const styles = {
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 6,
  },
  consoleBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  consoleBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  sizeBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  sizeBadgeText: {
    color: '#AAAAAA',
    fontSize: 8,
    fontWeight: '500',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 8,
  },
  playButtonText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '700',
  },
};

// ==================== STYLE SHEET (para TypeScript) ====================

const StyleSheet = require('react-native').StyleSheet;