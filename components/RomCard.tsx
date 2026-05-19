/**
 * Deep Emule 2026 - Xbox Edition RomCard
 * Enhanced responsiveness and visual polish
 */

import React, { memo, useState, useCallback } from 'react';
import { useWindowDimensions, TouchableOpacity } from 'react-native';
import Animated, { 
  FadeInDown, 
  useAnimatedStyle, 
  useSharedValue, 
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import { ScannedGame } from '@/services/romScanner';
import { RomRuntimeStatus } from '@/hooks/useRoms';
import { StyledImage as Image, StyledText as Text, StyledView as View } from '@/components/styled';
import { Colors } from '@/theme/designSystem';
import { triggerHaptic } from '@/utils/haptics';

export interface RomCardProps {
  game: ScannedGame;
  status?: RomRuntimeStatus;
  onPress: (game: ScannedGame) => void;
  index?: number;
  style?: any;
}

export const RomCard = memo(function RomCard({ 
  game, 
  status, 
  onPress, 
  index = 0,
  style
}: RomCardProps) {
  const { width } = useWindowDimensions();
  const [imageError, setImageError] = useState(false);

  // Dimensions
  const cardWidth = Math.max(140, Math.min(180, Math.floor(width * 0.4)));
  const coverHeight = Math.round(cardWidth * 1.4);

  // Animation Values
  const scale = useSharedValue(1);
  const borderOpacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    borderColor: Colors.primary,
    borderWidth: 3,
    opacity: 1,
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: borderOpacity.value,
  }));

  const handlePressIn = useCallback(() => {
    triggerHaptic('light');
    scale.value = withSpring(1.05, { damping: 10, stiffness: 200 });
    borderOpacity.value = withTiming(1, { duration: 150 });
  }, []);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, { damping: 10, stiffness: 200 });
    borderOpacity.value = withTiming(0, { duration: 150 });
  }, []);

  const handlePress = useCallback(() => {
    triggerHaptic('medium');
    onPress(game);
  }, [game, onPress]);

  const isInstalled = game.isDownloaded || game.source === 'local' || status?.status === 'installed';

  return (
    <Animated.View
      entering={FadeInDown.duration(400).delay(index * 40).springify()}
      style={[
        {
          width: cardWidth,
          backgroundColor: Colors.surface,
          borderRadius: 4,
          overflow: 'hidden',
          marginBottom: 16,
        },
        style,
        animatedStyle,
      ]}
    >
      <TouchableOpacity
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        activeOpacity={1}
        style={{ flex: 1 }}
      >
        <View style={{ height: coverHeight, position: 'relative' }}>
          {game.capa && !imageError ? (
            <Animated.Image
              source={{ uri: game.capa }} 
              style={{ width: '100%', height: '100%' }} 
              resizeMode="cover"
              onError={() => setImageError(true)}
              sharedTransitionTag={`rom.${game.id}.image`}
            />
          ) : (

            <View className="flex-1 items-center justify-center bg-zinc-800">
               <Text className="text-4xl opacity-10">🎮</Text>
            </View>
          )}

          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.9)']}
            style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%' }}
          />

          {/* Xbox Highlight Overlay */}
          <Animated.View
            style={[
              { position: 'absolute', inset: 0, borderWidth: 4, borderColor: Colors.primary },
              overlayStyle
            ]}
            pointerEvents="none"
          />

          {/* Status Label */}
          <View className="absolute top-2 right-2 bg-black/70 px-2 py-1 rounded">
             <Text className="text-white text-[8px] font-black uppercase tracking-widest">
               {status?.status === 'downloading' ? `SINC ${status.progress}%` : isInstalled ? 'PRONTO' : 'CLOUD'}
             </Text>
          </View>
        </View>

        <View className="p-3">
          <Text className="text-white font-black text-xs uppercase" numberOfLines={1}>
            {game.nomeLimpo || game.nome}
          </Text>
          <Text className="text-zinc-500 font-bold text-[9px] uppercase tracking-tighter">
            {game.console}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

export default RomCard;
