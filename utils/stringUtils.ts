/**
* Deep Emule 2026 - Utilitários de Strings Ultra-Otimizados
* @module stringUtils
* @description Manipulação avançada de nomes de ROMs com suporte a múltiplos formatos e padrões
* @version 3.0.0
* @since 2026-05-07
*/

// ==================== TIPOS E CONSTANTES ====================

interface RomMetadata {
    nomeOriginal: string;
nomeLimpo: string;
console: string;
regiao?: Regiao;
isHack?: boolean;
isTranslated?: boolean;
isRev?: boolean;
year?: number;
publisher?: string;
tags: string[];
score: number; // 0-100 qualidade do nome
}

enum Regiao {
USA = 'USA',
JAPAN = 'JAPAN',
EUROPE = 'EUROPE',
BRAZIL = 'BRAZIL',
ASIA = 'ASIA',
WORLD = 'WORLD',
UNKNOWN = 'UNKNOWN'
}

enum RomStatus {
GOOD = 'good',
BAD = 'bad',
DUMPED = 'dumped',
FIXED = 'fixed',
TRAINER = 'trainer',
HACKED = 'hacked',
TRANSLATED = 'translated',
PROTOTYPE = 'prototype',
SAMPLE = 'sample',
UNKNOWN = 'unknown'
}

interface RegiaoInfo {
code: string;
nome: string;
bandeira: string;
prioridade: number;
}

// ==================== CONSTANTES AVANÇADAS ====================

const REGIOES: Record<string, RegiaoInfo> = {
'USA': { code: 'USA', nome: 'América do Norte', bandeira: '🇺🇸', prioridade: 1 },
'JAPAN': { code: 'JPN', nome: 'Japão', bandeira: '🇯🇵', prioridade: 2 },
'JAPANESE': { code: 'JPN', nome: 'Japão', bandeira: '🇯🇵', prioridade: 2 },
'J': { code: 'JPN', nome: 'Japão', bandeira: '🇯🇵', prioridade: 2 },
'EUROPE': { code: 'EUR', nome: 'Europa', bandeira: '🇪🇺', prioridade: 3 },
'E': { code: 'EUR', nome: 'Europa', bandeira: '🇪🇺', prioridade: 3 },
'BRAZIL': { code: 'BRA', nome: 'Brasil', bandeira: '🇧🇷', prioridade: 4 },
'BR': { code: 'BRA', nome: 'Brasil', bandeira: '🇧🇷', prioridade: 4 },
'ASIA': { code: 'ASIA', nome: 'Ásia', bandeira: '🌏', prioridade: 5 },
'WORLD': { code: 'WORLD', nome: 'Mundial', bandeira: '🌍', prioridade: 6 },
'W': { code: 'WORLD', nome: 'Mundial', bandeira: '🌍', prioridade: 6 },
};

const STATUS_MAP: Record<string, RomStatus> = {
'[!]': RomStatus.GOOD,
'[b]': RomStatus.BAD,
'[f]': RomStatus.FIXED,
'[t]': RomStatus.TRAINER,
'[h]': RomStatus.HACKED,
'[T]': RomStatus.TRANSLATED,
'[p]': RomStatus.PROTOTYPE,
'[S]': RomStatus.SAMPLE,
};

const CONSOLES_KNOWN: Record<string, string[]> = {
'NES': ['NES', 'NINTENDO', 'NINTENDINHO'],
'SNES': ['SNES', 'SUPER NINTENDO', 'SFC', 'SUPER FAMICOM'],
'N64': ['N64', 'NINTENDO 64'],
'GB': ['GB', 'GAME BOY', 'DMG'],
'GBC': ['GBC', 'GAME BOY COLOR'],
'GBA': ['GBA', 'GAME BOY ADVANCE'],
'PS1': ['PS1', 'PSX', 'PLAYSTATION', 'PLAYSTATION 1'],
'PS2': ['PS2', 'PLAYSTATION 2'],
'MD': ['MD', 'MEGA DRIVE', 'GENESIS', 'GEN', 'SEGA GENESIS'],
'SMS': ['SMS', 'MASTER SYSTEM', 'SEGA MASTER SYSTEM'],
'GG': ['GG', 'GAME GEAR'],
'NG': ['NG', 'NEO GEO', 'NEOGEO'],
'PCE': ['PCE', 'PC ENGINE', 'TURBOGRAFX'],
};

const LIXOS_GLOBAIS = new Set([
'primary', 'download', 'dds', 'roms', 'byalvro', 'dds-roms', 'dds_roms',
'mediafire', 'mega', 'google', 'drive', 'upload', 'temp', 'cache',
'downloads', 'documents', 'desktop', 'download', 'torrent', 'cracked',
'repack', 'gog', 'steamrip', 'scene', 'p2p', 'webrip', 'hack', 'patch'
]);

const PALAVRAS_PROIBIDAS = new Set([
'the', 'and', 'of', 'for', 'with', 'by', 'at', 'in', 'on', 'to',
'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being'
]);

// ==================== FUNÇÕES PRINCIPAIS ====================

/**
* Limpa o nome da ROM com algoritmo avançado de detecção
* @param nomeArquivo - Nome original do arquivo
* @param options - Opções de limpeza
* @returns Nome limpo e processado
*/
export const limparNomeRom = (
nomeArquivo: string,
options?: { keepRegion?: boolean; keepStatus?: boolean; verbose?: boolean }
): string => {
if (!nomeArquivo) return "Desconhecido";

  let nome = nomeArquivo;

  // 1. Remover caminhos e extensões
  nome = nome.replace(/^.*[\\/]/, ''); // Path
  nome = nome.replace(/\.[^/.]+$/, ''); // Extensão

  // 2. Normalização inicial
  nome = nome
    .replace(/\[[^\]]*\]|\([^\)]*\)/g, (match) => {
      // Preservar região e status se solicitado
      if (options?.keepRegion && REGIOES[match.replace(/[\[\]()]/g, '')]) return match;
      if (options?.keepStatus && STATUS_MAP[match]) return match;
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();

  // 3. Split e filtragem inteligente
  let partes = nome.split(/[_\s-]+/).filter(p => p.length > 0);

  // 4. Remover lixos conhecidos (case-insensitive)
  const antesRemocao = partes.length;
  partes = partes.filter(parte => !LIXOS_GLOBAIS.has(parte.toLowerCase()));

  // Se removeu muita coisa, tentar estratégia alternativa
  if (partes.length < 2 && antesRemocao > 3) {
    partes = nome.split(/[_\s-]+/).slice(-Math.min(3, antesRemocao));
  }

  // 5. Remover siglas de consoles do início
  const siglasDetectadas: string[] = [];
  while (partes.length > 0) {
    const upperParte = partes[0].toUpperCase();
    const consoleMatch = Object.entries(CONSOLES_KNOWN).find(
      ([_, siglas]) => siglas.some(sigla => sigla === upperParte)
    );

    if (consoleMatch) {
      siglasDetectadas.push(partes.shift()!);
    } else {
      break;
    }
  }

  // 6. Remover palavras comuns e muito curtas
  partes = partes.filter(parte =>
    parte.length > 1 &&
    !PALAVRAS_PROIBIDAS.has(parte.toLowerCase())
  );

  // 7. Reconstruir o nome
  nome = partes.join(' ');

  // 8. Limpeza final de caracteres especiais
  nome = nome
    .replace(/[`~!@#$%^&*()_+={}[\]|\\:;"'<>,.?/]/g, ' ') // Pontuação
    .replace(/\s{2,}/g, ' ') // Múltiplos espaços
    .trim();

  // 9. Capitalização inteligente
  nome = nome.split(' ').map(word => {
    if (word.length > 2) {
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }
    return word.toUpperCase();
  }).join(' ');

  // 10. Fallback seguro
  if (nome.length < 2) {
    nome = nomeArquivo
      .replace(/\.[^/.]+$/, '')
      .replace(/[_-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return nome;
};

/**
 * Extrai metadados avançados da ROM
 * @param nomeArquivo - Nome do arquivo da ROM
 * @returns Metadados completos da ROM
 */
export const extrairMetadadosRom = (nomeArquivo: string): RomMetadata => {
  const metadata: RomMetadata = {
    nomeOriginal: nomeArquivo,
    nomeLimpo: '',
    console: 'Desconhecido',
    tags: [],
    score: 0
  };

  if (!nomeArquivo) return metadata;

  // 1. Detectar região
  const regiaoMatch = nomeArquivo.match(/\(([^)]+)\)|\[([^\]]+)\]/);
  if (regiaoMatch) {
    const regiaoCode = (regiaoMatch[1] || regiaoMatch[2]).toUpperCase();
    const regiaoInfo = REGIOES[regiaoCode] || REGIOES[Object.keys(REGIOES).find(
      k => regiaoCode.includes(k)
    ) || ''];

    if (regiaoInfo) {
      metadata.regiao = regiaoInfo.code as Regiao;
      metadata.tags.push(`region:${regiaoInfo.code}`);
    }
  }

  // 2. Detectar status da ROM
  for (const [pattern, status] of Object.entries(STATUS_MAP)) {
    if (nomeArquivo.includes(pattern)) {
      metadata.tags.push(`status:${status}`);
      if (status === RomStatus.HACKED) metadata.isHack = true;
      if (status === RomStatus.TRANSLATED) metadata.isTranslated = true;
      break;
    }
  }

  // 3. Detectar revisões
  const revMatch = nomeArquivo.match(/Rev\s?(\d+)/i);
  if (revMatch) {
    metadata.isRev = true;
    metadata.tags.push(`rev:${revMatch[1]}`);
  }

  // 4. Detectar ano
  const yearMatch = nomeArquivo.match(/\b(19[0-9]{2}|20[0-9]{2})\b/);
  if (yearMatch) {
    metadata.year = parseInt(yearMatch[1]);
    metadata.tags.push(`year:${metadata.year}`);
  }

  // 5. Detectar console
  const nomeUpper = nomeArquivo.toUpperCase();
  for (const [console, siglas] of Object.entries(CONSOLES_KNOWN)) {
    if (siglas.some(sigla => nomeUpper.includes(sigla))) {
      metadata.console = console;
      metadata.tags.push(`console:${console}`);
      break;
    }
  }

  // 6. Calcular score de qualidade
  let score = 100;
  if (metadata.tags.includes(`status:${RomStatus.GOOD}`)) score += 10;
  if (metadata.tags.includes(`status:${RomStatus.BAD}`)) score -= 30;
  if (metadata.isHack) score -= 15;
  if (metadata.isTranslated) score -= 5;
  if (metadata.isRev) score += 5;
  if (metadata.regiao === Regiao.USA) score += 5;
  if (metadata.regiao === Regiao.JAPAN) score += 3;
  metadata.score = Math.min(100, Math.max(0, score));

  // 7. Limpar o nome final
  metadata.nomeLimpo = limparNomeRom(nomeArquivo);

  return metadata;
};

/**
 * Formata nome da ROM com sistema e metadados
 * @param nome - Nome da ROM ou arquivo
 * @param sistema - Sistema/console
 * @param options - Opções de formatação
 * @returns Nome formatado
 */
export const formatarNomeComSistema = (
  nome: string,
  sistema: string,
  options?: { showRegion?: boolean; showStatus?: boolean; short?: boolean }
): string => {
  const nomeLimpo = limparNomeRom(nome);
  const sistemaFormatado = options?.short
    ? sistema.slice(0, 3).toUpperCase()
    : sistema;

  if (options?.showRegion) {
    const metadata = extrairMetadadosRom(nome);
    if (metadata.regiao && metadata.regiao !== Regiao.UNKNOWN) {
      const regiaoInfo = REGIOES[metadata.regiao];
      return `${nomeLimpo} (${sistemaFormatado}) ${regiaoInfo?.bandeira || ''}`;
    }
  }

  return `${nomeLimpo} - ${sistemaFormatado}`;
};

/**
 * Compara dois nomes de ROM e retorna similaridade
 * @param nome1 - Primeiro nome
 * @param nome2 - Segundo nome
 * @returns Score de similaridade (0-1)
 */
export const similaridadeNomeRom = (nome1: string, nome2: string): number => {
  const clean1 = limparNomeRom(nome1).toLowerCase();
  const clean2 = limparNomeRom(nome2).toLowerCase();

  if (clean1 === clean2) return 1;
  if (clean1.includes(clean2) || clean2.includes(clean1)) return 0.9;

  // Algoritmo de similaridade simples (pode ser substituído por Levenshtein)
  const palavras1 = new Set(clean1.split(' '));
  const palavras2 = new Set(clean2.split(' '));
  const intersecao = new Set([...palavras1].filter(x => palavras2.has(x)));

  return intersecao.size / Math.max(palavras1.size, palavras2.size);
};

/**
 * Agrupa ROMs por nome base (para identificar múltiplas versões)
 * @param roms - Lista de nomes de ROMs
 * @returns Grupo de ROMs por nome base
 */
export const agruparRomsPorNome = (roms: string[]): Map<string, string[]> => {
  const grupos = new Map<string, string[]>();

  for (const rom of roms) {
    const nomeBase = limparNomeRom(rom);
    if (!grupos.has(nomeBase)) {
      grupos.set(nomeBase, []);
    }
    grupos.get(nomeBase)!.push(rom);
  }

  return grupos;
};

/**
 * Encontra a melhor versão de uma ROM (priorizando [!] good dump)
 * @param roms - Lista de nomes de ROMs do mesmo jogo
 * @returns Melhor versão da ROM
 */
export const encontrarMelhorVersao = (roms: string[]): string => {
  if (roms.length === 0) return '';
  if (roms.length === 1) return roms[0];

  // Prioridade: [!] > [f] > [t] > [h] > outros
  const prioridade = (rom: string): number => {
    if (rom.includes('[!]')) return 100;
    if (rom.includes('[f]')) return 80;
    if (rom.includes('[t]')) return 60;
    if (rom.includes('[h]')) return 40;
    if (rom.includes('[b]')) return 10;
    return 50;
  };

  return roms.reduce((best, current) =>
    prioridade(current) > prioridade(best) ? current : best
  );
};

/**
 * Normaliza nome para busca (removendo acentos e caracteres especiais)
 * @param nome - Nome original
 * @returns Nome normalizado para busca
 */
export const normalizarParaBusca = (nome: string): string => {
  return nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/[^a-z0-9\s]/g, ' ') // Remove caracteres especiais
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Extrai nome do jogo de uma ROM (priorizando nome limpo)
 * @param nomeArquivo - Nome do arquivo
 * @returns Nome do jogo
 */
export const extrairNomeJogo = (nomeArquivo: string): string => {
  const metadata = extrairMetadadosRom(nomeArquivo);
  return metadata.nomeLimpo;
};

/**
 * Verifica se duas ROMs são do mesmo jogo
 * @param rom1 - Primeira ROM
 * @param rom2 - Segunda ROM
 * @returns true se forem do mesmo jogo
 */
export const isMesmoJogo = (rom1: string, rom2: string): boolean => {
  const nomeBase1 = limparNomeRom(rom1);
  const nomeBase2 = limparNomeRom(rom2);

  return similaridadeNomeRom(nomeBase1, nomeBase2) > 0.7;
};

/**
 * Gera slug para URL a partir do nome da ROM
 * @param nome - Nome da ROM
 * @returns Slug amigável para URL
 */
export const gerarSlug = (nome: string): string => {
  const nomeLimpo = limparNomeRom(nome);
  return nomeLimpo
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * Cache para operações caras
 */
const cacheLimpeza = new Map<string, string>();

/**
 * Versão com cache da função de limpeza
 */
export const limparNomeRomCached = (nomeArquivo: string): string => {
  if (cacheLimpeza.has(nomeArquivo)) {
    return cacheLimpeza.get(nomeArquivo)!;
  }

  const resultado = limparNomeRom(nomeArquivo);
  if (cacheLimpeza.size < 1000) { // Limitar tamanho do cache
    cacheLimpeza.set(nomeArquivo, resultado);
  }

  return resultado;
};

/**
 * Limpa o cache de nomes
 */
export const limparCacheNomes = (): void => {
  cacheLimpeza.clear();
};

// ==================== EXPORTAÇÕES ADICIONAIS ====================

export type { RomMetadata };
export { Regiao, RomStatus };