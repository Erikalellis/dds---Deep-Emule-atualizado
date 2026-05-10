import { Pressable } from 'react-native';
import { triggerHaptic, HapticType } from '@/utils/haptics';

interface HapticTabProps {
  onPress?: () => void;
  onLongPress?: () => void;
  active?: boolean;
  children?: React.ReactNode;
  hapticType?: HapticType;
  disabled?: boolean;
  style?: any;
}

export function HapticTab({
  onPress,
  onLongPress,
  active,
  children,
  hapticType = 'click',
  disabled = false,
  style,
  ...props
}: HapticTabProps) {
  return (
    <Pressable
      {...props}
      style={({ pressed }) => [
        style,
        pressed && { opacity: 0.7 },
        active && { borderBottomWidth: 2, borderBottomColor: '#00F0FF' },
      ]}
      disabled={disabled}
      onPress={(e) => {
        if (!disabled) {
          triggerHaptic(hapticType);
          onPress?.(e as any);
        }
      }}
      onLongPress={onLongPress}
    >
      {children}
    </Pressable>
  );
}