export const Colors = {
  background: '#0B0F1A',
  surface: '#121826',
  card: '#1A2233',

  primary: '#00E0FF',
  secondary: '#7B61FF',
  accent: '#00FF9F',

  text: '#E6EAF2',
  textMuted: '#8A93A6',

  danger: '#FF4D4F',
  warning: '#FFC857',

  border: '#2A3447',
} as const;

export const Typography = {
  title: {
    fontSize: 20,
    fontWeight: '700' as const,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
  },
  small: {
    fontSize: 12,
    fontWeight: '400' as const,
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const StatusColors = {
  idle: Colors.textMuted,
  downloading: Colors.warning,
  extracting: Colors.secondary,
  installed: Colors.accent,
} as const;

