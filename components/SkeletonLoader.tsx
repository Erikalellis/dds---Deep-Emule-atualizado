import React, { useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing
} from 'react-native-reanimated';
import { StyledView as View } from './styled';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  className?: string;
  style?: any;
}

export const Skeleton = ({
  width = '100%',
  height = 20,
  borderRadius = 4,
  className = "",
  style
}: SkeletonProps) => {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.1, { duration: 800, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.3, { duration: 800, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#27272a' // zinc-800
        },
        style,
        animatedStyle
      ]}
      className={className}
    />
  );
};

export const RomCardSkeleton = () => {
  return (
    <View className="mb-4 mr-4" style={{ width: 140 }}>
      <Skeleton height={200} borderRadius={8} className="mb-3" />
      <Skeleton height={14} width="80%" borderRadius={4} className="mb-2" />
      <Skeleton height={10} width="40%" borderRadius={4} />
    </View>
  );
};

export const SystemBladeSkeleton = () => {
  return (
    <View className="flex-row gap-4 px-8 mb-8">
      {[1, 2, 3].map(i => (
        <Skeleton key={i} width={120} height={160} borderRadius={12} />
      ))}
    </View>
  );
};
