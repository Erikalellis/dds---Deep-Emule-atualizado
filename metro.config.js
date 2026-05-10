const { getDefaultConfig, mergeConfig } = require("@react-native/metro-config");
const { withNativeWind } = require("nativewind/metro");
const fs = require("fs");
const path = require("path");

const defaultConfig = getDefaultConfig(__dirname);
const realProjectRoot = fs.realpathSync.native ? fs.realpathSync.native(__dirname) : fs.realpathSync(__dirname);

const config = {
  resolver: {
    sourceExts: [...defaultConfig.resolver.sourceExts, 'cjs', 'mjs'],
    resolveRequest: (context, moduleName, platform) => {
      // Resolver alias @/ para a raiz do projeto
      if (moduleName.startsWith('@/')) {
        const modulePath = path.join(realProjectRoot, moduleName.replace('@/', './'));
        return context.resolveRequest(context, modulePath, platform);
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
  projectRoot: realProjectRoot,
  watchFolders: Array.from(new Set([...(defaultConfig.watchFolders || []), __dirname, realProjectRoot])),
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
