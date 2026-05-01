import { useColorScheme } from "react-native";

const themeColors = {
  primary: "#00F0FF",
  secondary: "#00FF33",
  accent: "#FF0000",
  background: "#0A0A0A",
  surface: "#1A1A2E",
  foreground: "#FFFFFF",
  muted: "#808080",
  border: "#333333",
  success: "#00FF33",
  warning: "#FF8800",
  error: "#FF0000",
};

export function useColors() {
  const colorScheme = useColorScheme();
  
  return {
    ...themeColors,
    isDark: colorScheme === "dark",
  };
}
