module.exports = function (api) {
  api.cache(true);
  const moduleResolver = require('babel-plugin-module-resolver');
  const moduleResolverPlugin = moduleResolver.default || moduleResolver;
  return {
    presets: [
      ['module:@react-native/babel-preset', {
        runtime: "automatic",
        importSource: "nativewind"
      }],
      'nativewind/babel',
    ],
    plugins: [
      [
        moduleResolverPlugin,
        {
          alias: {
            '@': './',
            'react-native-vector-icons': './crash_fix/react-native-vector-icons',
            '@expo/vector-icons': './crash_fix/react-native-vector-icons',
            'expo-font': './crash_fix/expo-font-mock.js',
          },
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};