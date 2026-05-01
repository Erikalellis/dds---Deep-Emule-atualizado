const { getDefaultConfig } = require("@react-native/metro-config");
const { withNativeWind } = require("nativewind/metro");
const fs = require("fs");

const config = getDefaultConfig(__dirname);
const realProjectRoot = fs.realpathSync.native ? fs.realpathSync.native(__dirname) : fs.realpathSync(__dirname);

// On Windows, builds executed from a mapped drive (subst) can resolve files to the real path.
// Keep both roots watched to avoid Metro SHA-1 resolution failures.
config.projectRoot = realProjectRoot;
config.watchFolders = Array.from(new Set([...(config.watchFolders || []), __dirname, realProjectRoot]));

module.exports = withNativeWind(config, { input: "./global.css" });
