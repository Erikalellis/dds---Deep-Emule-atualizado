import { useColorScheme } from 'react-native';

/**
 * Deep Emule 2026 - Hook de Cores Dinâmicas
 * @module useColors
 */
export const useColors = () => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  // Design System Cyberpunk Neon
  return {
    primary: '#00F0FF',   // Neon Blue
    secondary: '#FF00AA', // Neon Pink
    accent: '#00FF66',    // Neon Green
    background: isDark ? '#0A0A0A' : '#F0F0F0',
    text: isDark ? '#FFFFFF' : '#000000',
    textMuted: isDark ? '#888888' : '#666666',
    border: isDark ? '#1A1A1A' : '#DDDDDD',
    card: isDark ? '#121212' : '#FFFFFF',
    surface: isDark ? '#1A1A2E' : '#EEEEEE',
    error: '#FF4444',
    success: '#00FF66',
    warning: '#FFBB00',
    isDark
  };
};
