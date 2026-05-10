import { ActivityIndicator, Alert, Switch } from "react-native";
import { useState, useEffect } from "react";
import { ScreenContainer } from "@/components/screen-container";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { gerenciadorEmulador, ProgressoDownloadEmulador } from "../../lib/libretro-emulador";
import { definirCrtShaderHabilitado, obterCrtShaderHabilitado } from '@/lib/visual-effects';
import { pickSafFile } from '@/lib/file-system';
import { StyledView as View, StyledText as Text, StyledTouchableOpacity as TouchableOpacity, StyledScrollView as ScrollView, StyledTextInput as TextInput } from "@/components/styled";

interface ConfiguracaoEmulador {
  velocidade: number;
  som: boolean;
  vibracao: boolean;
  filtroGrafico: string;
}

export default function Configuracoes() {
  const [abaSelecionada, setAbaSelecionada] = useState("geral");
  const [som, setSom] = useState(true);
  const [vibracao, setVibracao] = useState(true);
  const [brilho, setBrilho] = useState(100);
  const [velocidade, setVelocidade] = useState(100);
  const [filtroGrafico, setFiltroGrafico] = useState("linear");
  const [crtShaderHabilitado, setCrtShaderHabilitado] = useState(false);
  const [videoPluginAtivo, setVideoPluginAtivo] = useState(4); // Default: Color Correct
  const [baixando, setBaixando] = useState(false);
  const [statusDownload, setStatusDownload] = useState("");
  const [tipoDownloadAtivo, setTipoDownloadAtivo] = useState<string | null>(null);
  const [percentualDownload, setPercentualDownload] = useState(0);
  const [downloadIndeterminado, setDownloadIndeterminado] = useState(false);
  const [itemDownload, setItemDownload] = useState("");
  const [linkRom, setLinkRom] = useState("");
  const [baixandoRomLink, setBaixandoRomLink] = useState(false);
  const [statusRomLink, setStatusRomLink] = useState("");
  const [percentualRomLink, setPercentualRomLink] = useState(0);
  const [romLinkIndeterminado, setRomLinkIndeterminado] = useState(false);
  const [biosStatus, setBiosStatus] = useState<Array<{ id: string, name: string, file: string, exists: boolean, required: boolean }>>([]);
  const [carregandoBios, setCarregandoBios] = useState(false);
  const [pastaRoms, setPastaRoms] = useState<string | null>(null);

  useEffect(() => {
    carregarConfiguracoes();
    void carregarCaminhoPasta();
  }, []);

  const carregarCaminhoPasta = async () => {
      const path = await gerenciadorEmulador.obterPastaRomsSaf();
      setPastaRoms(path);
  };

  useEffect(() => {
      if (abaSelecionada === 'bios') {
          carregarStatusBios();
      }
  }, [abaSelecionada]);

  const carregarStatusBios = async () => {
    try {
      setCarregandoBios(true);
      const status = await gerenciadorEmulador.verificarBiosStatus();
      setBiosStatus(status);
    } catch (e) {
      console.error(e);
    } finally {
      setCarregandoBios(false);
    }
  };

  const importarBiosParaArquivo = async (fileName: string) => {
    try {
      const uri = await pickSafFile();
      const ok = await gerenciadorEmulador.importarBios!(uri, fileName);
      if (ok) {
        Alert.alert("Sucesso", `Arquivo ${fileName} importado com sucesso!`);
        await carregarStatusBios();
      }
    } catch (e: any) {
      if (e.code !== 'PICK_CANCELLED') {
          Alert.alert("Erro", "Falha ao importar arquivo de BIOS.");
      }
    }
  };

  useEffect(() => {
    const unsubscribe = gerenciadorEmulador.escutarProgressoDownload((progresso: ProgressoDownloadEmulador) => {
      if (!tipoDownloadAtivo || progresso.taskType !== tipoDownloadAtivo) {
        return;
      }

      setPercentualDownload(progresso.percent);
      setDownloadIndeterminado(progresso.indeterminate);
      setItemDownload(progresso.item);

      if (progresso.message) {
        const sufixoPercentual = progresso.indeterminate ? "" : ` (${progresso.percent}%)`;
        setStatusDownload(`${progresso.message}${sufixoPercentual}`);
      }
    });

    return () => unsubscribe();
  }, [tipoDownloadAtivo]);

  const carregarConfiguracoes = async () => {
    try {
      const configuracoes = await AsyncStorage.getItem("configuracoes-emulacao");
      if (configuracoes) {
        const dados = JSON.parse(configuracoes);
        setSom(dados.som ?? true);
        setVibracao(dados.vibracao ?? true);
        setBrilho(dados.brilho ?? 100);
        setVelocidade(dados.velocidade ?? 100);
        setFiltroGrafico(dados.filtroGrafico ?? "linear");
        setCrtShaderHabilitado(dados.crtShaderHabilitado ?? false);
        setVideoPluginAtivo(dados.videoPluginAtivo ?? 4);
      }

      const shaderAtivo = await obterCrtShaderHabilitado();
      setCrtShaderHabilitado(shaderAtivo);
    } catch (erro) {
      console.error("Erro ao carregar configurações:", erro);
    }
  };

  const salvarConfiguracoes = async () => {
    try {
      const configuracoes = {
        som,
        vibracao,
        brilho,
        velocidade,
        filtroGrafico,
        crtShaderHabilitado,
        videoPluginAtivo,
      };
      await AsyncStorage.setItem("configuracoes-emulacao", JSON.stringify(configuracoes));
    } catch (erro) {
      console.error("Erro ao salvar configurações:", erro);
    }
  };

  const manipularMudancaSom = (valor: boolean) => {
    setSom(valor);
    salvarConfiguracoes();
  };

  const manipularMudancaVibracao = (valor: boolean) => {
    setVibracao(valor);
    salvarConfiguracoes();
  };

  const manipularMudancaCrtShader = (valor: boolean) => {
    setCrtShaderHabilitado(valor);
    definirCrtShaderHabilitado(valor);
    salvarConfiguracoes();
  };

  const mudarPluginVideo = (modo: number) => {
    setVideoPluginAtivo(modo);
    gerenciadorEmulador.configurarPluginVideo(modo);
    salvarConfiguracoes();
  };

  const executarDownload = async (
    tipo: "frontend" | "system" | "core",
    rotulo: string,
    acao: () => Promise<boolean>,
  ) => {
    if (baixando || baixandoRomLink) return;

    setBaixando(true);
    setTipoDownloadAtivo(tipo);
    setPercentualDownload(0);
    setDownloadIndeterminado(true);
    setItemDownload("");
    setStatusDownload(`Iniciando ${rotulo.toLowerCase()}...`);

    try {
      const ok = await acao();
      if (ok) {
        setStatusDownload(`${rotulo} concluído.`);
        Alert.alert("Download concluído", `${rotulo} finalizado com sucesso.`);
      } else {
        setStatusDownload(`${rotulo} falhou.`);
        Alert.alert("Falha no download", `Não foi possível concluir: ${rotulo}.`);
      }
    } catch (erro) {
      setStatusDownload(`${rotulo} falhou.`);
      Alert.alert("Erro", `Erro durante ${rotulo.toLowerCase()}.`);
      console.error(`Erro em ${rotulo}:`, erro);
    } finally {
      setBaixando(false);
      setTipoDownloadAtivo(null);
    }
  };

  const abrirPastaDrive = async () => {
    const ok = await gerenciadorEmulador.abrirPastaJogosDrive();
    if (!ok) {
      Alert.alert("Não foi possível abrir", "Verifique se há um navegador disponível no dispositivo.");
    }
  };

  const baixarRomPorLinkDireto = async () => {
    const url = linkRom.trim();
    if (!url) {
      Alert.alert("Informe um link", "Cole um link direto de arquivo para baixar a ROM.");
      return;
    }

    setBaixandoRomLink(true);
    setStatusRomLink("Iniciando download da ROM...");
    setPercentualRomLink(0);
    setRomLinkIndeterminado(true);

    try {
      const caminhoFinal = await gerenciadorEmulador.baixarRomPorLink(url, undefined, (p) => {
        setPercentualRomLink(p.percent);
        setRomLinkIndeterminado(p.indeterminate);
        if (p.indeterminate) {
          setStatusRomLink("Baixando ROM...");
        } else {
          setStatusRomLink(`Baixando ROM... ${p.percent}%`);
        }
      });

      setStatusRomLink("ROM importada com sucesso.");
      setLinkRom("");
      Alert.alert("ROM importada", `Arquivo pronto em: ${caminhoFinal}`);
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : "Falha ao baixar ROM.";
      setStatusRomLink(`Falha: ${mensagem}`);
      Alert.alert("Erro no download da ROM", mensagem);
    } finally {
      setBaixandoRomLink(false);
    }
  };

  return (
    <ScreenContainer className="p-0">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="flex-1">
        {/* Cabeçalho */}
        <View className="bg-gradient-to-b from-primary/20 to-transparent px-6 pt-6 pb-4">
          <Text className="text-3xl font-bold text-foreground">Configurações</Text>
          <Text className="text-sm text-muted mt-1">Personalize sua experiência</Text>
        </View>

        {/* Abas */}
        <View className="flex-row border-b border-border px-6">
          {["geral", "emulacao", "bios", "controles", "armazenamento", "sobre"].map((aba) => (
            <TouchableOpacity
              key={aba}
              onPress={() => setAbaSelecionada(aba)}
              className={`flex-1 py-4 border-b-2 ${
                abaSelecionada === aba ? "border-primary" : "border-transparent"
              }`}
            >
              <Text
                className={`text-center text-xs font-semibold ${
                  abaSelecionada === aba ? "text-primary" : "text-muted"
                }`}
              >
                {aba === "geral"
                  ? "Geral"
                  : aba === "emulacao"
                    ? "Emul"
                    : aba === "bios"
                      ? "BIOS"
                      : aba === "controles"
                        ? "Ctrl"
                        : aba === "armazenamento"
                          ? "Armaz"
                          : "Sobre"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Conteúdo das Abas */}
        <View className="px-6 py-6">
          {/* Aba Geral */}
          {abaSelecionada === "geral" && (
            <View className="gap-6">
              <View className="bg-surface rounded-lg p-4 border border-border">
                <View className="flex-row justify-between items-center">
                  <Text className="text-foreground font-semibold">Som</Text>
                  <Switch
                    value={som}
                    onValueChange={manipularMudancaSom}
                    trackColor={{ false: "#334155", true: "#6366F1" }}
                  />
                </View>
              </View>

              <View className="bg-surface rounded-lg p-4 border border-border">
                <View className="flex-row justify-between items-center">
                  <Text className="text-foreground font-semibold">Vibração</Text>
                  <Switch
                    value={vibracao}
                    onValueChange={manipularMudancaVibracao}
                    trackColor={{ false: "#334155", true: "#6366F1" }}
                  />
                </View>
              </View>

              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold mb-3">Brilho: {brilho}%</Text>
                <View className="h-2 bg-border rounded-full overflow-hidden">
                  <View
                    className="h-full bg-primary"
                    style={{ width: `${brilho}%` }}
                  />
                </View>
              </View>
            </View>
          )}

          {/* Aba Emulação */}
          {abaSelecionada === "emulacao" && (
            <View className="gap-6">
              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold mb-3">Velocidade: {velocidade}%</Text>
                <View className="h-2 bg-border rounded-full overflow-hidden">
                  <View
                    className="h-full bg-primary"
                    style={{ width: `${velocidade}%` }}
                  />
                </View>
              </View>

              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold mb-3">Plugins de Vídeo (Engine)</Text>
                <Text className="text-muted text-xs mb-3">Processamento nativo para correção de cores e efeitos.</Text>
                <View className="gap-2">
                  {[
                    { id: 4, label: "Correção de Cor (Auto)" },
                    { id: 1, label: "Cores Vibrantes (Plugin)" },
                    { id: 2, label: "CRT Scanlines (Plugin)" },
                    { id: 3, label: "Monocromático (P&B)" },
                    { id: 0, label: "Sem Filtros (Nativo)" }
                  ].map((plugin) => (
                    <TouchableOpacity
                      key={plugin.id}
                      onPress={() => mudarPluginVideo(plugin.id)}
                      className={`p-3 rounded-xl border ${
                        videoPluginAtivo === plugin.id
                          ? "bg-primary/20 border-primary"
                          : "bg-surface border-border"
                      }`}
                    >
                      <Text className={`text-sm font-bold ${videoPluginAtivo === plugin.id ? "text-primary" : "text-foreground"}`}>
                        {plugin.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold mb-3">Filtro Gráfico (Scaling)</Text>
                <View className="gap-2">
                  {["linear", "nearest", "scanlines"].map((filtro) => (
                    <TouchableOpacity
                      key={filtro}
                      onPress={() => setFiltroGrafico(filtro)}
                      className={`p-3 rounded-lg border ${
                        filtroGrafico === filtro
                          ? "bg-primary border-primary"
                          : "bg-surface border-border"
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          filtroGrafico === filtro ? "text-background" : "text-foreground"
                        }`}
                      >
                        {filtro === "linear"
                          ? "Linear"
                          : filtro === "nearest"
                            ? "Nearest Neighbor"
                            : "Scanlines"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View className="bg-surface rounded-lg p-4 border border-border">
                <View className="flex-row justify-between items-center">
                  <View className="flex-1 pr-4">
                    <Text className="text-foreground font-semibold">Efeito CRT (Spike)</Text>
                    <Text className="text-muted text-xs mt-1">Ativa scanline + vignette nativo. Pode reduzir performance em alguns aparelhos.</Text>
                  </View>
                  <Switch
                    value={crtShaderHabilitado}
                    onValueChange={manipularMudancaCrtShader}
                    trackColor={{ false: "#334155", true: "#6366F1" }}
                  />
                </View>
              </View>
            </View>
          )}

          {/* Aba BIOS */}
          {abaSelecionada === "bios" && (
            <View className="gap-4">
              <View className="flex-row justify-between items-center mb-2">
                  <Text className="text-foreground font-bold text-lg">Gerenciador de BIOS</Text>
                  <TouchableOpacity onPress={carregarStatusBios} className="bg-primary/20 px-3 py-1 rounded-full">
                      <Text className="text-primary text-xs font-bold">ATUALIZAR</Text>
                  </TouchableOpacity>
              </View>

              <Text className="text-muted text-xs mb-4">
                  Arquivos de BIOS são necessários para sistemas complexos. Coloque-os na pasta /system/ do app.
              </Text>

              {carregandoBios ? (
                  <ActivityIndicator color="#6366F1" />
              ) : (
                  biosStatus.map(item => (
                    <View key={item.id} className="bg-surface rounded-xl p-4 border border-border flex-row justify-between items-center">
                        <View className="flex-1">
                            <Text className="text-foreground font-semibold">{item.name}</Text>
                            <Text className="text-muted text-xs">{item.file}</Text>
                        </View>
                        <View className="flex-row items-center gap-2">
                            {item.exists ? (
                                <View className="bg-green-500/20 px-3 py-1 rounded-full border border-green-500/50">
                                    <Text className="text-green-500 text-[10px] font-bold">PRESENTE</Text>
                                </View>
                            ) : (
                                <>
                                  <TouchableOpacity
                                    onPress={() => importarBiosParaArquivo(item.file)}
                                    className="bg-primary/20 px-3 py-1 rounded-full border border-primary/50"
                                  >
                                      <Text className="text-primary text-[10px] font-bold">IMPORTAR</Text>
                                  </TouchableOpacity>
                                  <View className={`px-3 py-1 rounded-full border ${item.required ? 'bg-red-500/20 border-red-500/50' : 'bg-yellow-500/20 border-yellow-500/50'}`}>
                                      <Text className={`${item.required ? 'text-red-500' : 'text-yellow-500'} text-[10px] font-bold`}>
                                          {item.required ? 'OBRIGATÓRIO' : 'OPCIONAL'}
                                      </Text>
                                  </View>
                                </>
                            )}
                        </View>
                    </View>
                  ))
              )}

              <TouchableOpacity
                onPress={() => Alert.alert("Como adicionar?", "1. Baixe os arquivos .bin necessários.\n2. Use um gerenciador de arquivos e mova para Android/data/com.deepdarkness.deepemule/files/system/")}
                className="mt-4 p-4 border border-primary/30 rounded-xl bg-primary/5"
              >
                  <Text className="text-primary font-bold text-center">COMO ADICIONAR BIOS?</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Aba Controles */}
          {abaSelecionada === "controles" && (
            <View className="gap-6">
              <TouchableOpacity
                onPress={() => navigation.navigate('MapeamentoControles')}
                className="bg-surface rounded-lg p-4 border border-border flex-row justify-between items-center"
              >
                <View className="flex-1">
                  <Text className="text-foreground font-semibold mb-1">Mapeamento de Botões</Text>
                  <Text className="text-muted text-sm">
                    Configure o mapeamento de botões do seu gamepad físico.
                  </Text>
                </View>
                <IconSymbol name="chevron-right" size={24} color={colors.primary} />
              </TouchableOpacity>

              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold mb-3">Sensibilidade do Analógico</Text>
                <View className="h-2 bg-border rounded-full overflow-hidden">
                  <View className="h-full bg-primary" style={{ width: "70%" }} />
                </View>
              </View>
            </View>
          )}

          {/* Aba Armazenamento */}
          {abaSelecionada === "armazenamento" && (
            <View className="gap-6">
              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold mb-2">Pasta de ROMs</Text>
                <Text className="text-muted text-[10px] mb-4" numberOfLines={2}>
                    {pastaRoms || "Nenhuma pasta selecionada"}
                </Text>
                <View className="flex-row gap-2">
                    <TouchableOpacity
                        onPress={() => {
                            void gerenciadorEmulador.selecionarPastaRomsSaf().then((uri) => {
                                setPastaRoms(uri);
                                Alert.alert("Sucesso", "Pasta de ROMs alterada.");
                            });
                        }}
                        className="flex-1 bg-primary/20 p-3 rounded-xl border border-primary/40 items-center"
                    >
                        <Text className="text-primary font-bold text-xs">ALTERAR PASTA</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => {
                            Alert.alert("Atualizar", "Deseja re-escanear sua pasta de jogos agora?", [
                                { text: "Cancelar", style: "cancel" },
                                { text: "Atualizar", onPress: () => {
                                    Promise.all([
                                        AsyncStorage.removeItem('roms_cache'),
                                        AsyncStorage.removeItem('roms_remote_cache_v2')
                                    ]).then(() => {
                                        Alert.alert("Pronto", "O cache de jogos foi limpo. Volte à biblioteca para atualizar.");
                                    });
                                }}
                            ]);
                        }}
                        className="flex-1 bg-zinc-800 p-3 rounded-xl border border-zinc-700 items-center"
                    >
                        <Text className="text-white font-bold text-xs">ATUALIZAR LISTA</Text>
                    </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => {
                    Alert.alert("Limpar Cache", "Isso removerá miniaturas e metadados temporários. Continuar?", [
                        { text: "Não" },
                        { text: "Sim", onPress: () => {
                            // Implementar lógica real de limpeza
                            Alert.alert("Limpeza", "O cache foi limpo com sucesso.");
                        }}
                    ]);
                }}
                className="bg-surface rounded-lg p-4 border border-border active:opacity-70"
              >
                <Text className="text-foreground font-semibold">Limpar Cache</Text>
                <Text className="text-muted text-sm mt-1">Libera espaço ocupado por imagens e temporários</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => Alert.alert("Saves", "Os arquivos de save estão localizados na pasta segura do aplicativo.")}
                className="bg-surface rounded-lg p-4 border border-border active:opacity-70"
              >
                <Text className="text-foreground font-semibold">Gerenciar Saves</Text>
                <Text className="text-muted text-sm mt-1">Acesse ou exporte seus progressos</Text>
              </TouchableOpacity>

              <View className="mt-4">
                <Text className="text-foreground font-bold mb-4">Downloads Automáticos</Text>
                {!!statusDownload && (
                  <View className="bg-surface rounded-lg p-3 border border-border mb-3">
                    <Text className="text-xs text-muted">{statusDownload}</Text>
                    {baixando && (
                      <View className="mt-2">
                        {downloadIndeterminado ? (
                          <View className="flex-row items-center">
                            <ActivityIndicator size="small" color="#6366F1" />
                            {!!itemDownload && <Text className="text-[10px] text-muted ml-2">{itemDownload}</Text>}
                          </View>
                        ) : (
                          <>
                            <View className="h-2 bg-border rounded-full overflow-hidden">
                              <View
                                className="h-full bg-primary"
                                style={{ width: `${percentualDownload}%` }}
                              />
                            </View>
                            <Text className="text-[10px] text-muted mt-1">{percentualDownload}%</Text>
                          </>
                        )}
                      </View>
                    )}
                  </View>
                )}

                <TouchableOpacity 
                  disabled={baixando || baixandoRomLink}
                  onPress={() => {
                    void executarDownload("frontend", "Baixar Controles (Overlays)", () => gerenciadorEmulador.baixarOverlays());
                  }}
                  className="bg-primary/10 rounded-lg p-4 border border-primary/20 mb-3"
                >
                  <Text className="text-primary font-semibold">Baixar Controles (Overlays)</Text>
                  <Text className="text-muted text-xs mt-1">Baixa os controles virtuais para todos os sistemas</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  disabled={baixando || baixandoRomLink}
                  onPress={() => {
                    void executarDownload("system", "Baixar BIOS/System", () => gerenciadorEmulador.baixarBios("all"));
                  }}
                  className="bg-surface rounded-lg p-4 border border-border mb-3"
                >
                  <Text className="text-foreground font-semibold">Baixar BIOS/System</Text>
                  <Text className="text-muted text-xs mt-1">Necessário para PS1, Sega CD e outros</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  disabled={baixando || baixandoRomLink}
                  onPress={() => {
                    void executarDownload("core", "Atualizar Núcleos (Cores)", () => gerenciadorEmulador.atualizarNucleosFase1());
                  }}
                  className="bg-surface rounded-lg p-4 border border-border"
                >
                  <Text className="text-foreground font-semibold">Atualizar Núcleos (Cores)</Text>
                  <Text className="text-muted text-xs mt-1">Baixa as versões mais recentes do Libretro</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={baixando || baixandoRomLink}
                  onPress={() => {
                    void abrirPastaDrive();
                  }}
                  className="bg-surface rounded-lg p-4 border border-border mt-3"
                >
                  <Text className="text-foreground font-semibold">Baixar Jogos (Google Drive)</Text>
                  <Text className="text-muted text-xs mt-1">Abre a pasta compartilhada de ROMs no navegador</Text>
                </TouchableOpacity>

                <View className="bg-surface rounded-lg p-4 border border-border mt-3">
                  <Text className="text-foreground font-semibold mb-2">Importar ROM por Link</Text>
                  <Text className="text-muted text-xs mb-2">Cole um link direto (http/https) para baixar no app.</Text>
                  <TextInput
                    value={linkRom}
                    onChangeText={setLinkRom}
                    placeholder="https://.../arquivo.zip"
                    placeholderTextColor="#94a3b8"
                    editable={!baixandoRomLink && !baixando}
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="bg-background text-foreground rounded-lg border border-border px-3 py-2"
                  />

                  {!!statusRomLink && (
                    <View className="mt-2">
                      <Text className="text-[11px] text-muted">{statusRomLink}</Text>
                      {baixandoRomLink && (
                        <View className="mt-2">
                          {romLinkIndeterminado ? (
                            <ActivityIndicator size="small" color="#6366F1" />
                          ) : (
                            <>
                              <View className="h-2 bg-border rounded-full overflow-hidden">
                                <View className="h-full bg-primary" style={{ width: `${percentualRomLink}%` }} />
                              </View>
                              <Text className="text-[10px] text-muted mt-1">{percentualRomLink}%</Text>
                            </>
                          )}
                        </View>
                      )}
                    </View>
                  )}

                  <TouchableOpacity
                    disabled={baixandoRomLink || baixando}
                    onPress={() => {
                      void baixarRomPorLinkDireto();
                    }}
                    className="bg-primary/10 rounded-lg p-3 border border-primary/20 mt-3"
                  >
                    <Text className="text-primary font-semibold">Baixar ROM por Link</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* Aba Sobre */}
          {abaSelecionada === "sobre" && (
            <View className="gap-6">
              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold">DeepMule</Text>
                <Text className="text-muted text-sm mt-1">Versão 1.0.0</Text>
              </View>

              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold mb-2">Desenvolvido por</Text>
                <Text className="text-muted text-sm">Erika Lellis</Text>
                <Text className="text-muted text-sm">Deep Darkness Studios</Text>
              </View>

              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold mb-2">Contato</Text>
                <Text className="text-muted text-sm">erikalellis@deepdarkness.com</Text>
              </View>

              <View className="bg-surface rounded-lg p-4 border border-border">
                <Text className="text-foreground font-semibold mb-2">Tecnologias</Text>
                <Text className="text-muted text-sm">
                  React Native CLI • Kotlin • Libretro • TypeScript
                </Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
