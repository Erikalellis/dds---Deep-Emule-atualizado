import { Alert, FlatList, ScrollView, Switch } from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { ScreenContainer } from '@/components/screen-container';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { gerenciadorEmulador } from '@/lib/libretro-emulador';
import { selectSafRomsDirectory } from '@/lib/file-system';
import { triggerHaptic } from '@/utils/haptics';
import {
  StyledView as View,
  StyledText as Text,
  StyledTouchableOpacity as TouchableOpacity,
  StyledTextInput as TextInput,
  StyledActivityIndicator as ActivityIndicator,
} from '@/components/styled';
import { Colors } from '@/theme/designSystem';

export default function Configuracoes() {
  const isFocused = useIsFocused();
  const navigation = useNavigation<any>();
  const [pastaRoms, setPastaRoms] = useState<string | null>(null);
  const [somHabilitado, setSomHabilitado] = useState(true);
  const [hapticHabilitado, setHapticHabilitado] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<'geral' | 'input' | 'sobre'>('geral');

  const carregarDados = useCallback(async () => {
    const [path, som, hap] = await Promise.all([
      gerenciadorEmulador.obterPastaRomsSaf(),
      AsyncStorage.getItem('som_ativo'),
      AsyncStorage.getItem('haptic_ativo'),
    ]);
    setPastaRoms(path);
    if (som !== null) setSomHabilitado(som === '1');
    if (hap !== null) setHapticHabilitado(hap === '1');
  }, []);

  useEffect(() => {
    if (isFocused) carregarDados();
  }, [isFocused, carregarDados]);

  const selecionarPasta = async () => {
    try {
      triggerHaptic('medium');
      const uri = await selectSafRomsDirectory();
      if (uri) {
        await AsyncStorage.setItem('romsSafDirectoryUri', uri);
        setPastaRoms(uri);
        Alert.alert('Sucesso', 'Diretório de ROMs vinculado com sucesso.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const toggleSom = async (val: boolean) => {
    setSomHabilitado(val);
    await AsyncStorage.setItem('som_ativo', val ? '1' : '0');
    triggerHaptic('light');
  };

  const toggleHaptic = async (val: boolean) => {
    setHapticHabilitado(val);
    await AsyncStorage.setItem('haptic_ativo', val ? '1' : '0');
    triggerHaptic('light');
  };

  return (
    <ScreenContainer className="p-0 bg-black">
      <View className="flex-1">
        {/* Xbox Style Header */}
        <View className="px-8 pt-16 pb-8">
           <Text className="text-white font-black text-4xl italic tracking-tighter uppercase">Ajustes</Text>
           <Text className="text-primary font-black text-[10px] uppercase tracking-widest">DeepEmule v3.5.2 Pro</Text>
        </View>

        {/* Tab Navigation Blades */}
        <View className="flex-row px-8 gap-2 mb-10">
           {['geral', 'input', 'sobre'].map((aba) => (
             <TouchableOpacity
               key={aba}
               onPress={() => { triggerHaptic('light'); setAbaAtiva(aba as any); }}
               className={`flex-1 py-3 items-center rounded-md border-b-2 ${abaAtiva === aba ? "bg-primary/20 border-primary" : "bg-zinc-900 border-transparent"}`}
             >
                <Text className={`font-black text-[10px] uppercase tracking-widest ${abaAtiva === aba ? "text-white" : "text-zinc-500"}`}>{aba}</Text>
             </TouchableOpacity>
           ))}
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 32, paddingBottom: 100 }}>
          {abaAtiva === 'geral' && (
            <View className="gap-6">
              {/* Directory Section */}
              <View className="bg-zinc-900 border border-zinc-800 p-6 rounded-lg">
                 <Text className="text-zinc-500 font-black text-[9px] uppercase tracking-widest mb-2">Armazenamento</Text>
                 <Text className="text-white font-bold text-sm uppercase italic mb-6">Pasta de ROMs</Text>

                 <View className="bg-black/40 p-4 rounded border border-white/5 mb-6">
                    <Text className="text-zinc-400 text-[10px] font-mono" numberOfLines={1}>
                       {pastaRoms ? pastaRoms : 'Nenhum diretório selecionado'}
                    </Text>
                 </View>

                 <TouchableOpacity
                    onPress={selecionarPasta}
                    className="bg-primary py-4 rounded items-center active:bg-primaryDark"
                 >
                    <Text className="text-white font-black text-[10px] uppercase tracking-widest">Alterar Diretório</Text>
                 </TouchableOpacity>
              </View>

              {/* Preferences Section */}
              <View className="bg-zinc-900 border border-zinc-800 p-6 rounded-lg gap-6">
                 <Text className="text-zinc-500 font-black text-[9px] uppercase tracking-widest">Preferências</Text>

                 <View className="flex-row justify-between items-center">
                    <View>
                       <Text className="text-white font-bold text-sm uppercase italic">Som do Emulador</Text>
                       <Text className="text-zinc-600 text-[9px] uppercase font-black">Habilitar saída de áudio</Text>
                    </View>
                    <Switch value={somHabilitado} onValueChange={toggleSom} thumbColor="white" trackColor={{ false: '#3f3f46', true: Colors.primary }} />
                 </View>

                 <View className="w-full h-[1px] bg-zinc-800" />

                 <View className="flex-row justify-between items-center">
                    <View>
                       <Text className="text-white font-bold text-sm uppercase italic">Feedback Háptico</Text>
                       <Text className="text-zinc-600 text-[9px] uppercase font-black">Vibração ao interagir</Text>
                    </View>
                    <Switch value={hapticHabilitado} onValueChange={toggleHaptic} thumbColor="white" trackColor={{ false: '#3f3f46', true: Colors.primary }} />
                 </View>
              </View>
            </View>
          )}

          {abaAtiva === 'input' && (
             <View className="gap-6">
                <View className="bg-zinc-900 border border-zinc-800 p-8 rounded-lg items-center">
                   <Text className="text-4xl mb-6">🎮</Text>
                   <Text className="text-white font-black text-lg uppercase italic text-center">Configurar Dispositivo de Entrada</Text>
                   <Text className="text-zinc-500 font-bold text-[10px] uppercase text-center mt-2 mb-8">Personalize os botões do seu controle Bluetooth ou USB</Text>

                   <TouchableOpacity
                      onPress={() => navigation.navigate('MapeamentoControles')}
                      className="w-full bg-primary py-5 rounded items-center"
                   >
                      <Text className="text-white font-black text-[10px] uppercase tracking-widest">Iniciar Mapeamento</Text>
                   </TouchableOpacity>
                </View>
             </View>
          )}

          {abaAtiva === 'sobre' && (
             <View className="bg-zinc-900 border border-zinc-800 p-8 rounded-lg gap-8">
                <View className="items-center">
                   <Text className="text-white font-black text-6xl italic tracking-tighter uppercase leading-none">Deep</Text>
                   <Text className="text-primary font-black text-6xl italic tracking-tighter uppercase leading-none">Emule</Text>
                </View>

                <View className="gap-2">
                   <View className="flex-row justify-between">
                      <Text className="text-zinc-600 font-black text-[9px] uppercase">Versão</Text>
                      <Text className="text-white font-bold text-[10px]">3.5.2-ULTIMATE</Text>
                   </View>
                   <View className="flex-row justify-between">
                      <Text className="text-zinc-600 font-black text-[9px] uppercase">Build</Text>
                      <Text className="text-white font-bold text-[10px]">2026.05.09</Text>
                   </View>
                   <View className="flex-row justify-between">
                      <Text className="text-zinc-600 font-black text-[9px] uppercase">Engine</Text>
                      <Text className="text-white font-bold text-[10px]">Libretro High-Performance</Text>
                   </View>
                </View>

                <TouchableOpacity
                  onPress={() => gerenciadorEmulador.abrirPastaJogosDrive()}
                  className="bg-zinc-800 py-4 rounded items-center border border-zinc-700"
                >
                   <Text className="text-white font-black text-[10px] uppercase tracking-widest">Obter Mais Jogos (Cloud)</Text>
                </TouchableOpacity>

                <Text className="text-zinc-500 font-bold text-[8px] text-center uppercase leading-tight">
                   DeepEmule is an open-source project focused on preservation and elite performance emulation.
                </Text>
             </View>
          )}
        </ScrollView>
      </View>
    </ScreenContainer>
  );
}
