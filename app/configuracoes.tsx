import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Platform,
  Alert
} from 'react-native';
import { ScreenContainer } from '@/components/screen-container';
import { useNavigation } from '@react-navigation/native';
import { triggerHaptic } from '@/utils/haptics';
import { Colors } from '@/theme/designSystem';
import { selectSafRomsDirectory, getSelectedSafRomsDirectory } from '@/lib/file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Configuracoes() {
  const navigation = useNavigation<any>();
  const [romPath, setRomPath] = useState<string>('Nenhuma pasta selecionada');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [hapticEnabled, setHapticEnabled] = useState(true);

  useEffect(() => {
    carregarConfiguracoes();
  }, []);

  const carregarConfiguracoes = async () => {
    const path = await getSelectedSafRomsDirectory();
    if (path) setRomPath(path);

    const audio = await AsyncStorage.getItem('audio_enabled');
    setAudioEnabled(audio !== 'false');

    const haptic = await AsyncStorage.getItem('haptic_enabled');
    setHapticEnabled(haptic !== 'false');
  };

  const alterarDiretorio = async () => {
    try {
      triggerHaptic('medium');
      const uri = await selectSafRomsDirectory();
      if (uri) {
        setRomPath(uri);
        Alert.alert('Sucesso', 'Diretório de ROMs atualizado com sucesso!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleAudio = async (val: boolean) => {
    setAudioEnabled(val);
    await AsyncStorage.setItem('audio_enabled', String(val));
    triggerHaptic('light');
  };

  const toggleHaptic = async (val: boolean) => {
    setHapticEnabled(val);
    await AsyncStorage.setItem('haptic_enabled', String(val));
    triggerHaptic('light');
  };

  const SettingRow = ({ label, description, children }: any) => (
    <View style={styles.settingRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingLabel}>{label}</Text>
        {description && <Text style={styles.settingDescription}>{description}</Text>}
      </View>
      {children}
    </View>
  );

  return (
    <ScreenContainer>
      <View style={styles.container}>
        <View style={styles.header}>
           <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Text style={styles.backIcon}>←</Text>
           </TouchableOpacity>
           <Text style={styles.headerTitle}>AJUSTES DE ELITE</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
           <Text style={styles.sectionTitle}>ARMAZENAMENTO</Text>
           <View style={styles.card}>
              <SettingRow
                label="PASTA DE ROMS"
                description={romPath}
              >
                <TouchableOpacity onPress={alterarDiretorio} style={styles.actionButton}>
                   <Text style={styles.actionButtonText}>ALTERAR</Text>
                </TouchableOpacity>
              </SettingRow>
           </View>

           <Text style={styles.sectionTitle}>PREFERÊNCIAS</Text>
           <View style={styles.card}>
              <SettingRow label="ÁUDIO DO EMULADOR" description="Habilitar saída de som durante o jogo">
                 <Switch
                    value={audioEnabled}
                    onValueChange={toggleAudio}
                    trackColor={{ false: '#27272a', true: Colors.primary }}
                    thumbColor="#FFF"
                 />
              </SettingRow>
              <View style={styles.separator} />
              <SettingRow label="FEEDBACK HÁPTICO" description="Vibrações Xbox Elite ao interagir">
                 <Switch
                    value={hapticEnabled}
                    onValueChange={toggleHaptic}
                    trackColor={{ false: '#27272a', true: Colors.primary }}
                    thumbColor="#FFF"
                 />
              </SettingRow>
           </View>

           <Text style={styles.sectionTitle}>SISTEMA</Text>
           <View style={styles.card}>
              <SettingRow label="VERSÃO" description="DeepEmule Platinum v3.5.2 Build Master" />
              <View style={styles.separator} />
              <SettingRow label="LICENÇA" description="Elite Master License (Pro)" />
           </View>
        </ScrollView>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: '#09090b',
    borderBottomWidth: 1,
    borderBottomColor: '#18181b',
  },
  backButton: {
    marginRight: 20,
  },
  backIcon: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
    fontStyle: 'italic',
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  sectionTitle: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 3,
    marginBottom: 12,
    marginTop: 20,
  },
  card: {
    backgroundColor: '#09090b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#18181b',
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  settingLabel: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '900',
    fontStyle: 'italic',
    marginBottom: 4,
  },
  settingDescription: {
    color: '#71717a',
    fontSize: 11,
    lineHeight: 16,
  },
  actionButton: {
    backgroundColor: '#18181b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  actionButtonText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
  },
  separator: {
    height: 1,
    backgroundColor: '#18181b',
    marginHorizontal: 20,
  }
});
