import { useEffect, useState } from 'react';
import {
  initializeRomPreload,
  getRomStats,
  getRomsByConsole,
  clearRomPreload,
  isRomPreloadDone,
} from '../services/romPreloadService';

export interface RomStats {
  totalConsoles: number;
  totalROMs: number;
  byConsole: Record<string, number>;
}

export interface UseRomPreloadReturn {
  // Estado
  initialized: boolean;
  loading: boolean;
  error: string | null;
  stats: RomStats | null;
  romsByConsole: Record<string, string[]>;

  // Ações
  retry: () => Promise<void>;
  refresh: () => Promise<void>;
  reset: () => Promise<void>;
}

/**
 * Hook de compatibilidade para preparar a biblioteca local sem extração global.
 * Mantém a API anterior, mas o fluxo híbrido agora só extrai ZIPs sob demanda.
 *
 * @example
 * const { initialized, loading, stats, error } = useRomPreload();
 *
 * if (loading) return <ActivityIndicator />;
 * if (error) return <ErrorScreen error={error} />;
 * if (initialized) return <GameList totalGames={stats?.totalROMs} />;
 */
export const useRomPreload = (): UseRomPreloadReturn => {
  const [initialized, setInitialized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<RomStats | null>(null);
  const [romsByConsole, setRomsByConsole] = useState<Record<string, string[]>>({});

  const loadRomData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Verificar a estrutura local sem extrair ROMs ZIP na inicialização.
      const isDone = await isRomPreloadDone();
      if (!isDone) {
        console.log('[useRomPreload] Primeira execução - validando biblioteca local...');
        const result = await initializeRomPreload();
        if (!result.success) {
          throw new Error(result.error || 'Erro ao validar biblioteca local');
        }
      }

      // Carregar estatísticas
      const newStats = await getRomStats();
      setStats(newStats);

      // Carregar ROMs por console
      const roms = await getRomsByConsole();
      setRomsByConsole(roms);

      setInitialized(true);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(errorMsg);
      console.error('[useRomPreload] Erro:', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const retry = async () => {
    setInitialized(false);
    await loadRomData();
  };

  const refresh = async () => {
    await loadRomData();
  };

  const reset = async () => {
    try {
      setLoading(true);
      await clearRomPreload();
      setInitialized(false);
      setStats(null);
      setRomsByConsole({});
      console.log('[useRomPreload] Preload limpo com sucesso');
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Erro ao limpar';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRomData();
  }, []);

  return {
    initialized,
    loading,
    error,
    stats,
    romsByConsole,
    retry,
    refresh,
    reset,
  };
};

