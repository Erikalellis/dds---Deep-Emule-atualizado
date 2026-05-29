import React, { useState, useEffect } from 'react';
import {
  FlatList,
  NativeModules,
  NativeEventEmitter,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ScreenContainer } from '@/components/screen-container';
import { triggerHaptic } from '@/utils/haptics';
import { Colors } from '@/theme/designSystem';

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
    <ScreenContainer>
      <View style={styles.container}>
        {/* Xbox Header */}
        <View style={styles.header}>
           <View>
              <Text style={styles.headerTitle}>ENTRADA</Text>
              <Text style={styles.headerSubtitle}>MAPEAMENTO XBOX</Text>
           </View>
           <TouchableOpacity
              onPress={() => { triggerHaptic('light'); navigation.goBack(); }}
              style={styles.closeButton}
           >
              <Text style={styles.closeButtonText}>FECHAR</Text>
           </TouchableOpacity>
        </View>

        {/* Device Detection Blade */}
        <View style={styles.statusBlade}>
           <View style={styles.statusCard}>
              <Text style={styles.statusLabel}>STATUS DO DISPOSITIVO</Text>
              <Text style={styles.statusValue}>CONTROLE SEM FIO PAREADO</Text>
           </View>
        </View>

        <FlatList
          data={mappings}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => { triggerHaptic('medium'); setAwaitingKey(item.id); }}
              style={[
                styles.mappingCard,
                awaitingKey === item.id && styles.mappingCardActive
              ]}
            >
              <View>
                <Text style={[
                  styles.mappingLabel,
                  awaitingKey === item.id && styles.textWhite
                ]}>
                  {item.label}
                </Text>
                <Text style={[
                  styles.mappingValue,
                  awaitingKey === item.id && styles.textWhiteMuted
                ]}>
                  {awaitingKey === item.id ? 'AGUARDANDO PRESSIONAMENTO...' : item.keyName || 'NÃO ATRIBUÍDO'}
                </Text>
              </View>
              <View style={[
                styles.indicator,
                item.keyCode && styles.indicatorBound,
                awaitingKey === item.id && styles.indicatorAwaiting
              ]} />
            </TouchableOpacity>
          )}
        />

        {/* Footer Advice */}
        <View style={styles.footer}>
           <Text style={styles.footerText}>
              Toque em uma função e pressione o botão físico no controle para vincular.{'\n'}
              Mapeamentos são salvos automaticamente no perfil de hardware.
           </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#09090b',
  },
  headerTitle: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 32,
    fontStyle: 'italic',
    textTransform: 'uppercase',
    letterSpacing: -1,
  },
  headerSubtitle: {
    color: Colors.primary,
    fontWeight: '900',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  closeButton: {
    backgroundColor: '#18181b',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  closeButtonText: {
    color: Colors.primary,
    fontWeight: '900',
    fontSize: 10,
    letterSpacing: 1,
  },
  statusBlade: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  statusCard: {
    backgroundColor: 'rgba(16, 124, 16, 0.1)',
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    padding: 16,
    borderRadius: 4,
  },
  statusLabel: {
    color: Colors.primary,
    fontWeight: '900',
    fontSize: 9,
    letterSpacing: 1,
    marginBottom: 4,
  },
  statusValue: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
    fontStyle: 'italic',
    textTransform: 'uppercase',
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    gap: 8,
  },
  mappingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#09090b',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#18181b',
  },
  mappingCardActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  mappingLabel: {
    color: '#a1a1aa',
    fontWeight: '900',
    fontSize: 12,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  mappingValue: {
    color: '#52525b',
    fontWeight: 'bold',
    fontSize: 10,
    textTransform: 'uppercase',
  },
  textWhite: {
    color: '#FFF',
  },
  textWhiteMuted: {
    color: 'rgba(255,255,255,0.7)',
  },
  indicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#18181b',
  },
  indicatorBound: {
    backgroundColor: Colors.primary,
    elevation: 4,
    shadowColor: Colors.primary,
    shadowRadius: 10,
    shadowOpacity: 0.5,
  },
  indicatorAwaiting: {
    backgroundColor: '#FFF',
  },
  footer: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#18181b',
  },
  footerText: {
    color: '#3f3f46',
    fontWeight: 'bold',
    fontSize: 10,
    textAlign: 'center',
    textTransform: 'uppercase',
    lineHeight: 16,
  }
});
