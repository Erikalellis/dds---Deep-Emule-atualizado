export const Colors = {
  background: '#000000',
  surface: '#121212', // Xbox Dark Gray
  card: '#1A1A1A',
  elevated: '#252525',

  primary: '#107C10', // Xbox Green
  primaryDark: '#0D620D',
  primaryLight: '#159C15',

  secondary: '#2B2B2B',
  accent: '#107C10',

  text: '#FFFFFF',
  textMuted: '#9BA3AF',

  danger: '#DC2626',
  warning: '#F59E0B',
  success: '#107C10',

  border: '#262626',
  divider: '#1F1F1F',
} as const;

export const Typography = {
  hero: {
    fontSize: 48,
    fontWeight: '900' as const,
    letterSpacing: -2,
    textTransform: 'uppercase' as const,
  },
  title: {
    fontSize: 24,
    fontWeight: '900' as const,
    letterSpacing: -0.5,
    textTransform: 'uppercase' as const,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '800' as const,
    letterSpacing: 1,
    textTransform: 'uppercase' as const,
  },
  body: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  small: {
    fontSize: 10,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const StatusColors = {
  idle: '#9BA3AF',
  downloading: '#F59E0B',
  extracting: '#7B61FF',
  installed: '#107C10',
} as const;
