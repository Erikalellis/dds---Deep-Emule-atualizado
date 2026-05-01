import { Pressable } from 'react-native';
import { triggerHaptic } from '@/utils/haptics';

export function HapticTab(props: any) {
  return (
    <Pressable
      {...props}
      onPress={(e: any) => {
        triggerHaptic('click');

        props?.onPress?.(e);
      }}
    />
  );
}
