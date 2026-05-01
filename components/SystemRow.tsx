import React, { memo, useMemo } from 'react';
import { FlatList, useWindowDimensions } from 'react-native';
import { RomRuntimeStatus } from '@/hooks/useRoms';
import { ScannedGame } from '@/services/romScanner';
import { SystemPresentation } from '@/services/systemTaxonomy';
import { RomCard } from './RomCard';
import { StyledImage as Image, StyledText as Text, StyledView as View, StyledTouchableOpacity as TouchableOpacity } from '@/components/styled';
import { Colors, Spacing, Typography } from '@/theme/designSystem';

type SystemRowProps = {
  system: SystemPresentation;
  games: ScannedGame[];
  statusByRomId: Record<string, RomRuntimeStatus>;
  onPressGame: (game: ScannedGame) => void;
  onPressSeeAll?: (systemId: string) => void;
};

export const SystemRow = memo(function SystemRow({
  system,
  games,
  statusByRomId,
  onPressGame,
  onPressSeeAll,
}: SystemRowProps) {
  const rowData = useMemo(() => games.slice(0, 20), [games]);
  const { width } = useWindowDimensions();
  const horizontalPadding = width < 380 ? Spacing.lg : Spacing.xl;

  return (
    <View className="mb-8">
      <View className="mb-3 flex-row items-center justify-between" style={{ paddingHorizontal: horizontalPadding }}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onPressSeeAll?.(system.id)}
          className="flex-row items-center"
        >
          <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3" style={{ backgroundColor: `${system.color}22`, borderWidth: 1, borderColor: Colors.border }}>
            {system.iconSource ? (
              <Image source={system.iconSource} className="w-6 h-6" resizeMode="contain" />
            ) : (
              <Text className="text-xl" style={{ color: Colors.text }}>{system.icon}</Text>
            )}
          </View>
          <View>
            <Text className="font-black" style={{ color: Colors.text, ...Typography.title }}>{system.label}</Text>
            <Text className="uppercase" style={{ color: Colors.textMuted, ...Typography.small, fontWeight: '700' }}>{games.length} jogos</Text>
          </View>
        </TouchableOpacity>

        {onPressSeeAll ? (
          <TouchableOpacity onPress={() => onPressSeeAll(system.id)} className="px-3 py-2 rounded-full" style={{ borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface }}>
            <Text className="uppercase" style={{ color: Colors.text, ...Typography.small, fontWeight: '700' }}>Ver todos</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        horizontal
        data={rowData}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: horizontalPadding, gap: 12 }}
        showsHorizontalScrollIndicator={false}
        windowSize={5}
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        removeClippedSubviews
        renderItem={({ item }) => (
          <RomCard
            game={item}
            status={statusByRomId[item.id]}
            accentColor={system.color}
            sharedElementId={`rom.${item.id}.image`}
            onPress={onPressGame}
          />
        )}
      />
    </View>
  );
});

