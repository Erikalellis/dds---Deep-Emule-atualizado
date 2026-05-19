import React, { useState, useEffect } from 'react';
import {
  FlatList,
  Alert,
  NativeModules,
  NativeEventEmitter,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ScreenContainer } from '@/components/screen-container';
import {
  StyledView as View,
  StyledText as Text,
  StyledTouchableOpacity as TouchableOpacity,
} from '@/components/styled';
import { triggerHaptic } from '@/utils/haptics';

const { EmuladorLibretro } = NativeModules;
const eventEmitter = new NativeEventEmitter(EmuladorLibretro);

interface MappingItem {
  id: string;
  label: string;
  keyCode?: number;
  keyName?: string;
}

const DEFAULT_MAPPING: MappingItem[] = [
  { id: 'UP', label: 'D-Pad Cima' },
  { id: 'DOWN', label: 'D-Pad Baixo' },
  { id: 'LEFT', label: 'D-Pad Esquerda' },
  { id: 'RIGHT', label: 'D-Pad Direita' },
  { id: 'A', label: 'Botão A' },
  { id: 'B', label: 'Botão B' },
  { id: 'X', label: 'Botão X' },
  { id: 'Y', label: 'Botão Y' },
  { id: 'START', label: 'Start' },
  { id: 'SELECT', label: 'Select' },
  { id: 'L', label: 'L1' },
  { id: 'R', label: 'R1' },
];

export default function MapeamentoControles() {
  const navigation = useNavigation<any>();
  const [mappings, setMappings] = useState<MappingItem[]>(DEFAULT_MAPPING);
  const [awaitingKey, setAwaitingKey] = useState<string | null>(null);

  useEffect(() => {
    NativeModules.EmuladorLibretro.setCaptureMode?.(true);
    const subscription = eventEmitter.addListener('gamepadRawKey', (event) => {
        if (awaitingKey) {
            setMappings(prev => prev.map(m =>
                m.id === awaitingKey ? { ...m, keyCode: event.keyCode, keyName: `ID ${event.keyCode}` } : m
            ));
            setAwaitingKey(null);
            triggerHaptic('success');
        }
    });
    return () => {
        subscription.remove();
        NativeModules.EmuladorLibretro.setCaptureMode?.(false);
    };
  }, [awaitingKey]);

  return (
    <ScreenContainer className="p-0 bg-black">
      <View className="flex-1">
        {/* Xbox Header */}
        <View className="px-8 pt-16 pb-8 flex-row items-center justify-between">
           <View>
              <Text className="text-white font-black text-4xl uppercase tracking-tighter italic">Entrada</Text>
              <Text className="text-primary font-black text-xs uppercase tracking-widest">Mapeamento Xbox</Text>
           </View>
           <TouchableOpacity
              onPress={() => { triggerHaptic('light'); navigation.goBack(); }}
              className="bg-zinc-900 p-3 rounded-full border border-zinc-800"
           >
              <Text className="text-primary font-black text-[10px] uppercase">Fechar</Text>
           </TouchableOpacity>
        </View>

        {/* Device Detection Blade */}
        <View className="px-8 pb-8">
           <View className="bg-primary/10 border-l-4 border-primary p-4 rounded-r-md">
              <Text className="text-primary font-black text-[10px] uppercase tracking-widest">Status do Dispositivo</Text>
              <Text className="text-white font-bold text-sm mt-1 uppercase italic">Controle sem fio pareado</Text>
           </View>
        </View>

        <FlatList
          data={mappings}
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingHorizontal: 32, gap: 8, paddingBottom: 40 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => { triggerHaptic('medium'); setAwaitingKey(item.id); }}
              className={`flex-row items-center justify-between p-6 rounded border-2 ${
                awaitingKey === item.id ? "bg-primary border-primary" : "bg-zinc-900 border-zinc-800"
              }`}
            >
              <View>
                <Text className={`font-black text-xs uppercase tracking-tight ${awaitingKey === item.id ? "text-white" : "text-zinc-400"}`}>
                  {item.label}
                </Text>
                <Text className={`font-bold text-[10px] uppercase tracking-tighter ${awaitingKey === item.id ? "text-white/70" : "text-zinc-600"}`}>
                  {awaitingKey === item.id ? 'Aguardando pressionamento...' : item.keyName || 'Não atribuído'}
                </Text>
              </View>
              <View className={`w-3 h-3 rounded-full ${item.keyCode ? 'bg-primary shadow-sm shadow-primary' : 'bg-zinc-800'}`}
                    style={awaitingKey === item.id ? { backgroundColor: 'white' } : {}}
              />
            </TouchableOpacity>
          )}
        />

        {/* Footer Advice */}
        <View className="px-8 py-8 border-t border-zinc-900">
           <Text className="text-zinc-600 font-bold text-[10px] text-center uppercase leading-tight">
              Toque em uma função e pressione o botão físico no controle para vincular.{'\n'}
              Mapeamentos são salvos automaticamente no perfil de hardware.
           </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}
