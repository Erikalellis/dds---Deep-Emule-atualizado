import { DOCUMENT_DIR_URI, exists, stripFileScheme, toFileUri } from '@/lib/file-system';
import { inferirSistemaPorPathRemoto } from './systemTaxonomy';
import { limparNomeRom } from '../utils/stringUtils';

export type Rom = {
  id: string;
  name: string;
  system: string;
  localPath?: string;
  remotePath?: string;
  isDownloaded: boolean;
};

type RemoteEntry = {
  name?: string;
  type?: string;
  path?: string;
  system?: string;
  downloadUrl?: string;
  url?: string;
};

type RemoteListResponse = {
  data?: RemoteEntry[];
  page?: number;
  totalPages?: number;
  totalItems?: number;
};

export type RemoteQueryOptions = {
  path?: string;
  page?: number;
  limit?: number;
  search?: string;
};

export type RemoteRomsPage = {
  roms: Rom[];
  page: number;
  totalPages: number;
  totalItems: number;
};

const ROMS_API_BASE = 'https://kika-ia.deepdarkness.com.br/roms';
const ROMS_DOWNLOAD_BASE = 'https://kika-ia.deepdarkness.com.br/roms/download?path=';
const ROMS_LOCAL_DIR_DEFAULT = `${DOCUMENT_DIR_URI}roms/`;

const EXTENSOES_SUPORTADAS = new Set<string>([
  'nes', 'fds', 'unif', 'unf', 'sfc', 'smc', 'md', 'gen', 'bin', 'sms', 'gg',
  'gb', 'gbc', 'gba', 'pce', 'cue', 'chd', 'iso', 'pbp', 'n64', 'z64', 'v64', 'zip',
]);

function obterExtensao(nome: string): string {
  const semQuery = nome.split('?')[0];
  return semQuery.split('.').pop()?.toLowerCase() ?? '';
}

function normalizarNomeArquivoParaRom(nome: string): string {
  const semSeparadores = nome.replace(/[\\/]/g, '_').trim();
  const seguro = semSeparadores.replace(/[^a-zA-Z0-9._ -]/g, '_');
  const colapsado = seguro.replace(/\s+/g, ' ').trim();
  return colapsado.length > 0 ? colapsado : `rom_${Date.now()}.zip`;
}

function hashPath(remotePath: string): string {
  // Hash estável curto para evitar colisões entre nomes iguais em pastas diferentes.
  let hash = 5381;
  for (let i = 0; i < remotePath.length; i++) {
    hash = ((hash << 5) + hash) ^ remotePath.charCodeAt(i);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function ehArquivoRom(nome: string): boolean {
  return EXTENSOES_SUPORTADAS.has(obterExtensao(nome));
}

function slug(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function inferirSistema(path: string): string {
  return inferirSistemaPorPathRemoto(path);
}

function normalizarRemotePath(entry: RemoteEntry, pastaAtual?: string): string {
  const path = String(entry.path ?? entry.name ?? '').trim();
  if (!path) return '';
  if (path.includes('/')) return path;
  if (!pastaAtual) return path;
  return `${pastaAtual}/${path}`;
}

function construirId(system: string, remotePath: string): string {
  return `remote-${slug(system)}-${slug(remotePath)}`;
}

function assinatura(entries: RemoteEntry[]): string {
  return entries
    .map((entry) => `${String(entry.type ?? '')}:${String(entry.path ?? entry.name ?? '')}`)
    .sort()
    .join('|');
}

function normalizarConsultaRemota(options: RemoteQueryOptions): string {
  const parts: string[] = [];
  if (options.path?.trim()) parts.push(`path=${encodeURIComponent(options.path.trim())}`);
  if (options.page && options.page > 0) parts.push(`page=${options.page}`);
  if (options.limit && options.limit > 0) parts.push(`limit=${options.limit}`);
  if (options.search?.trim()) parts.push(`search=${encodeURIComponent(options.search.trim())}`);
  return parts.join('&');
}

async function listarRemotoPagina(options: RemoteQueryOptions = {}): Promise<{ entries: RemoteEntry[]; page: number; totalPages: number; totalItems: number }> {
  const query = normalizarConsultaRemota(options);
  const url = query ? `${ROMS_API_BASE}?${query}` : ROMS_API_BASE;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Falha ao listar ROMs remotas. HTTP ${response.status}`);
  }
  if (!response.ok) {
    throw new Error(`Falha ao listar ROMs remotas. HTTP ${response.status}`);
  }

  const data = await response.json();

  if (Array.isArray(data)) {
    return {
      entries: data as RemoteEntry[],
      page: options.page ?? 1,
      totalPages: 1,
      totalItems: data.length,
    };
  }

  const parsed = data as RemoteListResponse;
  const entries = Array.isArray(parsed.data) ? parsed.data : [];

  return {
    entries,
    page: Number(parsed.page ?? options.page ?? 1),
    totalPages: Number(parsed.totalPages ?? 1),
    totalItems: Number(parsed.totalItems ?? entries.length),
  };
}

function converterEntryParaRom(entry: RemoteEntry, pastaAtual?: string): Rom | null {
  const tipo = String(entry.type ?? '').toLowerCase();
  if (tipo === 'folder') {
    return null;
  }

  const remotePath = normalizarRemotePath(entry, pastaAtual);
  if (!remotePath) return null;

  const nome = String(entry.name ?? remotePath.split('/').pop() ?? remotePath);
  if (!ehArquivoRom(nome)) return null;

  const system = String(entry.system ?? '').trim() || inferirSistema(remotePath);

  return {
    id: construirId(system, remotePath),
    name: nome,
    system,
    remotePath,
    isDownloaded: false,
  };
}

export function resolverUrlDownloadRom(remotePath: string): string {
  return `${ROMS_DOWNLOAD_BASE}${encodeURIComponent(remotePath)}`;
}

export function resolverNomeArquivoDestinoRom(remotePath: string): string {
  const caminho = remotePath.trim().replace(/^\/+/, '');
  const nomeOrigem = caminho.split('/').filter(Boolean).pop() ?? `rom_${Date.now()}.zip`;

  // Usamos limparNomeRom para criar um nome amigável, mas mantemos o hash para evitar colisões
  const baseAmigavel = limparNomeRom(nomeOrigem).replace(/\s+/g, '_');
  const extensao = obterExtensao(nomeOrigem) || 'zip';

  return `${baseAmigavel}_${hashPath(caminho)}.${extensao}`;
}

export function resolverCaminhoLocalRom(remotePath: string, romsDir = ROMS_LOCAL_DIR_DEFAULT): string {
  return `${romsDir}${resolverNomeArquivoDestinoRom(remotePath)}`;
}

export function resolverCaminhoLocalStarterRom(remotePath: string, romsDir = ROMS_LOCAL_DIR_DEFAULT): string {
  const caminho = remotePath.trim().replace(/^\/+/, '');
  return `${romsDir}${caminho}`;
}

function normalizarParaFileUri(caminho: string): string {
  return caminho.startsWith('file://') ? caminho : toFileUri(stripFileScheme(caminho));
}

async function coletarRomsRecursivo(
  pasta: string,
  assinaturaRaiz: string,
  depth: number,
): Promise<Rom[]> {
  if (depth <= 0) return [];

  let entries: RemoteEntry[] = [];
  try {
    const resultado = await listarRemotoPagina({ path: pasta, page: 1, limit: 500 });
    entries = resultado.entries;
  } catch {
    return [];
  }

  if (entries.length === 0) return [];

  if (assinatura(entries) === assinaturaRaiz) {
    return [];
  }

  const roms: Rom[] = [];

  for (const entry of entries) {
    const tipo = String(entry.type ?? '').toLowerCase();
    const remotePath = normalizarRemotePath(entry, pasta);
    if (!remotePath) continue;

    if (tipo === 'folder') {
      const nested = await coletarRomsRecursivo(remotePath, assinaturaRaiz, depth - 1);
      roms.push(...nested);
      continue;
    }

    const rom = converterEntryParaRom(entry, pasta);
    if (rom) roms.push(rom);
  }

  return roms;
}

export const romCatalogService = {
  async fetchRemoteRomsPage(options: RemoteQueryOptions = {}): Promise<RemoteRomsPage> {
    const pagina = options.page ?? 1;
    const limite = options.limit ?? 60;

    const resultado = await listarRemotoPagina({
      path: options.path,
      page: pagina,
      limit: limite,
      search: options.search,
    });

    const roms = resultado.entries
      .map((entry) => converterEntryParaRom(entry, options.path))
      .filter((rom): rom is Rom => rom !== null);

    return {
      roms,
      page: resultado.page,
      totalPages: resultado.totalPages,
      totalItems: resultado.totalItems,
    };
  },

  async fetchRemoteRoms(): Promise<Rom[]> {
    let topLevel: RemoteEntry[] = [];

    try {
      const paginaRaiz = await listarRemotoPagina({ page: 1, limit: 500 });
      topLevel = paginaRaiz.entries;
    } catch (error) {
      console.warn('[RomCatalog] Falha ao buscar catálogo remoto', error);
      return [];
    }

    const assinaturaRaiz = assinatura(topLevel);
    const roms: Rom[] = [];

    for (const entry of topLevel) {
      const tipo = String(entry.type ?? '').toLowerCase();
      const remotePath = normalizarRemotePath(entry);
      if (!remotePath) continue;

      if (tipo === 'folder') {
        const nested = await coletarRomsRecursivo(remotePath, assinaturaRaiz, 3);
        roms.push(...nested);
        continue;
      }

      const rom = converterEntryParaRom(entry);
      if (rom) roms.push(rom);
    }

    const dedup = new Map<string, Rom>();
    roms.forEach((rom) => {
      if (!rom.remotePath) return;
      dedup.set(rom.remotePath.toLowerCase(), rom);
    });

    return Array.from(dedup.values());
  },

  async marcarInstaladas(roms: Rom[]): Promise<Rom[]> {
    const atualizadas: Rom[] = [];

    for (const rom of roms) {
      const candidatos = new Set<string>();
      if (rom.localPath) candidatos.add(rom.localPath);
      if (rom.remotePath) {
        candidatos.add(resolverCaminhoLocalStarterRom(rom.remotePath));
        candidatos.add(resolverCaminhoLocalRom(rom.remotePath));
      }

      if (candidatos.size === 0) {
        atualizadas.push(rom);
        continue;
      }

      let caminhoEncontrado: string | undefined;
      for (const caminhoLocal of candidatos) {
        if (await exists(caminhoLocal)) {
          caminhoEncontrado = caminhoLocal;
          break;
        }
      }

      atualizadas.push({
        ...rom,
        localPath: caminhoEncontrado ? normalizarParaFileUri(caminhoEncontrado) : rom.localPath,
        isDownloaded: !!caminhoEncontrado,
      });
    }

    return atualizadas;
  },
};

