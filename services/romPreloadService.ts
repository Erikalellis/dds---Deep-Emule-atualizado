import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

const ROM_PRESS_INITIALIZED_KEY = 'rom_preload_initialized';

/**
 * Obtém o caminho da pasta de aplicação onde as ROMs serão armazenadas
 */
export const getRomsBasePath = (): string => {
  if (Platform.OS === 'android') {
    // Pasta Documents do app (Documents/roms)
    return `${RNFS.DocumentDirectoryPath}/roms`;
  } else {
    // iOS
    return `${RNFS.DocumentDirectoryPath}/roms`;
  }
};

/**
 * Verifica se preload já foi feito
 */
export const isRomPreloadDone = async (): Promise<boolean> => {
  const done = await AsyncStorage.getItem(ROM_PRESS_INITIALIZED_KEY);
  return done === 'true';
};

/**
 * Marca preload como concluído
 */
const setRomPreloadDone = async (): Promise<void> => {
  await AsyncStorage.setItem(ROM_PRESS_INITIALIZED_KEY, 'true');
};

/**
 * Inicializa a biblioteca local na primeira execução.
 *
 * A arquitetura híbrida não realiza extração global de ZIPs no startup.
 * O starter pack já é copiado pelo fluxo principal e as ROMs ZIP só serão
 * descompactadas sob demanda quando o usuário abrir um jogo.
 */
export const initializeRomPreload = async (): Promise<{
  success: boolean;
  romsExtracted: number;
  error?: string;
}> => {
  try {
    const alreadyDone = await isRomPreloadDone();
    if (alreadyDone) {
      console.log('[ROM Preload] Biblioteca local já verificada anteriormente.');
      return { success: true, romsExtracted: 0 };
    }

    console.log('[ROM Preload] Verificando estrutura local sem extração global...');

    const basePath = getRomsBasePath();

    const basePathExists = await RNFS.exists(basePath);
    if (!basePathExists) {
      await RNFS.mkdir(basePath);
      console.log(`[ROM Preload] Diretório criado: ${basePath}`);
    }

    await setRomPreloadDone();
    console.log('[ROM Preload] Verificação concluída. ZIPs permanecerão compactados até o uso.');

    return { success: true, romsExtracted: 0 };
  } catch (error) {
    console.error('[ROM Preload] Erro during initialization:', error);
    return {
      success: false,
      romsExtracted: 0,
      error: error instanceof Error ? error.message : 'Erro desconhecido',
    };
  }
};

/**
 * Limpa preload (útil para debug/reinstalar ROMs)
 */
export const clearRomPreload = async (): Promise<void> => {
  await AsyncStorage.removeItem(ROM_PRESS_INITIALIZED_KEY);
  console.log('[ROM Preload] Estado de verificação limpo. A biblioteca será revalidada na próxima execução.');
};

/**
 * Obtém lista de ROMs disponíveis por console
 */
export const getRomsByConsole = async (
  consoleName?: string
): Promise<Record<string, string[]>> => {
  try {
    const basePath = getRomsBasePath();
    const basePathExists = await RNFS.exists(basePath);

    if (!basePathExists) {
      return {};
    }

    const dirs = await RNFS.readDir(basePath);
    const romGroups: Record<string, string[]> = {};

    for (const dir of dirs) {
      if (!dir.isDirectory()) continue;

      if (consoleName && dir.name !== consoleName) continue;

      try {
        const files = await RNFS.readDir(dir.path);
        const romFiles = files
          .filter(f => f.isFile() && /\.(nes|sfc|rom|bin|iso|zip|exe)$/i.test(f.name))
          .map(f => f.name);

        if (romFiles.length > 0) {
          romGroups[dir.name] = romFiles;
        }
      } catch (_) {
        // Ignorar diretórios inacessíveis
      }
    }

    return romGroups;
  } catch (error) {
    console.error('[ROM Manager] Erro ao listar ROMs:', error);
    return {};
  }
};

/**
 * Obtém estatísticas de ROMs
 */
export const getRomStats = async (): Promise<{
  totalConsoles: number;
  totalROMs: number;
  byConsole: Record<string, number>;
}> => {
  const romsByConsole = await getRomsByConsole();
  const byConsole = Object.fromEntries(
    Object.entries(romsByConsole).map(([console, roms]) => [console, roms.length])
  );

  return {
    totalConsoles: Object.keys(romsByConsole).length,
    totalROMs: Object.values(romsByConsole).reduce((sum, roms) => sum + roms.length, 0),
    byConsole,
  };
};

