import { ScannedGame } from './romScanner';
import type { ImageSourcePropType } from 'react-native';
import { obterTemaSistema } from '@/theme/systemTheme';

export type SystemPresentation = {
  id: string;
  label: string;
  icon: string;
  iconSource?: ImageSourcePropType;
  color: string;
};

const ICON_PACK: Partial<Record<string, ImageSourcePropType>> = {
  nes: require('../Icon Pack/NES.png'),
  snes: require('../Icon Pack/SNES.png'),
  megadrive: require('../Icon Pack/MD_GEN.png'),
  mastersystem: require('../Icon Pack/SMS.png'),
  gba: require('../Icon Pack/GBA.png'),
  gb: require('../Icon Pack/GB.png'),
  gbc: require('../Icon Pack/GBC_1.png'),
  ps1: require('../Icon Pack/PS1.png'),
  n64: require('../Icon Pack/N64.png'),
  pce: require('../Icon Pack/PCE.png'),
  mame: require('../Icon Pack/MAME.png'),
  dreamcast: require('../Icon Pack/DC.png'),
  saturn: require('../Icon Pack/SAT_1.png'),
  nds: require('../Icon Pack/NDS.png'),
  psp: require('../Icon Pack/PSP.png'),
  ps2: require('../Icon Pack/PS2.png'),
  ws: require('../Icon Pack/WS.png'),
  lynx: require('../Icon Pack/LYNX.png'),
  ngpc: require('../Icon Pack/NGPC.png'),
  vita: require('../Icon Pack/VITA.png'),
  gc: require('../Icon Pack/GC.png'),
  atari2600: require('../Icon Pack/WS.png'),
  neogeo: require('../Icon Pack/WS.png'),
  zxspectrum: require('../Icon Pack/WS.png'),
  desconhecida: require('../Icon Pack/WS.png'),
};

const MAIN_APP_ICON: ImageSourcePropType = require('../Icon Pack/WS.png');

const SYSTEM_PRESET: Record<string, Omit<SystemPresentation, 'id'>> = {
  nes: { label: 'NES', icon: '🎮', color: '#E74C3C' },
  snes: { label: 'SNES', icon: '🕹️', color: '#9B59B6' },
  megadrive: { label: 'Mega Drive', icon: '🌀', color: '#3498DB' },
  mastersystem: { label: 'Master System', icon: '🔌', color: '#E67E22' },
  gba: { label: 'Game Boy Advance', icon: '📱', color: '#27AE60' },
  gb: { label: 'Game Boy', icon: '📟', color: '#2ECC71' },
  gbc: { label: 'Game Boy Color', icon: '🟩', color: '#16A085' },
  ps1: { label: 'PlayStation', icon: '💿', color: '#2C3E50' },
  n64: { label: 'Nintendo 64', icon: '⭐', color: '#2980B9' },
  pce: { label: 'PC Engine', icon: '🚀', color: '#E84393' },
  dreamcast: { label: 'Dreamcast', icon: '💠', color: '#5DADE2' },
  saturn: { label: 'Sega Saturn', icon: '🪐', color: '#8E44AD' },
  nds: { label: 'Nintendo DS', icon: '🧷', color: '#90A4AE' },
  psp: { label: 'PSP', icon: '🎴', color: '#7F8C8D' },
  ps2: { label: 'PlayStation 2', icon: '💎', color: '#34495E' },
  ws: { label: 'WonderSwan', icon: '📺', color: '#BDC3C7' },
  lynx: { label: 'Atari Lynx', icon: '🐆', color: '#F39C12' },
  ngpc: { label: 'Neo Geo Pocket', icon: '🧿', color: '#D35400' },
  vita: { label: 'PS Vita', icon: '🕶️', color: '#2980B9' },
  gc: { label: 'GameCube', icon: '🔷', color: '#5C6BC0' },
  atari2600: { label: 'Atari 2600', icon: '🕹️', color: '#A04000' },
  neogeo: { label: 'Neo Geo', icon: '⚔️', color: '#C0392B' },
  mame: { label: 'MAME', icon: '🧩', color: '#F1C40F' },
  zxspectrum: { label: 'ZX Spectrum', icon: '🌈', color: '#E74C3C' },
  desconhecida: { label: 'Desconhecida', icon: '❓', color: '#64748B' },
};

const ALIAS_TO_ID: Record<string, string> = {
  nes: 'nes',
  'nintendo entertainment system': 'nes',
  'nintendo nes': 'nes',
  snes: 'snes',
  'super nintendo': 'snes',
  'super nintendo entertainment system': 'snes',
  'nintendo snes': 'snes',
  'mega drive': 'megadrive',
  genesis: 'megadrive',
  'sega genesis': 'megadrive',
  'sega mega drive': 'megadrive',
  'sega mega drive sega genesis': 'megadrive',
  'sega mega drive (sega genesis)': 'megadrive',
  'master system': 'mastersystem',
  'sega master system': 'mastersystem',
  gba: 'gba',
  'game boy advance': 'gba',
  'gameboy advance': 'gba',
  gb: 'gb',
  'game boy': 'gb',
  gameboy: 'gb',
  gbc: 'gbc',
  'game boy color': 'gbc',
  'gameboy color': 'gbc',
  ps1: 'ps1',
  playstation: 'ps1',
  'sony playstation': 'ps1',
  'playstation 1': 'ps1',
  n64: 'n64',
  'nintendo 64': 'n64',
  'pc engine': 'pce',
  turbografx: 'pce',
  'turbografx 16': 'pce',
  dreamcast: 'dreamcast',
  dc: 'dreamcast',
  'sega dreamcast': 'dreamcast',
  saturn: 'saturn',
  'sega saturn': 'saturn',
  nds: 'nds',
  'nintendo ds': 'nds',
  'nintendo dual screen': 'nds',
  psp: 'psp',
  'playstation portable': 'psp',
  ps2: 'ps2',
  'playstation 2': 'ps2',
  ws: 'ws',
  wonderswan: 'ws',
  lynx: 'lynx',
  'atari lynx': 'lynx',
  ngpc: 'ngpc',
  'neo geo pocket': 'ngpc',
  vita: 'vita',
  'ps vita': 'vita',
  gc: 'gc',
  gamecube: 'gc',
  'atari 2600': 'atari2600',
  'neo geo': 'neogeo',
  mame: 'mame',
  'zx spectrum': 'zxspectrum',
  desconhecida: 'desconhecida',
};

const SYSTEM_ORDER = [
  'nes',
  'snes',
  'megadrive',
  'mastersystem',
  'gba',
  'gb',
  'gbc',
  'ps1',
  'n64',
  'pce',
  'dreamcast',
  'saturn',
  'nds',
  'psp',
  'ps2',
  'ws',
  'lynx',
  'ngpc',
  'vita',
  'gc',
  'atari2600',
  'neogeo',
  'mame',
  'zxspectrum',
  'desconhecida',
] as const;

export function normalizarTextoSistema(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizarIdSistema(valor: string): string {
  const base = normalizarTextoSistema(valor);
  return ALIAS_TO_ID[base] ?? (base || 'desconhecida');
}

export function obterApresentacaoSistema(valor: string): SystemPresentation {
  const id = normalizarIdSistema(valor);
  const preset = SYSTEM_PRESET[id];
  if (preset) {
    return { id, ...preset, iconSource: ICON_PACK[id] ?? MAIN_APP_ICON };
  }

  const texto = valor.trim();
  return {
    id,
    label: texto || 'Desconhecida',
    icon: '🎲',
    iconSource: ICON_PACK[id] ?? MAIN_APP_ICON,
    color: '#64748B',
  };
}

export function inferirSistemaPorPathRemoto(path: string): string {
  const partes = path.split('/').filter(Boolean);
  const base = (partes[0] ?? 'Desconhecida').trim();
  return obterApresentacaoSistema(base).label;
}

export function ordenarIdsSistema(a: string, b: string): number {
  const idxA = SYSTEM_ORDER.indexOf(a as any);
  const idxB = SYSTEM_ORDER.indexOf(b as any);
  if (idxA >= 0 && idxB >= 0) return idxA - idxB;
  if (idxA >= 0) return -1;
  if (idxB >= 0) return 1;
  return a.localeCompare(b);
}

export function agruparJogosPorSistema(jogos: ScannedGame[]): Array<{
  sistema: SystemPresentation;
  jogos: ScannedGame[];
}> {
  const grouped = new Map<string, { sistema: SystemPresentation; jogos: ScannedGame[] }>();

  jogos.forEach((jogo) => {
    const sistema = obterApresentacaoSistema(jogo.plataforma);
    const atual = grouped.get(sistema.id);
    if (atual) {
      atual.jogos.push(jogo);
      return;
    }

    grouped.set(sistema.id, {
      sistema,
      jogos: [jogo],
    });
  });

  return Array.from(grouped.values())
    .sort((a, b) => ordenarIdsSistema(a.sistema.id, b.sistema.id))
    .map((grupo) => ({
      ...grupo,
      jogos: grupo.jogos.sort((x, y) => x.nome.localeCompare(y.nome)),
    }));
}

export function particionarEmLinhas<T>(items: T[], chunkSize = 2): T[][] {
  const linhas: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    linhas.push(items.slice(i, i + chunkSize));
  }
  return linhas;
}

