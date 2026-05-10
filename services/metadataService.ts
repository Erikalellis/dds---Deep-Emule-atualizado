/**
* Deep Emule 2026 - Servico de Metadados de Jogos
* @module metadataService
* @description Busca capas, descricoes e informacoes de jogos na TheGamesDB API
* @version 3.0.0
*/

import { NativeModules } from 'react-native';

const { StorageAccess } = NativeModules;

// ==================== TIPOS ====================

export interface GameMetadata {
  id: string;
  nome: string;
  nomeOriginal?: string;
  descricao: string;
  descricaoCurta?: string;
  plataforma: string;
  plataformaId?: number;
  capa: string;
  capaThumb?: string;
  capaFull?: string;
  ano?: number;
  desenvolvedor?: string;
  publicadora?: string;
  generos?: string[];
  rating?: number;
  players?: number;
}

// ==================== CONSTANTES ====================

const API_KEY = "19f37aba60c14330a46c2b9dc7809dd2f53947cf0444a58e6593218a27cfc977";
const BASE_URL = "https://api.thegamesdb.net/v1";
const CDN_URL = "https://cdn.thegamesdb.net/images/";

// Cache em memoria
let metadataCache: Map<string, GameMetadata> = new Map();

// Mapeamento de plataformas
const PLATFORM_MAP: Record<string, number> = {
  'nes': 7,
  'snes': 6,
  'n64': 3,
  'ps1': 10,
  'megadrive': 18,
  'genesis': 18,
  'gba': 5,
  'gb': 4,
  'gbc': 41,
  'mastersystem': 35,
  'pce': 11,
  'dreamcast': 16,
  'psp': 13,
};

// ==================== SERVICO ====================

export const metadataService = {
  // Dados locais carregados sob demanda
  localGames: null as any[] | null,
  localCovers: null as Record<string, string> | null,

  async ensureLocalDataLoaded() {
    if (this.localGames) return;
    try {
      if (!StorageAccess) throw new Error("StorageAccess module not found");

      const gamesJson = await StorageAccess.readAssetAsText('metadata/games.json');
      this.localGames = JSON.parse(gamesJson);

      const coversJson = await StorageAccess.readAssetAsText('metadata/covers.json');
      this.localCovers = JSON.parse(coversJson);

      console.log(`[Metadata] ${this.localGames?.length} jogos carregados localmente.`);
    } catch (e) {
      console.warn("[Metadata] Erro ao carregar metadados locais:", e);
      this.localGames = [];
      this.localCovers = {};
    }
  },

  async fetchMetadata(gameName: string, platformId?: string): Promise<GameMetadata | null> {
    const cacheKey = `${gameName}_${platformId || 'global'}`;

    // Verificar cache
    if (metadataCache.has(cacheKey)) {
      console.log(`[Metadata] Cache: ${gameName}`);
      return metadataCache.get(cacheKey)!;
    }

    // 1. Tentar busca Local (Offline First)
    await this.ensureLocalDataLoaded();
    const localGame = this.localGames?.find(g =>
      g.name.toLowerCase() === gameName.toLowerCase() ||
      g.filename?.toLowerCase().includes(gameName.toLowerCase())
    );

    if (localGame) {
      console.log(`[Metadata] Encontrado localmente: ${gameName}`);
      const metadata: GameMetadata = {
        id: String(localGame.id || Math.random()),
        nome: localGame.name,
        descricao: localGame.description || "Sem descrição disponível.",
        plataforma: platformId || localGame.platform || "Retro",
        capa: this.localCovers?.[localGame.id] || this.getPlaceholderImage(localGame.name),
      };
      metadataCache.set(cacheKey, metadata);
      return metadata;
    }

    // 2. Tentar API Online
    try {
      const platform = platformId ? PLATFORM_MAP[platformId.toLowerCase()] : null;
      const platformQuery = platform ? `&platform=${platform}` : "";
      const encodedName = encodeURIComponent(gameName);

      const url = `${BASE_URL}/Games/ByGameName?apikey=${API_KEY}&name=${encodedName}${platformQuery}`;

      console.log(`[Metadata] Buscando API: ${gameName}`);

      const response = await fetch(url);
      const json = await response.json();

      if (json.code === 200 && json.data?.games?.length > 0) {
        const game = json.data.games[0];

        // Buscar imagem de capa
        const cover = await this.fetchGameCover(game.id);

        const metadata: GameMetadata = {
          id: String(game.id),
          nome: game.game_title,
          descricao: game.overview || "Sem descricao disponivel.",
          plataforma: platformId || "Retro",
          capa: cover || this.getPlaceholderImage(game.game_title),
        };

        // Armazenar no cache
        metadataCache.set(cacheKey, metadata);

        return metadata;
      }

      // Fallback
      return this.getMockMetadata(gameName, platformId);

    } catch (error) {
      console.error("[Metadata] Erro na API:", error);
      return this.getMockMetadata(gameName, platformId);
    }
  },

  async fetchGameCover(gameId: number): Promise<string | null> {
    try {
      const url = `${BASE_URL}/Games/Images?apikey=${API_KEY}&games_id=${gameId}&filter%5Btype%5D=boxart`;
      const response = await fetch(url);
      const json = await response.json();

      if (json.code === 200 && json.data?.images?.[gameId]) {
        const images = json.data.images[gameId];

        // Priorizar boxart front
        let boxart = images.find((img: any) =>
          img.type === "boxart" && img.side === "front"
        );

        if (!boxart && images.length > 0) {
          boxart = images[0];
        }

        if (boxart) {
          return `${CDN_URL}medium/${boxart.filename}`;
        }
      }
      return null;
    } catch (error) {
      console.warn("[Metadata] Erro ao buscar capa:", error);
      return null;
    }
  },

  getPlaceholderImage(gameName: string): string {
    const encodedName = encodeURIComponent(gameName);
    return `https://via.placeholder.com/300x400?text=${encodedName}`;
  },

  getMockMetadata(gameName: string, platform?: string): GameMetadata {
    return {
      id: Math.random().toString(36).substring(2, 10),
      nome: gameName,
      descricao: `Informacoes sobre ${gameName} carregadas localmente.`,
      plataforma: platform || "Retro",
      capa: this.getPlaceholderImage(gameName),
    };
  },

  clearCache(): void {
    metadataCache.clear();
    console.log("[Metadata] Cache limpo");
  }
};

export default metadataService;
