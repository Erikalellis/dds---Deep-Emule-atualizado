import { FlatList, RefreshControl, ScrollView, Alert } from 'react-native';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { ScreenContainer } from '@/components/screen-container';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { appStateService } from '@/services/appStateService';
import { gerenciadorEmulador } from '@/lib/libretro-emulador';

import { useRoms } from '@/hooks/useRoms';
import { ScannedGame } from '@/services/romScanner';
import { obterApresentacaoSistema } from '@/services/systemTaxonomy';
import { RomCard } from '@/components/RomCard';
import { RomCardSkeleton, SystemBladeSkeleton } from '@/components/SkeletonLoader';
import {
  StyledView as View,
  StyledText as Text,
  StyledTouchableOpacity as TouchableOpacity,
  StyledImage as Image,
  StyledActivityIndicator as ActivityIndicator,
} from '@/components/styled';
import { triggerHaptic } from '@/utils/haptics';
import { Colors } from '@/theme/designSystem';
import { updateService, UpdateInfo } from '@/services/updateService';
import { Modal } from 'react-native';


const MAIN_APP_ICON = require('../../Icon Pack/WS.png');
const SISTEMAS_GRID = ['nes', 'snes', 'megadrive', 'gba', 'ps1', 'n64', 'gb', 'mastersystem'];

export default function TelaInicial() {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const [jogosRecentes, setJogosRecentes] = useState<ScannedGame[]>([]);
  const [pastaSelecionada, setPastaSelecionada] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  const {

    groupedBySystem,
    loadingInitial,
    refreshing,
    error,
    statusByRomId,
    refresh,
    loadMore,
  } = useRoms('');

  useEffect(() => {
    if (!isFocused) return;
    const carregarContexto = async () => {
      const [recentes, pastaSaf, update] = await Promise.all([
        appStateService.getRecentlyPlayed(),
        gerenciadorEmulador.obterPastaRomsSaf(),
        updateService.checkForUpdates(),
      ]);
      setJogosRecentes(recentes);
      setPastaSelecionada(!!pastaSaf);

      if (update?.hasUpdate) {
        setUpdateInfo(update);
        setShowUpdateModal(true);
      }
    };
    void carregarContexto();


  }, [isFocused]);

  const irParaBiblioteca = (systemId?: string) => {
    triggerHaptic('medium');
    navigation.navigate('Tabs', { screen: 'Biblioteca', params: { sistema: systemId } });
  };

  const abrirJogo = (game: ScannedGame) => {
    triggerHaptic('click');
    navigation.navigate('DetalhesJogo', { idJogo: game.id, game });
  };

  return (
    <ScreenContainer className="p-0 bg-black">
      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={Colors.primary} />}
      >
        {/* Xbox Hero Header */}
        <View className="px-8 pt-20 pb-10">
           <Text className="text-white font-black text-6xl italic tracking-tighter leading-none">DEEP</Text>
           <View className="flex-row items-center">
              <Text className="text-primary font-black text-6xl italic tracking-tighter leading-none">EMULE</Text>
              <View className="ml-4 bg-primary/20 px-3 py-1 rounded border border-primary">
                 <Text className="text-primary font-black text-xs uppercase tracking-widest">v3.5.2 Pro</Text>
              </View>
           </View>
        </View>

        {/* Quick Actions Blade */}
        <View className="px-8 pb-8">
           <View className="flex-row gap-4">
              <TouchableOpacity
                onPress={() => irParaBiblioteca()}
                className="flex-1 bg-zinc-900 border-l-4 border-primary p-6 rounded-r-lg active:bg-zinc-800"
              >
                 <Text className="text-white font-black text-lg uppercase italic">Biblioteca</Text>
                 <Text className="text-zinc-500 font-bold text-[10px] uppercase">Acessar coleção completa</Text>
              </TouchableOpacity>

              <TouchableOpacity
                 onPress={() => navigation.navigate('Tabs', { screen: 'Ajustes' })}
                 className="w-20 bg-zinc-900 items-center justify-center rounded-lg active:bg-zinc-800"
              >
                 <Text className="text-2xl">⚙️</Text>
              </TouchableOpacity>
           </View>
        </View>

        {/* Continue Playing - Horizontal Blade */}
        {jogosRecentes.length > 0 && (
          <View className="pb-10">
            <Text className="px-8 text-zinc-500 font-black text-xs uppercase tracking-[0.3em] mb-6">Continuar</Text>
            <FlatList
              data={jogosRecentes}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 32, gap: 20 }}
              renderItem={({ item, index }) => (
                <RomCard game={item} status={statusByRomId[item.id]} onPress={abrirJogo} index={index} />
              )}
            />
          </View>
        )}

        {/* Systems Grid - The "Blades" */}
        <View className="px-8 pb-20">
           <Text className="text-zinc-500 font-black text-xs uppercase tracking-[0.3em] mb-6">Plataformas</Text>
           {loadingInitial ? (
             <View className="flex-row flex-wrap gap-4">
               {[1, 2, 3, 4].map(i => (
                 <View key={i} className="w-[47%]">
                    <RomCardSkeleton />
                 </View>
               ))}
             </View>
           ) : (
             <View className="flex-row flex-wrap gap-4">
                {SISTEMAS_GRID.map((sysId, idx) => {
                  const sys = obterApresentacaoSistema(sysId);
                  return (
                    <TouchableOpacity
                      key={sysId}
                      onPress={() => irParaBiblioteca(sysId)}
                      className="w-[47%] bg-zinc-900 border-b-2 border-transparent active:border-primary active:bg-zinc-800 p-6 rounded-lg"
                    >
                      <Text className="text-3xl mb-4">{sys.icon}</Text>
                      <Text className="text-white font-black text-sm uppercase italic tracking-tighter">{sys.label}</Text>
                      <Text className="text-primary font-black text-[8px] uppercase tracking-widest mt-1">Explorar</Text>
                    </TouchableOpacity>
                  );
                })}
             </View>
           )}
        </View>


        {!pastaSelecionada && (
           <View className="mx-8 mb-20 bg-primary p-8 rounded-lg">
              <Text className="text-white font-black text-2xl uppercase italic">Configure sua Experiência</Text>
              <Text className="text-white/80 font-bold text-sm mt-2 mb-8">Nenhum diretório de ROMs foi vinculado. Sincronize agora para começar.</Text>
              <TouchableOpacity
                 onPress={() => gerenciadorEmulador.selecionarPastaRomsSaf()}
                 className="bg-white py-4 rounded items-center"
              >
                 <Text className="text-primary font-black text-sm uppercase">Vincular Diretório</Text>
              </TouchableOpacity>
           </View>
        )}
      </ScrollView>

      {/* Xbox Style Update Modal */}
      <Modal visible={showUpdateModal} transparent animationType="slide">
         <View className="flex-1 bg-black/90 justify-center items-center px-8">
            <View className="w-full max-w-md bg-zinc-900 border-2 border-primary p-10 rounded-lg">
               <Text className="text-primary font-black text-[10px] uppercase tracking-widest mb-2">Update Disponível</Text>
               <Text className="text-white font-black text-4xl italic tracking-tighter uppercase mb-6">Versão {updateInfo?.version}</Text>

               <ScrollView className="max-h-40 mb-8 bg-black/30 p-4 rounded border border-white/5">
                  <Text className="text-zinc-400 text-xs font-bold leading-relaxed uppercase">
                    {updateInfo?.releaseNotes || 'Melhorias de performance e estabilidade geral.'}
                  </Text>
               </ScrollView>

               <View className="gap-4">
                  <TouchableOpacity
                    onPress={() => updateInfo && updateService.downloadAndInstall(updateInfo.url)}
                    className="bg-primary py-5 rounded items-center active:bg-primaryDark"
                  >
                     <Text className="text-white font-black uppercase italic tracking-widest">Atualizar Agora</Text>
                  </TouchableOpacity>

                  {!updateInfo?.isMandatory && (
                    <TouchableOpacity
                      onPress={() => setShowUpdateModal(false)}
                      className="py-4 rounded items-center border border-zinc-800 active:bg-zinc-800/50"
                    >
                       <Text className="text-zinc-500 font-black text-[10px] uppercase">Lembrar Depois</Text>
                    </TouchableOpacity>
                  )}
               </View>
            </View>
         </View>
      </Modal>
    </ScreenContainer>

  );
}
