import { NativeModules, Platform } from 'react-native';

type NativeVisualEffects = {
  setCrtShaderEnabled?: (enabled: boolean) => void;
  getCrtShaderEnabled?: () => Promise<boolean>;
};

const NativeVisual: NativeVisualEffects | undefined = NativeModules.VisualEffects;

export async function obterCrtShaderHabilitado(): Promise<boolean> {
  if (Platform.OS !== 'android' || !NativeVisual?.getCrtShaderEnabled) {
    return false;
  }

  try {
    return await NativeVisual.getCrtShaderEnabled();
  } catch {
    return false;
  }
}

export function definirCrtShaderHabilitado(enabled: boolean): void {
  if (Platform.OS !== 'android' || !NativeVisual?.setCrtShaderEnabled) {
    return;
  }

  NativeVisual.setCrtShaderEnabled(enabled);
}

