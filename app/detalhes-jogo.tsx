import { useNavigation, useRoute } from '@react-navigation/native';
import { ScreenContainer } from "@/components/screen-container";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMemo, useState } from 'react';
import { gerenciadorEmulador, inferirNucleoPorExtensao } from '@/lib/libretro-emulador';
import { useRoms } from '@/hooks/useRoms';
import { triggerHaptic } from '@/utils/haptics';
import type { ScannedGame } from '@/services/romScanner';
import { Colors, Spacing, Typography } from '@/theme/designSystem';
import { StyledView as View, StyledText as Text, StyledTouchableOpacity as TouchableOpacity, StyledImage as Image, StyledScrollView as ScrollView } from "@/components/styled";

let SharedElementView: React.ComponentType<any> | null = null;
try {
  SharedElementView = require('react-native-shared-element').SharedElement;
} catch {
  SharedElementView = null;
}

const JOGOS_DADOS: Record<string, any> = {
  "1": {
    titulo: "Super Mario Bros",
    sistema: "NES",
    desenvolvedora: "Nintendo",
    ano: 1985,
    descricao:
      "O clássico que revolucionou os videogames! Ajude Mario a resgatar a Princesa Peach do Rei Koopa em um jogo de plataforma inesquecível.",
    capa: "🎮",
    nucleo: "nestopia",
    rom: "roms/nes/super_mario_bros.nes",
  },
  "2": {
    titulo: "The Legend of Zelda",
    sistema: "NES",
    desenvolvedora: "Nintendo",
    ano: 1986,
    descricao:
      "Uma aventura épica em um mundo fantástico. Explore dungelas, resolva quebra-cabeças e derrote inimigos para salvar a Princesa Zelda.",
    capa: "🎮",
    nucleo: "nestopia",
    rom: "roms/nes/zelda.nes",
  },
  "3": {
    titulo: "Super Mario World",
    sistema: "SNES",
    desenvolvedora: "Nintendo",
    ano: 1990,
    descricao:
      "Mario retorna em sua aventura mais colorida! Explore o Mundo Dinossauro com seu novo amigo Yoshi neste clássico de plataforma.",
    capa: "🎮",
    nucleo: "bsnes",
    rom: "roms/snes/super_mario_world.sfc",
  },
  "4": {
    titulo: "Sonic the Hedgehog",
    sistema: "Mega Drive",
    desenvolvedora: "Sega",
    ano: 1991,
    descricao:
      "Corra em alta velocidade através de zonas incríveis! Sonic o Ouriço Azul está aqui para derrotar o Doutor Robônico.",
    capa: "🎮",
    nucleo: "genesis_plus_gx",
    rom: "roms/genesis/sonic.md",
  },
};

export default function DetalhesJogo() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { ensureRomReady } = useRoms('');

  const idJogo = typeof route.params?.idJogo === 'string' ? route.params.idJogo : '1';
  const gameFromRoute = route.params?.game as ScannedGame | undefined;
  const sharedElementId = typeof route.params?.sharedElementId === 'string'
    ? route.params.sharedElementId
    : `rom.${idJogo}.image`;

  const jogo = useMemo(() => {
    if (gameFromRoute) {
      return {
        id: gameFromRoute.id,
        titulo: gameFromRoute.nome,
        sistema: gameFromRoute.plataforma,
        desenvolvedora: 'Desconhecida',
        ano: '-',
        descricao: gameFromRoute.descricao || 'Sem descricao cadastrada.',
        capa: gameFromRoute.capa || '',
        nucleo: inferirNucleoPorExtensao(gameFromRoute.localPath ?? gameFromRoute.caminhoArquivo),
        romPath: gameFromRoute.localPath ?? gameFromRoute.caminhoArquivo,
        originalGame: gameFromRoute,
      };
    }

    const fallback = JOGOS_DADOS[idJogo] || JOGOS_DADOS['1'];
    return {
      ...fallback,
      romPath: fallback.rom,
      originalGame: undefined,
    };
  }, [gameFromRoute, idJogo]);

  const [favorito, setFavorito] = useState(false);
  const [iniciando, setIniciando] = useState(false);

  const manipularJogar = async () => {
    try {
      if (iniciando) return;
      setIniciando(true);

      // Registrar jogo recente
      const jogosRecentes = await AsyncStorage.getItem("jogosRecentes");
      const lista = jogosRecentes ? JSON.parse(jogosRecentes) : [];

      const novoJogo = {
        id: idJogo,
        titulo: jogo.titulo,
        sistema: jogo.sistema,
        ultimoJogo: new Date().toISOString(),
        capa: jogo.capa || '',
        romPath: jogo.romPath,
      };

      const listaAtualizada = [novoJogo, ...lista.filter((j: any) => j.id !== idJogo)];
      await AsyncStorage.setItem("jogosRecentes", JSON.stringify(listaAtualizada));

      const finalPath = jogo.originalGame
        ? (await ensureRomReady(jogo.originalGame)).localPath ?? jogo.originalGame.caminhoArquivo
        : jogo.romPath;

      triggerHaptic('click');
      await gerenciadorEmulador.iniciarJogo(finalPath, jogo.nucleo, jogo.sistema);
    } catch (erro) {
      triggerHaptic('error');
      console.error("Erro ao iniciar jogo:", erro);
      Alert.alert("Erro", "Não foi possível abrir o jogo.");
    } finally {
      setIniciando(false);
    }
  };

  const manipularFavorito = () => {
    setFavorito(!favorito);
    triggerHaptic('click');
  };

  return (
    <ScreenContainer className="p-0" style={{ backgroundColor: Colors.background }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="flex-1">
        {/* Cabeçalho com Botão Voltar */}
        <View className="flex-row items-center px-6 py-4 border-b border-border">
          <TouchableOpacity onPress={() => navigation.goBack()} className="mr-4">
            <Text className="text-2xl text-primary">←</Text>
          </TouchableOpacity>
          <Text className="text-xl font-bold text-foreground flex-1">Detalhes do Jogo</Text>
        </View>

        {/* Capa do Jogo */}
        <View className="px-6 py-8 items-center">
          <View className="w-40 h-56 bg-surface rounded-xl border border-border justify-center items-center overflow-hidden">
            {SharedElementView ? (
              <SharedElementView id={sharedElementId}>
                {jogo.capa ? (
                  <Image source={{ uri: jogo.capa }} className="w-40 h-56" resizeMode="cover" />
                ) : (
                  <View className="w-40 h-56 items-center justify-center" style={{ backgroundColor: Colors.surface }}>
                    <Text className="text-6xl">🎮</Text>
                  </View>
                )}
              </SharedElementView>
            ) : jogo.capa ? (
              <Image source={{ uri: jogo.capa }} className="w-40 h-56" resizeMode="cover" />
            ) : (
              <Text className="text-6xl">🎮</Text>
            )}
          </View>
        </View>

        {/* Informações do Jogo */}
        <View className="px-6 py-6 gap-4">
          <View>
            <Text className="text-3xl font-bold text-foreground">{jogo.titulo}</Text>
            <Text className="text-sm text-muted mt-1">{jogo.sistema}</Text>
          </View>

          <View className="bg-surface rounded-lg p-4 border border-border gap-3">
            <View className="flex-row justify-between">
              <Text className="text-muted">Desenvolvedora:</Text>
              <Text className="text-foreground font-semibold">{jogo.desenvolvedora}</Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-muted">Ano de Lançamento:</Text>
              <Text className="text-foreground font-semibold">{jogo.ano}</Text>
            </View>
          </View>

          <View>
            <Text className="text-sm font-semibold text-foreground mb-2">Descrição</Text>
            <Text className="text-muted leading-relaxed">{jogo.descricao}</Text>
          </View>

          {/* Botões de Ação */}
          <View className="gap-3 mt-4">
            <TouchableOpacity
              disabled={iniciando}
              onPress={manipularJogar}
              className="bg-primary rounded-lg py-4 items-center active:opacity-80"
            >
              <Text className="text-background font-bold text-lg">{iniciando ? 'Preparando...' : '▶ Jogar Agora'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={manipularFavorito}
              className={`rounded-lg py-3 items-center border ${
                favorito
                  ? "bg-secondary/20 border-secondary"
                  : "bg-surface border-border"
              } active:opacity-80`}
            >
              <Text className={`font-semibold ${favorito ? "text-secondary" : "text-foreground"}`}>
                {favorito ? "❤️ Adicionado aos Favoritos" : "🤍 Adicionar aos Favoritos"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Informações Adicionais */}
        <View className="px-6 py-6 border-t border-border">
          <Text className="text-sm text-muted text-center">
            Clássico remasterizado com suporte a saves e configurações personalizadas
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
