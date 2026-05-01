import { NativeModules, Platform, Vibration } from 'react-native';

export type HapticType = 'click' | 'heavy' | 'success' | 'error';

type NativeHapticModule = {
  vibrate?: (type: HapticType) => void;
};

const NativeHaptic: NativeHapticModule | undefined = NativeModules.HapticFeedback;

const HAPTIC_PATTERNS: Record<HapticType, number | number[]> = {
  click: 12,
  heavy: 32,
  success: [0, 20, 40, 24],
  error: [0, 24, 34, 24],
};

export function triggerHaptic(type: HapticType = 'click'): void {
  if (Platform.OS !== 'android') {
    return;
  }

  if (NativeHaptic?.vibrate) {
    NativeHaptic.vibrate(type);
    return;
  }

  const pattern = HAPTIC_PATTERNS[type] ?? HAPTIC_PATTERNS.click;
  if (Array.isArray(pattern)) {
    Vibration.vibrate(pattern, false);
    return;
  }

  Vibration.vibrate(pattern);
}

