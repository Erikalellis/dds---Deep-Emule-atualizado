/**
 * Serviço para buscar metadados de jogos na API TheGamesDB.
 */

export interface GameMetadata {
  id: string;
  nome: string;
  descricao: string;
  plataforma: string;
  capa: string;
}

const API_KEY = "19f37aba60c14330a46c2b9dc7809dd2f53947cf0444a58e6593218a27cfc977";
const BASE_URL = "https://api.thegamesdb.net/v1";
const IMAGE_BASE_URL = "https://legacy.thegamesdb.net/banners/"; // URL para imagens antigas se necessário
const CDN_URL = "https://cdn.thegamesdb.net/images/medium/"; // URL padrão do CDN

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

export const metadataService = {
  async fetchMetadata(gameName: string, platformId?: string): Promise<GameMetadata | null> {
    try {
      const tid = platformId ? PLATFORM_MAP[platformId.toLowerCase()] : null;
      const platformQuery = tid ? `&platform=${tid}` : "";
      
      const url = `${BASE_URL}/Games/ByGameName?apikey=${API_KEY}&name=${encodeURIComponent(gameName)}${platformQuery}`;
      
      console.log(`[Metadata] Buscando: ${gameName} (${platformId || 'Global'})`);
      
      const response = await fetch(url);
      const json = await response.json();

      if (json.code === 200 && json.data && json.data.games && json.data.games.length > 0) {
        const game = json.data.games[0];

        // Buscar imagem de capa
        const cover = await this.fetchGameCover(game.id);

        return {
          id: String(game.id),
          nome: game.game_title,
          descricao: game.overview || "Sem descrição disponível.",
          plataforma: platformId || "Retro",
          capa: cover || `https://via.placeholder.com/300x400.png?text=${encodeURIComponent(game.game_title)}`
        };
      }
      
      return this.getMockMetadata(gameName);
      
    } catch (error) {
      console.error("[Metadata] Erro na API:", error);
      return this.getMockMetadata(gameName);
    }
  },

  async fetchGameCover(gameId: number): Promise<string | null> {
    try {
      const url = `${BASE_URL}/Games/Images?apikey=${API_KEY}&games_id=${gameId}&filter%5Btype%5D=boxart`;
      const response = await fetch(url);
      const json = await response.json();

      if (json.code === 200 && json.data && json.data.images && json.data.images[gameId]) {
        const images = json.data.images[gameId];
        // Preferir front cover
        const boxart = images.find((img: any) => img.type === "boxart" && img.side === "front") || images[0];
        if (boxart) {
          return `${CDN_URL}${boxart.filename}`;
        }
      }
      return null;
    } catch (error) {
      console.warn("[Metadata] Erro ao buscar capa:", error);
      return null;
    }
  },

  getMockMetadata(gameName: string): GameMetadata {
    return {
      id: Math.random().toString(36).substr(2, 9),
      nome: gameName,
      descricao: `Informações sobre ${gameName} carregadas localmente.`,
      plataforma: "Retro",
      capa: `https://via.placeholder.com/300x400.png?text=${encodeURIComponent(gameName)}`
    };
  }
};
