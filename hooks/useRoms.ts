import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScannedGame, romScanner } from '@/services/romScanner';
import { gerenciadorEmulador } from '@/lib/libretro-emulador';
import { romCatalogService } from '@/services/romCatalogService';
import { carregarJogosLocaisDaBiblioteca, mesclarJogosLocaisERemotos } from '@/services/romLibraryService';
import { agruparJogosPorSistema } from '@/services/systemTaxonomy';
import { triggerHaptic } from '@/utils/haptics';

export type RomStatus = 'idle' | 'downloading' | 'extracting' | 'installed';

export type RomRuntimeStatus = {
  status: RomStatus;
  progress?: number;
  message?: string;
};

type RemoteCachePayload = {
  timestamp: number;
  path: string;
  search: string;
  page: number;
  totalPages: number;
  totalItems: number;
  remoteGames: ScannedGame[];
};

const CACHE_KEY = 'roms_remote_cache_v2';
const CACHE_TTL_MS = 2 * 60 * 1000;

function normalizeQuery(value?: string): string {
  return (value ?? '').trim();
}

function dedupeGames(games: ScannedGame[]): ScannedGame[] {
  const map = new Map<string, ScannedGame>();
  games.forEach((game) => {
    const key = String(game.remotePath ?? game.localPath ?? game.caminhoArquivo ?? game.id).toLowerCase();
    map.set(key, game);
  });
  return Array.from(map.values());
}

function mergeLocalRemote(localGames: ScannedGame[], remoteGames: ScannedGame[]): ScannedGame[] {
  return mesclarJogosLocaisERemotos(localGames, dedupeGames(remoteGames));
}

export function useRoms(initialPath = '') {
  const [path, setPath] = useState(initialPath);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [localGames, setLocalGames] = useState<ScannedGame[]>([]);
  const [remoteGames, setRemoteGames] = useState<ScannedGame[]>([]);
  const [games, setGames] = useState<ScannedGame[]>([]);

  const [statusByRomId, setStatusByRomId] = useState<Record<string, RomRuntimeStatus>>({});

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);

  const hasNextPage = page < totalPages;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 320);
    return () => clearTimeout(handle);
  }, [search]);

  const updateStatus = useCallback((romId: string, next: RomRuntimeStatus) => {
    setStatusByRomId((current) => ({
      ...current,
      [romId]: next,
    }));
  }, []);

  const hydrateRemoteCache = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(CACHE_KEY);
      if (!raw) return false;

      const parsed = JSON.parse(raw) as RemoteCachePayload;
      if (!parsed || typeof parsed !== 'object') return false;

      const now = Date.now();
      if (now - parsed.timestamp > CACHE_TTL_MS) return false;
      if (normalizeQuery(parsed.path) !== normalizeQuery(path)) return false;
      if (normalizeQuery(parsed.search) !== normalizeQuery(debouncedSearch)) return false;

      if (!isMountedRef.current) return true;

      setRemoteGames(parsed.remoteGames ?? []);
      setPage(parsed.page ?? 1);
      setTotalPages(parsed.totalPages ?? 1);
      setTotalItems(parsed.totalItems ?? (parsed.remoteGames?.length ?? 0));
      return true;
    } catch {
      return false;
    }
  }, [debouncedSearch, path]);

  const persistRemoteCache = useCallback(async (payload: Omit<RemoteCachePayload, 'timestamp'>) => {
    try {
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({
        ...payload,
        timestamp: Date.now(),
      }));
    } catch {
      // no-op cache best effort
    }
  }, []);

  const carregarLocais = useCallback(async () => {
    const { jogos } = await carregarJogosLocaisDaBiblioteca();
    if (!isMountedRef.current) return jogos;

    setLocalGames(jogos);

    // Dispara download automático de capas para jogos locais que não possuem
    void triggerBackgroundMetadataFetch(jogos);

    return jogos;
  }, []);

  const triggerBackgroundMetadataFetch = async (jogos: ScannedGame[]) => {
      const CACHE_METADATA_KEY = 'metadata_local_cache';
      const rawCache = await AsyncStorage.getItem(CACHE_METADATA_KEY);
      const metadataCache = rawCache ? JSON.parse(rawCache) : {};
      let updated = false;

      // Filtramos jogos que não tem capa
      const semCapa = jogos.filter(j => !j.capa && !metadataCache[j.id]);

      if (semCapa.length === 0) return;

      console.log(`[Metadata] Segundo plano: buscando capas para ${semCapa.length} jogos...`);

      // Processar em pequenos lotes para não travar a UI nem exceder limites
      for (let i = 0; i < semCapa.length; i++) {
          if (!isMountedRef.current) break;
          const jogo = semCapa[i];

          try {
              const meta = await romScanner.metadataSeguro(jogo.nome, jogo.plataforma);
              if (meta && meta.capa) {
                  metadataCache[jogo.id] = meta;
                  updated = true;

                  // Atualiza estado local para refletir na lista
                  setLocalGames(prev => prev.map(p => p.id === jogo.id ? { ...p, capa: meta.capa, descricao: meta.descricao } : p));
              }
          } catch (e) {
              console.warn(`[Metadata] Erro em ${jogo.nome}:`, e);
          }

          // Delay menor entre requisições
          if (i % 5 === 0) await new Promise(resolve => setTimeout(() => resolve(null), 500));

      }

      if (updated) {
          await AsyncStorage.setItem(CACHE_METADATA_KEY, JSON.stringify(metadataCache));
      }
  };

  const carregarRemotas = useCallback(async (targetPage: number, reset: boolean) => {
    const resultado = await romCatalogService.fetchRemoteRomsPage({
      path: normalizeQuery(path) || undefined,
      page: targetPage,
      limit: 40,
      search: normalizeQuery(debouncedSearch) || undefined,
    });

    const romsComStatus = await romCatalogService.marcarInstaladas(resultado.roms);
    const remotasConvertidas = romsComStatus.map((rom) => romScanner.converterRomRemota(rom));

    if (!isMountedRef.current) return;

    setRemoteGames((current) => {
      const next = reset ? remotasConvertidas : dedupeGames([...current, ...remotasConvertidas]);
      void persistRemoteCache({
        path: normalizeQuery(path),
        search: normalizeQuery(debouncedSearch),
        page: resultado.page,
        totalPages: resultado.totalPages,
        totalItems: resultado.totalItems,
        remoteGames: next,
      });
      return next;
    });

    setPage(resultado.page);
    setTotalPages(resultado.totalPages);
    setTotalItems(resultado.totalItems);
  }, [debouncedSearch, path, persistRemoteCache]);

  const recomputeGames = useCallback((localList: ScannedGame[], remoteList: ScannedGame[]) => {
    if (!isMountedRef.current) return;
    const merged = mergeLocalRemote(localList, remoteList);
    setGames(merged);

    setStatusByRomId((current) => {
      const next = { ...current };
      merged.forEach((game) => {
        if (game.isDownloaded || game.source === 'local') {
          next[game.id] = { status: 'installed' };
        } else if (!next[game.id]) {
          next[game.id] = { status: 'idle' };
        }
      });
      return next;
    });
  }, []);

  useEffect(() => {
    recomputeGames(localGames, remoteGames);
  }, [localGames, remoteGames, recomputeGames]);

  const loadInitial = useCallback(async () => {
    try {
      setError(null);
      setLoadingInitial(true);

      const locais = await carregarLocais();
      const cacheHit = await hydrateRemoteCache();

      if (!cacheHit) {
        await carregarRemotas(1, true);
      }

      if (isMountedRef.current) {
        setLocalGames(locais);
      }
    } catch (e) {
      if (isMountedRef.current) {
        setError(e instanceof Error ? e.message : 'Falha ao carregar ROMs.');
      }
    } finally {
      if (isMountedRef.current) {
        setLoadingInitial(false);
      }
    }
  }, [carregarLocais, carregarRemotas, hydrateRemoteCache]);

  useEffect(() => {
    setPage(0);
    setTotalPages(0);
    setTotalItems(0);
    setRemoteGames([]);
    void loadInitial();
  }, [path, debouncedSearch, loadInitial]);

  const refresh = useCallback(async () => {
    try {
      setRefreshing(true);
      setError(null);
      const locais = await carregarLocais();
      await carregarRemotas(1, true);
      if (isMountedRef.current) {
        setLocalGames(locais);
      }
    } catch (e) {
      if (isMountedRef.current) {
        setError(e instanceof Error ? e.message : 'Falha ao atualizar ROMs.');
      }
    } finally {
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [carregarLocais, carregarRemotas]);

  const loadMore = useCallback(async () => {
    if (loadingMore || loadingInitial || refreshing) return;
    if (!hasNextPage) return;

    try {
      setLoadingMore(true);
      await carregarRemotas(page + 1, false);
    } catch (e) {
      if (isMountedRef.current) {
        setError(e instanceof Error ? e.message : 'Falha ao carregar mais ROMs.');
      }
    } finally {
      if (isMountedRef.current) {
        setLoadingMore(false);
      }
    }
  }, [carregarRemotas, hasNextPage, loadingInitial, loadingMore, page, refreshing]);

  const ensureRomReady = useCallback(async (game: ScannedGame): Promise<ScannedGame> => {
    if (game.isDownloaded || game.source === 'local' || game.localPath) {
      updateStatus(game.id, { status: 'installed' });
      triggerHaptic('click');
      return game;
    }

    if (!game.remotePath) {
      throw new Error('ROM remota sem caminho de download.');
    }

    try {
      updateStatus(game.id, { status: 'downloading', progress: 0, message: 'Baixando ROM...' });

      const localZip = await gerenciadorEmulador.downloadRom(game.remotePath, (progress) => {
        updateStatus(game.id, {
          status: 'downloading',
          progress: progress.indeterminate ? undefined : progress.percent,
          message: progress.indeterminate ? 'Baixando ROM...' : `Baixando ROM... ${progress.percent}%`,
        });
      });

      updateStatus(game.id, { status: 'extracting', message: 'Extraindo ROM...' });
      const localFinal = await gerenciadorEmulador.extractIfNeeded(localZip);

      const atualizado: ScannedGame = {
        ...game,
        source: 'local',
        isDownloaded: true,
        localPath: localFinal,
        caminhoArquivo: localFinal,
      };

      if (isMountedRef.current) {
        setGames((current) => current.map((item) => (item.id === game.id ? atualizado : item)));
        setRemoteGames((current) => current.map((item) => (item.id === game.id ? atualizado : item)));
      }

      updateStatus(game.id, { status: 'installed' });
      triggerHaptic('success');
      return atualizado;
    } catch (error) {
      updateStatus(game.id, { status: 'idle', message: 'Falha no download. Tente novamente.' });
      triggerHaptic('error');
      throw error;
    }
  }, [updateStatus]);

  const groupedBySystem = useMemo(() => agruparJogosPorSistema(games), [games]);

  return {
    games,
    groupedBySystem,
    statusByRomId,
    loadingInitial,
    loadingMore,
    refreshing,
    error,
    path,
    page,
    totalPages,
    totalItems,
    hasNextPage,
    search,
    setSearch,
    setPath,
    refresh,
    loadMore,
    ensureRomReady,
  };
}

