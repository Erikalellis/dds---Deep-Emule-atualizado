import { limparNomeRom } from "../utils/stringUtils";
import { cacheService, MetadataCache } from "./cacheService";
import { metadataService, GameMetadata } from "./metadataService";

export const metadataOrchestrator = {
  /**
   * Obtém metadados de um jogo, verificando cache primeiro e depois a API.
   */
  async getGameMetadata(fileName: string, platformId?: string): Promise<GameMetadata> {
    const cleanName = limparNomeRom(fileName);
    
    // 1. Verificar Cache
    const cached = await cacheService.get(cleanName);
    if (cached) {
      console.log(`Cache encontrado para: ${cleanName}`);
      return cached;
    }

    // 2. Buscar na API
    console.log(`Cache não encontrado. Buscando API para: ${cleanName} (${platformId || 'global'})`);
    const apiData = await metadataService.fetchMetadata(cleanName, platformId);
    
    const finalMetadata: GameMetadata = apiData || metadataService.getMockMetadata(cleanName);

    // 3. Salvar no Cache
    await cacheService.set(cleanName, {
      ...finalMetadata,
      dataCriacao: Date.now()
    });

    return finalMetadata;
  }
};
