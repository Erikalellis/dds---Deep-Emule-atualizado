module.exports = function (api) {
  api.cache(true);
  const moduleResolver = require('babel-plugin-module-resolver');
  const moduleResolverPlugin = moduleResolver.default || moduleResolver;
  return {
    presets: ['module:@react-native/babel-preset', 'nativewind/babel'],
    plugins: [
      [
        moduleResolverPlugin,
        {
          alias: {
            '@': './',
          },
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};