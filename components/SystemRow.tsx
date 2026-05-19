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
    <View className="mb-10">
      {/* Header Estilo Xbox */}
      <View className="mb-6 flex-row items-end justify-between px-8">
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleSystemPress}
          className="flex-row items-center"
        >
          <View className="mr-3">
             <Text className="text-3xl">{system.icon}</Text>
          </View>

          <View>
            <Text className="text-white font-black text-xl uppercase tracking-tight italic">
              {system.label}
            </Text>
            <Text className="text-primary font-black text-[10px] uppercase tracking-widest -mt-1">
              {games.length} JOGOS DISPONÍVEIS
            </Text>
          </View>
        </TouchableOpacity>

        {onPressSeeAll && (
          <TouchableOpacity
            onPress={handleSeeAllPress}
            className="pb-1"
            activeOpacity={0.7}
          >
            <Text className="text-zinc-500 font-black text-[10px] uppercase tracking-widest">
              Explorar tudo
            </Text>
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
          paddingHorizontal: 32,
          gap: 16
        }}
        showsHorizontalScrollIndicator={false}
        windowSize={5}
        initialNumToRender={4}
        maxToRenderPerBatch={6}
        updateCellsBatchingPeriod={50}
        removeClippedSubviews={Platform.OS === 'android'}
        decelerationRate="fast"
        snapToInterval={width * 0.4 + 16}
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