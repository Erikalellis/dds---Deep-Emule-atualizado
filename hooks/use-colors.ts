import { useColorScheme } from 'react-native';

/**
 * Deep Emule 2026 - Hook de Cores Dinâmicas (Design System)
 * @module useColors
 */
export const useColors = () => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return {
    primary: '#00F0FF',
    secondary: '#FF00AA',
    background: isDark ? '#0A0A0A' : '#FFFFFF',
    text: isDark ? '#FFFFFF' : '#000000',
    textMuted: isDark ? '#888888' : '#666666',
    border: isDark ? '#333333' : '#DDDDDD',
    card: isDark ? '#1A1A1A' : '#F5F5F5',
    surface: isDark ? '#1A1A2E' : '#EEEEEE',
    isDark
  };
};
