const path = require('path');
const { getDefaultConfig, mergeConfig } = require("@react-native/metro-config");
const { withNativeWind } = require("nativewind/metro");

const defaultConfig = getDefaultConfig(__dirname);

const config = {
  maxWorkers: 1,
  projectRoot: __dirname,
  watchFolders: [__dirname],
  resolver: {
    sourceExts: [...defaultConfig.resolver.sourceExts, 'cjs', 'mjs', 'jsx', 'tsx'],
    extraNodeModules: {
      'react-native-vector-icons': path.resolve(__dirname, 'crash_fix/react-native-vector-icons'),
      '@expo/vector-icons': path.resolve(__dirname, 'crash_fix/react-native-vector-icons'),
      'expo-font': path.resolve(__dirname, 'crash_fix/expo-font-mock.js'),
    },
  },
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: false,
      },
    }),
  },
};

module.exports = withNativeWind(mergeConfig(defaultConfig, config), { input: "./global.css" });
