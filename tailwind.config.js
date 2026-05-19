/** @type {import('tailwindcss').Config} */

const { themeColors } = require("./theme.config");

module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./lib/**/*.{js,jsx,ts,tsx}",
  ],
  important: true,
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: themeColors.primary.dark,
        secondary: themeColors.secondary.dark,
        accent: themeColors.accent.dark,
        background: themeColors.background.dark,
        surface: themeColors.surface.dark,
        foreground: themeColors.foreground.dark,
        muted: themeColors.muted.dark,
        border: themeColors.border.dark,
        success: themeColors.success.dark,
        warning: themeColors.warning.dark,
        error: themeColors.error.dark,
      },
      fontFamily: {
        sans: ["system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
  corePlugins: {
    preflight: false,
  },
};

