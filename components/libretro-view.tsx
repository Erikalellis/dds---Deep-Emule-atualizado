import React, { useRef, forwardRef, useImperativeHandle } from 'react';
import { View, ViewStyle, requireNativeComponent, Platform, NativeModules } from 'react-native';

const { EmuladorLibretro } = NativeModules;
const NativeLibretroView = requireNativeComponent<any>('LibretroView');

export interface LibretroViewRef {
  saveState(slot: number): Promise<boolean>;
  loadState(slot: number): Promise<boolean>;
  setCore(coreId: string): void;
  setRom(romPath: string): void;
}

interface LibretroViewProps {
  romPath: string;
  coreId: string;
  onReady?: () => void;
  onError?: (error: Error) => void;
  style?: ViewStyle;
  showControls?: boolean;
  controlsOpacity?: number;
}

/**
 * LibretroView - Ponte Definitiva para o Motor JNI
 * Renderiza a SurfaceView nativa do Android onde o emulador desenha os frames.
 */
export const LibretroView = forwardRef<LibretroViewRef, LibretroViewProps>(
  ({ romPath, coreId, style }, ref) => {

    useImperativeHandle(ref, () => ({
      saveState: async (slot: number) => {
        try {
          return await EmuladorLibretro.salvarEstado(slot);
        } catch (e) {
          console.error("Erro ao salvar estado via View:", e);
          return false;
        }
      },
      loadState: async (slot: number) => {
        try {
          return await EmuladorLibretro.carregarEstado(slot);
        } catch (e) {
          console.error("Erro ao carregar estado via View:", e);
          return false;
        }
      },
      setCore: (id: string) => {
        // O Core é passado via prop, mas podemos expor métodos se necessário
      },
      setRom: (path: string) => {
        // A ROM é passada via prop
      },
    }));

    if (Platform.OS !== 'android') {
        return <View style={[{ flex: 1, backgroundColor: '#111' }, style]} />;
    }

    return (
      <NativeLibretroView
        style={[{ flex: 1, backgroundColor: '#000' }, style]}
        romPath={romPath}
        coreId={coreId}
      />
    );
  }
);

LibretroView.displayName = 'LibretroView';
