import React, { memo } from 'react';
import { ActivityIndicator, ViewStyle, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { ScannedGame } from '@/services/romScanner';
import { RomRuntimeStatus } from '@/hooks/useRoms';
import { StyledImage as Image, StyledText as Text, StyledTouchableOpacity as TouchableOpacity, StyledView as View } from '@/components/styled';
import { Colors, Spacing, StatusColors, Typography } from '@/theme/designSystem';

let SharedElementView: React.ComponentType<any> | null = null;
try {
  SharedElementView = require('react-native-shared-element').SharedElement;
} catch {
  SharedElementView = null;
}

type RomCardProps = {
  game: ScannedGame;
  status?: RomRuntimeStatus;
  onPress: (game: ScannedGame) => void;
  style?: ViewStyle;
  accentColor?: string;
  sharedElementId?: string;
};

function statusLabel(status?: RomRuntimeStatus, fallbackInstalled = false): string {
  if (!status) return fallbackInstalled ? '[INSTALADO]' : '[BAIXAR]';
  if (status.status === 'installed') return '[INSTALADO]';
  if (status.status === 'extracting') return '[EXTRAINDO...]';
  if (status.status === 'downloading') {
    return typeof status.progress === 'number' ? `[BAIXANDO ${status.progress}%]` : '[BAIXANDO]';
  }
  return fallbackInstalled ? '[INSTALADO]' : '[BAIXAR]';
}

function resolveStatusColor(status?: RomRuntimeStatus, installed?: boolean): string {
  if (!status) {
    return installed ? StatusColors.installed : StatusColors.idle;
  }
  return StatusColors[status.status] ?? StatusColors.idle;
}

export const RomCard = memo(function RomCard({ game, status, onPress, style, accentColor, sharedElementId }: RomCardProps) {
  const installed = game.isDownloaded || game.source === 'local' || status?.status === 'installed';
  const loading = status?.status === 'downloading' || status?.status === 'extracting';
  const { width } = useWindowDimensions();
  const cardWidth = Math.max(132, Math.min(168, Math.floor(width * 0.38)));
  const coverHeight = Math.round(cardWidth * 1.3);
  const resolvedAccent = accentColor ?? Colors.primary;
  const pressScale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const onPressIn = () => {
    pressScale.value = withSpring(0.97, { damping: 15, stiffness: 260 });
  };

  const onPressOut = () => {
    pressScale.value = withSpring(1, { damping: 15, stiffness: 260 });
  };

  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      style={[
        {
          width: cardWidth,
          backgroundColor: Colors.card,
          borderColor: Colors.border,
          borderWidth: 1,
          marginRight: Spacing.sm,
          borderRadius: 16,
          overflow: 'hidden',
        },
        style,
        animatedStyle,
      ]}
    >
    <TouchableOpacity
      disabled={loading}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      onPress={() => onPress(game)}
      className="rounded-2xl overflow-hidden"
    >
      <View className="w-full justify-center items-center" style={{ height: coverHeight, backgroundColor: Colors.surface }}>
        {sharedElementId && SharedElementView ? (
          <SharedElementView id={sharedElementId}>
            {game.capa ? (
              <Image source={{ uri: game.capa }} className="w-full h-full" resizeMode="cover" />
            ) : (
              <View className="w-full h-full px-3 justify-center items-center">
                <Text className="font-bold text-center" style={{ color: Colors.textMuted, ...Typography.small }} numberOfLines={3}>{game.nome}</Text>
              </View>
            )}
          </SharedElementView>
        ) : game.capa ? (
          <Image source={{ uri: game.capa }} className="w-full h-full" resizeMode="cover" />
        ) : (
          <View className="w-full h-full px-3 justify-center items-center">
            <Text className="font-bold text-center" style={{ color: Colors.textMuted, ...Typography.small }} numberOfLines={3}>{game.nome}</Text>
          </View>
        )}
      </View>

      <View style={{ padding: Spacing.sm }}>
        <Text style={{ color: Colors.text, ...Typography.body, fontWeight: '700' }} numberOfLines={2}>{game.nome} - {game.plataforma}</Text>
        <Text style={{ color: resolveStatusColor(status, installed), ...Typography.small, marginTop: Spacing.xs, fontWeight: '700' }}>
          {statusLabel(status, installed)}
        </Text>

        {loading ? (
          <View style={{ marginTop: Spacing.sm }}>
            {status?.status === 'downloading' && typeof status.progress === 'number' ? (
              <View className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: Colors.border }}>
                <View className="h-full" style={{ width: `${status.progress}%`, backgroundColor: resolvedAccent }} />
              </View>
            ) : (
              <View className="flex-row items-center">
                <ActivityIndicator size="small" color={Colors.warning} />
                <Text className="ml-2" style={{ color: Colors.textMuted, ...Typography.small }} numberOfLines={1}>
                  {status?.message ?? 'Processando...'}
                </Text>
              </View>
            )}
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
    </Animated.View>
  );
});

