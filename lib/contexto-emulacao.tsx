/**
 * Contexto de Emulação
 * Gerencia estado global da emulação e configurações
 */

import React, { createContext, useContext, useState, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  gerenciadorEmulador,
  ConfiguracaoEmulacao,
  EstadoEmulador,
} from "./libretro-emulador";

interface ContextoEmulacaoTipo {
  // Estado
  estadoEmulador: EstadoEmulador;
  configuracao: ConfiguracaoEmulacao;

  // Ações de Jogo
  iniciarJogo: (caminhoRom: string, idNucleo: string) => Promise<void>;
  pausarJogo: () => void;
  retomarJogo: () => void;
  pararJogo: () => void;

  // Saves
  salvarEstado: (numeroSlot: number) => Promise<void>;
  carregarEstado: (numeroSlot: number) => Promise<void>;

  // Configurações
  atualizarConfiguracao: (config: Partial<ConfiguracaoEmulacao>) => void;
  carregarConfiguracoes: () => Promise<void>;
  salvarConfiguracoes: () => Promise<void>;
}

const ContextoEmulacao = createContext<ContextoEmulacaoTipo | undefined>(undefined);

export function ProvedorEmulacao({ children }: { children: React.ReactNode }) {
  const [estadoEmulador, setEstadoEmulador] = useState<EstadoEmulador>({
    emulando: false,
    pausado: false,
    fps: 60,
    tempoJogo: 0,
    jogoCarregado: null,
  });

  const [configuracao, setConfiguracao] = useState<ConfiguracaoEmulacao>({
    velocidade: 100,
    filtroGrafico: "linear",
    som: true,
    vibracao: true,
    frameSkip: 0,
  });

  // Carregar configurações ao montar
  React.useEffect(() => {
    carregarConfiguracoes();
  }, []);

  const iniciarJogo = useCallback(
    async (caminhoRom: string, idNucleo: string) => {
      try {
        await gerenciadorEmulador.iniciarJogo(caminhoRom, idNucleo, configuracao);
        setEstadoEmulador(gerenciadorEmulador.obterEstado());
      } catch (erro) {
        console.error("Erro ao iniciar jogo:", erro);
        throw erro;
      }
    },
    [configuracao]
  );

  const pausarJogo = useCallback(() => {
    gerenciadorEmulador.pausar();
    setEstadoEmulador(gerenciadorEmulador.obterEstado());
  }, []);

  const retomarJogo = useCallback(() => {
    gerenciadorEmulador.retomar();
    setEstadoEmulador(gerenciadorEmulador.obterEstado());
  }, []);

  const pararJogo = useCallback(() => {
    gerenciadorEmulador.parar();
    setEstadoEmulador(gerenciadorEmulador.obterEstado());
  }, []);

  const salvarEstado = useCallback(async (numeroSlot: number) => {
    try {
      await gerenciadorEmulador.salvarEstado(numeroSlot);
    } catch (erro) {
      console.error("Erro ao salvar estado:", erro);
      throw erro;
    }
  }, []);

  const carregarEstado = useCallback(async (numeroSlot: number) => {
    try {
      await gerenciadorEmulador.carregarEstado(numeroSlot);
    } catch (erro) {
      console.error("Erro ao carregar estado:", erro);
      throw erro;
    }
  }, []);

  const atualizarConfiguracao = useCallback(
    (novaConfig: Partial<ConfiguracaoEmulacao>) => {
      const configAtualizada = { ...configuracao, ...novaConfig };
      setConfiguracao(configAtualizada);
      gerenciadorEmulador.atualizarConfiguracao(configAtualizada);
    },
    [configuracao]
  );

  const carregarConfiguracoes = useCallback(async () => {
    try {
      const armazenado = await AsyncStorage.getItem("configuracoes-emulacao");
      if (armazenado) {
        const config = JSON.parse(armazenado);
        setConfiguracao(config);
        gerenciadorEmulador.atualizarConfiguracao(config);
      }
    } catch (erro) {
      console.error("Erro ao carregar configurações:", erro);
    }
  }, []);

  const salvarConfiguracoes = useCallback(async () => {
    try {
      await AsyncStorage.setItem("configuracoes-emulacao", JSON.stringify(configuracao));
    } catch (erro) {
      console.error("Erro ao salvar configurações:", erro);
    }
  }, [configuracao]);

  const valor: ContextoEmulacaoTipo = {
    estadoEmulador,
    configuracao,
    iniciarJogo,
    pausarJogo,
    retomarJogo,
    pararJogo,
    salvarEstado,
    carregarEstado,
    atualizarConfiguracao,
    carregarConfiguracoes,
    salvarConfiguracoes,
  };

  return (
    <ContextoEmulacao.Provider value={valor}>{children}</ContextoEmulacao.Provider>
  );
}

export function useEmulacao(): ContextoEmulacaoTipo {
  const contexto = useContext(ContextoEmulacao);
  if (!contexto) {
    throw new Error("useEmulacao deve ser usado dentro de ProvedorEmulacao");
  }
  return contexto;
}
