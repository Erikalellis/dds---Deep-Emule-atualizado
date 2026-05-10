/**
 * Deep Emule 2026 - Mapeamento de Controles Bluetooth
 * @module MapeamentoControles
 * @description Interface para configurar botões físicos de joysticks externos
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Platform
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useColors } from '@/hooks/use-colors';
import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { NativeModules, NativeEventEmitter } from 'react-native';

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
  const colors = useColors();
  const navigation = useNavigation();
  const [mappings, setMappings] = useState<MappingItem[]>(DEFAULT_MAPPING);
  const [awaitingKey, setAwaitingKey] = useState<string | null>(null);

  useEffect(() => {
    // Ativar captura nativa de teclas
    NativeModules.EmuladorLibretro.setCaptureMode(true);

    const subscription = eventEmitter.addListener('gamepadRawKey', (event) => {
        if (awaitingKey) {
            updateMapping(awaitingKey, event.keyCode, `Key ${event.keyCode}`);
            setAwaitingKey(null);
        }
    });

    return () => {
        subscription.remove();
        NativeModules.EmuladorLibretro.setCaptureMode(false);
    };
  }, [awaitingKey]);

  const startMapping = (id: string) => {
    setAwaitingKey(id);
    Alert.alert('Mapeando', 'Pressione o botão físico agora.');
  };

  const updateMapping = (id: string, code: number, name: string) => {
    setMappings(prev => prev.map(m =>
      m.id === id ? { ...m, keyCode: code, keyName: name } : m
    ));
  };

  const resetMappings = () => {
    setMappings(DEFAULT_MAPPING);
    Alert.alert('Resetado', 'Mapeamento padrão restaurado.');
  };

  return (
    <ScreenContainer className="bg-black">
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <IconSymbol name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>CONFIGURAR CONTROLE</Text>
        <TouchableOpacity onPress={resetMappings}>
           <IconSymbol name="refresh" size={24} color={colors.secondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.deviceInfo}>
        <IconSymbol name="bluetooth" size={20} color={colors.accent} />
        <Text style={[styles.deviceText, { color: colors.accent }]}>
          CONTROLE DETECTADO: Xbox Wireless Controller
        </Text>
      </View>

      <FlatList
        data={mappings}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.item, { backgroundColor: awaitingKey === item.id ? colors.primary + '20' : colors.card, borderColor: colors.border }]}
            onPress={() => startMapping(item.id)}
          >
            <View>
              <Text style={[styles.itemLabel, { color: colors.text }]}>{item.label}</Text>
              <Text style={[styles.itemSub, { color: colors.textMuted }]}>
                {item.keyName ? `Mapeado para: ${item.keyName}` : 'Não configurado'}
              </Text>
            </View>
            <View style={[styles.statusIndicator, { backgroundColor: item.keyCode ? colors.success : colors.border }]} />
          </TouchableOpacity>
        )}
      />

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textMuted }]}>
          Toque em um comando acima e pressione o botão correspondente no seu controle físico.
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'between',
    padding: 24,
    paddingTop: 50,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    flex: 1,
    textAlign: 'center',
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#00FF6610',
    padding: 15,
    marginHorizontal: 24,
    borderRadius: 12,
    marginBottom: 20,
  },
  deviceText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  list: {
    paddingHorizontal: 24,
    gap: 10,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
  },
  itemLabel: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  itemSub: {
    fontSize: 12,
    marginTop: 4,
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  footer: {
    padding: 30,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  }
});
