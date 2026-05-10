/**
 * Deep Emule 2026 - Componente de Linha de Sistema (Console)
 * @module SystemRow
 * @description Exibe uma linha horizontal de jogos por console com animações e suporte a gestos
 * @version 3.0.0
 *
 * Deep Darkness Studios - Erika Lellis
 * "Where shadows become games"
 */

import React, { memo, useMemo, useRef, useCallback } from 'react';
import {
  FlatList,
  useWindowDimensions,
  Animated,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { RomRuntimeStatus } from '@/hooks/useRoms';
import { ScannedGame } from '@/services/romScanner';
import { SystemPresentation } from '@/services/systemTaxonomy';
import { RomCard } from './RomCard';
import {
  StyledImage as Image,
  StyledText as Text,
  StyledView as View,
  StyledTouchableOpacity as TouchableOpacity
} from '@/components/styled';
import { Colors, Spacing, Typography } from '@/theme/designSystem';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { triggerHaptic } from '@/utils/haptics';
import { Platform } from 'react-native';

// ==================== TIPOS ====================

type SystemRowProps = {
  system: SystemPresentation;
  games: ScannedGame[];
  statusByRomId: Record<string, RomRuntimeStatus>;
  onPressGame: (game: ScannedGame) => void;
  onPressSeeAll?: (systemId: string) => void;
  onGameLongPress?: (game: ScannedGame) => void;
  onFavoritePress?: (game: ScannedGame, isFavorite: boolean) => void;
  showFavoriteButton?: boolean;
  maxItems?: number;
  scrollPosition?: 'start' | 'center' | 'end';
  disableAutoScroll?: boolean;
};

// ==================== COMPONENTE PRINCIPAL ====================

export const SystemRow = memo(function SystemRow({
  system,
  games,
  statusByRomId,
  onPressGame,
  onPressSeeAll,
  onGameLongPress,
  onFavoritePress,
  showFavoriteButton = true,
  maxItems = 20,
  scrollPosition = 'start',
  disableAutoScroll = false,
}: SystemRowProps) {
  const rowData = useMemo(() => games.slice(0, maxItems), [games, maxItems]);
  const flatListRef = useRef<FlatList>(null);
  const { width } = useWindowDimensions();
  const horizontalPadding = width < 380 ? Spacing.lg : Spacing.xl;
  const scrollAnim = useRef(new Animated.Value(0)).current;

  // Cores do sistema
  const primaryColor = system.color || Colors.primary;
  const surfaceColor = `${primaryColor}22`;
  const borderColor = `${primaryColor}40`;

  // Scroll suave para posição específica
  const scrollToPosition = useCallback((position: 'start' | 'center' | 'end') => {
    if (!flatListRef.current || disableAutoScroll) return;

    let offset = 0;
    if (position === 'center') offset = (width - horizontalPadding * 2) / 2;
    if (position === 'end') offset = width;

    flatListRef.current.scrollToOffset({ offset, animated: true });
  }, [width, horizontalPadding, disableAutoScroll]);

  // Efeito para scroll automático
  React.useEffect(() => {
    if (!disableAutoScroll && scrollPosition !== 'start') {
      const timer = setTimeout(() => scrollToPosition(scrollPosition), 100);
      return () => clearTimeout(timer);
    }
  }, [scrollPosition, disableAutoScroll, scrollToPosition]);

  // Handlers
  const handleSeeAllPress = useCallback(() => {
    triggerHaptic('light');
    onPressSeeAll?.(system.id);
  }, [onPressSeeAll, system.id]);

  const handleSystemPress = useCallback(() => {
    triggerHaptic('medium');
    onPressSeeAll?.(system.id);
  }, [onPressSeeAll, system.id]);

  const handleGamePress = useCallback((game: ScannedGame) => {
    onPressGame(game);
  }, [onPressGame]);

  const handleGameLongPress = useCallback((game: ScannedGame) => {
    triggerHaptic('heavy');
    onGameLongPress?.(game);
  }, [onGameLongPress]);

  const handleFavoritePress = useCallback((game: ScannedGame, isFavorite: boolean) => {
    onFavoritePress?.(game, isFavorite);
  }, [onFavoritePress]);

  // Lista vazia
  if (rowData.length === 0) return null;

  return (
    <View className="mb-8">
      {/* Header com título e botão */}
      <View className="mb-4 flex-row items-center justify-between" style={{ paddingHorizontal: horizontalPadding }}>
        {/* Ícone e título do sistema */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleSystemPress}
          className="flex-row items-center"
        >
          <View
            className="w-12 h-12 rounded-2xl items-center justify-center mr-3 overflow-hidden"
            style={{
              backgroundColor: surfaceColor,
              borderWidth: 1,
              borderColor: borderColor,
            }}
          >
            <LinearGradient
              colors={[primaryColor, primaryColor + '80']}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
            {system.iconSource ? (
              <Image source={system.iconSource} className="w-6 h-6 z-10" resizeMode="contain" />
            ) : (
              <Text className="text-xl z-10" style={{ color: Colors.text }}>{system.icon}</Text>
            )}
          </View>

          <View>
            <Text className="font-black" style={{ color: Colors.text, ...Typography.title }}>
              {system.label}
            </Text>
            <View className="flex-row items-center gap-2">
              <Text className="uppercase" style={{ color: Colors.textMuted, ...Typography.small, fontWeight: '700' }}>
                {games.length} jogo{games.length !== 1 ? 's' : ''}
              </Text>
              {games.length > maxItems && (
                <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: surfaceColor }}>
                  <Text className="text-[8px] font-bold uppercase" style={{ color: primaryColor }}>
                    +{games.length - maxItems}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>

        {/* Botão Ver todos */}
        {onPressSeeAll && (
          <TouchableOpacity
            onPress={handleSeeAllPress}
            className="px-4 py-2 rounded-full flex-row items-center gap-2"
            style={{
              borderWidth: 1,
              borderColor: borderColor,
              backgroundColor: surfaceColor
            }}
            activeOpacity={0.7}
          >
            <Text className="uppercase" style={{ color: primaryColor, ...Typography.small, fontWeight: '700' }}>
              Ver todos
            </Text>
            <IconSymbol name="arrow-forward" size={14} color={primaryColor} />
          </TouchableOpacity>
        )}
      </View>

      {/* Lista horizontal de jogos */}
      <FlatList
        ref={flatListRef}
        horizontal
        data={rowData}
        keyExtractor={(item, index) => `${item.id}_${index}`}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          gap: Spacing.md
        }}
        showsHorizontalScrollIndicator={false}
        windowSize={5}
        initialNumToRender={4}
        maxToRenderPerBatch={6}
        updateCellsBatchingPeriod={50}
        removeClippedSubviews={Platform.OS === 'android'}
        decelerationRate="fast"
        snapToInterval={width * 0.4 + Spacing.md}
        snapToAlignment="start"
        renderItem={({ item, index }) => (
          <RomCard
            game={item}
            status={statusByRomId[item.id]}
            accentColor={primaryColor}
            sharedElementId={`rom.${item.id}.image`}
            onPress={handleGamePress}
            onLongPress={handleGameLongPress}
            onFavoritePress={handleFavoritePress}
            showFavoriteButton={showFavoriteButton}
            index={index}
          />
        )}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollAnim } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      />

      {/* Gradiente de fade nas bordas (efeito visual) */}
      {rowData.length > 3 && (
        <>
          <LinearGradient
            colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.8)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              position: 'absolute',
              right: 0,
              top: 60,
              bottom: 0,
              width: 40,
              pointerEvents: 'none',
            }}
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              position: 'absolute',
              left: 0,
              top: 60,
              bottom: 0,
              width: 40,
              pointerEvents: 'none',
            }}
          />
        </>
      )}
    </View>
  );
});

// ==================== VARIANTE COMPACTA ====================

type CompactSystemRowProps = Omit<SystemRowProps, 'maxItems' | 'showFavoriteButton'> & {
  visibleItems?: number;
};

export const CompactSystemRow = memo(function CompactSystemRow({
  visibleItems = 3,
  ...props
}: CompactSystemRowProps) {
  return (
    <SystemRow
      {...props}
      maxItems={visibleItems}
      showFavoriteButton={false}
    />
  );
});

// ==================== VARIANTE COM DESTAQUE ====================

type HighlightSystemRowProps = SystemRowProps & {
  highlightColor?: string;
  gradientColors?: string[];
};

export const HighlightSystemRow = memo(function HighlightSystemRow({
  highlightColor = Colors.primary,
  gradientColors = [Colors.primary, Colors.secondary],
  ...props
}: HighlightSystemRowProps) {
  return (
    <View className="mb-8 mx-4 rounded-2xl overflow-hidden" style={{ backgroundColor: `${highlightColor}10` }}>
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: 0.05,
        }}
      />
      <SystemRow
        {...props}
        maxItems={6}
      />
    </View>
  );
});

export default SystemRow;