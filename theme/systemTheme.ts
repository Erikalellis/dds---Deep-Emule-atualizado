export type SystemTheme = {
  color: string;
  glow: string;
  background: string;
};

export const SYSTEM_THEME: Record<string, SystemTheme> = {
  snes: {
    color: '#b19cd9',
    glow: '#e0c3fc',
    background: '#26183A',
  },
  nes: {
    color: '#ff5555',
    glow: '#ff9999',
    background: '#2B1515',
  },
  megadrive: {
    color: '#00c3ff',
    glow: '#00f0ff',
    background: '#112437',
  },
  mastersystem: {
    color: '#4dd0ff',
    glow: '#90e5ff',
    background: '#122233',
  },
  gba: {
    color: '#16A085',
    glow: '#47d2b4',
    background: '#0F2924',
  },
  gb: {
    color: '#27AE60',
    glow: '#69dc9a',
    background: '#12291A',
  },
  gbc: {
    color: '#2ECC71',
    glow: '#72ecad',
    background: '#123021',
  },
  ps1: {
    color: '#4da3ff',
    glow: '#94c8ff',
    background: '#132741',
  },
  n64: {
    color: '#1ABC9C',
    glow: '#73f0d5',
    background: '#0F2B25',
  },
  pce: {
    color: '#E84393',
    glow: '#f59ec8',
    background: '#36162A',
  },
  mame: {
    color: '#8E44AD',
    glow: '#c090d5',
    background: '#2A1833',
  },
  desconhecida: {
    color: '#64748B',
    glow: '#9aa7bb',
    background: '#1A2233',
  },
};

export function obterTemaSistema(id: string): SystemTheme {
  return SYSTEM_THEME[id] ?? SYSTEM_THEME.desconhecida;
}

