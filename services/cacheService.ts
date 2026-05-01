import AsyncStorage from "@react-native-async-storage/async-storage";

const CACHE_PREFIX = "@deep_emule_metadata_";

export interface MetadataCache {
  id: string;
  nome: string;
  descricao: string;
  plataforma: string;
  capa: string;
  dataCriacao: number;
}

export const cacheService = {
  async get(gameName: string): Promise<MetadataCache | null> {
    try {
      const key = `${CACHE_PREFIX}${gameName.toLowerCase().replace(/\s+/g, "_")}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error("Erro ao ler cache:", error);
      return null;
    }
  },

  async set(gameName: string, metadata: MetadataCache): Promise<void> {
    try {
      const key = `${CACHE_PREFIX}${gameName.toLowerCase().replace(/\s+/g, "_")}`;
      await AsyncStorage.setItem(key, JSON.stringify(metadata));
    } catch (error) {
      console.error("Erro ao salvar cache:", error);
    }
  },

  async clear(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const metadataKeys = keys.filter(key => key.startsWith(CACHE_PREFIX));
      await AsyncStorage.multiRemove(metadataKeys);
    } catch (error) {
      console.error("Erro ao limpar cache:", error);
    }
  }
};
