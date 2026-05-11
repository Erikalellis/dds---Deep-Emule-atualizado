const { getDefaultConfig, mergeConfig } = require("@react-native/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const defaultConfig = getDefaultConfig(__dirname);

const config = {
  maxWorkers: 1, // Reduzir uso de memória limitando workers
  projectRoot: __dirname,
  watchFolders: [__dirname],
  resolver: {
    sourceExts: [...defaultConfig.resolver.sourceExts, 'cjs', 'mjs'],
    resolveRequest: (context, moduleName, platform) => {
      // Resolver alias @/ para o diretório do projeto
      if (moduleName.startsWith('@/')) {
        const modulePath = path.join(__dirname, moduleName.replace('@/', './'));
        return context.resolveRequest(context, modulePath, platform);
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
  watchFolders: [__dirname],
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};

module.exports = withNativeWind(mergeConfig(defaultConfig, config), { input: "./global.css" });
