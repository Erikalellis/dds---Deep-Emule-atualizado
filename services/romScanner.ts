import { metadataOrchestrator } from './metadataOrchestrator';
import { GameMetadata } from './metadataService';
import { readDirectory, statPath } from '@/lib/file-system';
import { gerenciadorEmulador } from '@/lib/libretro-emulador';
import { Rom } from './romCatalogService';

import { limparNomeRom } from '../utils/stringUtils';

export interface ScannedGame extends GameMetadata {
  caminhoArquivo: string;
  extensao: string;
  source: 'local' | 'remote';
  localPath?: string;
  remotePath?: string;
  isDownloaded: boolean;
  publisher?: string;
  year?: string;
}


export const romScanner = {
  converterRomRemota(rom: Rom): ScannedGame {
    const extensao = rom.name.split('.').pop()?.toLowerCase() ?? '';
    const caminho = rom.localPath ?? rom.remotePath ?? rom.name;
    const nomeLimpo = limparNomeRom(rom.name);

    return {
      id: rom.id,
      nome: nomeLimpo,
      descricao: '',
      plataforma: rom.system,
      capa: '',
      caminhoArquivo: caminho,
      extensao,
      source: rom.isDownloaded ? 'local' : 'remote',
      localPath: rom.localPath,
      remotePath: rom.remotePath,
      isDownloaded: rom.isDownloaded,
    };
  },

  inferirPlataformaPorExtensao(extensao: string, uri?: string): string {
    const ext = extensao.toLowerCase();

    // Se for ZIP, 7Z ou BIN, tentamos inferir pelo nome da pasta pai presente na URI
    if (ext === 'zip' || ext === '7z' || ext === 'bin' || ext === 'iso') {
        const pathParts = decodeURIComponent(uri ?? '').split(/[\/\\]/);
        // Procurar em partes do caminho por nomes de sistema conhecidos
        for (let i = pathParts.length - 1; i >= 0; i--) {
            const part = pathParts[i].toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (part === 'SNES' || part === 'SFC' || part === 'SUPERNINTENDO') return 'SNES';
            if (part === 'NES' || part === 'FDS' || part === 'NINTENDO') return 'NES';
            if (part === 'GBA' || part === 'GAMEBOYADVANCE') return 'Game Boy Advance';
            if (part === 'GB' || part === 'GAMEBOY') return 'Game Boy';
            if (part === 'GBC' || part === 'GAMEBOYCOLOR') return 'Game Boy Color';
            if (part === 'N64' || part === 'NINTENDO64') return 'Nintendo 64';
            if (part === 'PS1' || part === 'PSX' || part === 'PLAYSTATION') return 'PlayStation';
            if (part === 'MD' || part === 'GENESIS' || part === 'MEGADRIVE') return 'Mega Drive';
            if (part === 'SMS' || part === 'MASTERSYSTEM') return 'Master System';
            if (part === 'GG' || part === 'GAMEGEAR') return 'Game Gear';
            if (part === 'PCE' || part === 'PCEGINE' || part === 'TURBOGRAFX') return 'PC Engine';
            if (part === 'NEOGEO' || part === 'SNK') return 'Neo Geo';
        }
    }

    const mapa: Record<string, string> = {
      nes: 'NES',
      fds: 'NES',
      unif: 'NES',
      unf: 'NES',
      sfc: 'SNES',
      smc: 'SNES',
      md: 'Mega Drive',
      gen: 'Mega Drive',
      sms: 'Master System',
      gg: 'Master System',
      gb: 'Game Boy',
      gbc: 'Game Boy Color',
      gba: 'Game Boy Advance',
      cue: 'PlayStation',
      chd: 'PlayStation',
      iso: 'PlayStation',
      pbp: 'PlayStation',
      n64: 'Nintendo 64',
      z64: 'Nintendo 64',
      v64: 'Nintendo 64',
      pce: 'PC Engine',
      ws: 'WonderSwan',
      wsc: 'WonderSwan',
    };
    return mapa[ext] ?? 'Desconhecida';
  },

  normalizarPlataforma(metadata: GameMetadata, extensao: string, uri?: string): string {
    const plataforma = (metadata.plataforma ?? '').trim();
    if (!plataforma || plataforma.toLowerCase() === 'desconhecida') {
      return this.inferirPlataformaPorExtensao(extensao, uri);
    }
    return plataforma;
  },

  /**
   * Escaneia um diretório em busca de ROMs e busca seus metadados.
   */
  async scanRoms(path: string): Promise<ScannedGame[]> {
    return this.scanLocalRomsRecursivo(path);
  },

  async scanSafRoms(): Promise<ScannedGame[]> {
    try {
      console.log('[Scanner] Iniciando varredura SAF ultra-rápida...');
      const entries = await gerenciadorEmulador.listarRomsDaPastaSafComNomes();
      const jogos: ScannedGame[] = [];

      for (const entry of entries) {
        const nomeArquivo = entry.name;
        const extensao = nomeArquivo.split('.').pop()?.toLowerCase() || '';
        const nomeLimpo = limparNomeRom(nomeArquivo);

        // Retornamos os dados básicos IMEDIATAMENTE sem copiar o arquivo e sem esperar API
        // A busca de metadados será feita sob demanda na UI (Lazy Loading)
        jogos.push({
          id: entry.uri,
          nome: nomeLimpo,
          descricao: '',
          plataforma: this.inferirPlataformaPorExtensao(extensao, entry.uri),
          capa: '',
          caminhoArquivo: entry.uri,
          extensao,
          source: 'local',
          isDownloaded: true,
        });
      }

      console.log(`[Scanner] Varredura concluída. Encontrados ${jogos.length} jogos.`);
      return jogos;
    } catch (error) {
      console.error('Erro ao escanear pasta SAF:', error);
      return [];
    }
  },

  async scanLocalRomsRecursivo(path: string): Promise<ScannedGame[]> {
    try {
      const dirInfo = await statPath(path);
      if (!dirInfo.exists || !dirInfo.isDirectory) {
        console.log(`Diretório não encontrado: ${path}`);
        return [];
      }

      const romExtensions = [
        'nes', 'fds', 'unif', 'unf',
        'sfc', 'smc', 'swc', 'fig',
        'md', 'gen', 'bin', 'sms', 'gg',
        'gb', 'gbc', 'gba',
        'pce', 'sgx',
        'cue', 'chd', 'iso', 'pbp', 'zip', '7z',
        'n64', 'z64', 'v64',
        'neo', 'ngc', 'rom'
      ];
      const romFiles: string[] = [];
      await this.coletarArquivosRecursivo(path, romExtensions, romFiles);

      console.log(`Encontradas ${romFiles.length} ROMs em ${path}`);

      const scannedGames: ScannedGame[] = [];

      // Processamento sequencial para evitar sobrecarga de API/Memória conforme requisito
      for (const romPath of romFiles) {
        try {
          const fileName = romPath.split('/').pop() ?? romPath;
          const extensao = fileName.split('.').pop()?.toLowerCase() || "";
          const metadata = await this.metadataSeguro(fileName, this.inferirPlataformaPorExtensao(extensao));
          const nomeLimpo = limparNomeRom(fileName);

          scannedGames.push({
            ...metadata,
            nome: nomeLimpo,
            plataforma: this.normalizarPlataforma(metadata, extensao),
            caminhoArquivo: romPath,
            extensao,
            source: 'local',
            localPath: romPath,
            isDownloaded: true,
          });
        } catch (err) {
          const fileName = romPath.split('/').pop() ?? romPath;
          const nomeLimpo = limparNomeRom(fileName);
          console.error(`Erro ao processar ROM ${fileName}:`, err);
          // Fallback básico se falhar tudo
          scannedGames.push({
            id: fileName,
            nome: nomeLimpo,
            descricao: "",
            plataforma: "Desconhecida",
            capa: "",
            caminhoArquivo: romPath,
            extensao: fileName.split('.').pop()?.toLowerCase() || "",
            source: 'local',
            localPath: romPath,
            isDownloaded: true,
          });
        }
      }

      return scannedGames;
    } catch (error) {
      console.error("Erro ao escanear ROMs:", error);
      return [];
    }
  },

  async coletarArquivosRecursivo(basePath: string, extensoes: string[], arquivos: string[]): Promise<void> {
    const entradas = await readDirectory(basePath);

    for (const entrada of entradas) {
      const caminho = entrada.path.replace(/\\/g, '/');
      if (entrada.isDirectory()) {
        await this.coletarArquivosRecursivo(`${caminho}/`, extensoes, arquivos);
        continue;
      }

      const ext = entrada.name.split('.').pop()?.toLowerCase();
      if (ext && extensoes.includes(ext)) {
        arquivos.push(`file://${caminho}`);
      }
    }
  },

  async metadataSeguro(fileName: string, platformId?: string): Promise<GameMetadata> {
    try {
      return await metadataOrchestrator.getGameMetadata(fileName, platformId);
    } catch {
      return {
        id: fileName,
        nome: fileName,
        descricao: '',
        plataforma: 'Desconhecida',
        capa: '',
      };
    }
  },
};
