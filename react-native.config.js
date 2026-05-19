module.exports = {
  project: {
    android: {
      packageName: 'com.deepdarkness.deepemule',
    },
  },
  /**
   * Declara os assets de fontes do react-native-vector-icons para que o
   * React Native CLI copie os arquivos .ttf para android/app/src/main/assets/fonts/
   * durante `react-native link` ou `npx react-native-asset`.
   */
  assets: ['./node_modules/react-native-vector-icons/Fonts/'],
  dependencies: {
    // Keep package available for Babel/plugin resolution, but do not autolink native module.
    'react-native-worklets': {
      platforms: {
        android: null,
        ios: null,
      },
    },
    // Keep only TS typings usage; native Android module currently fails to compile on this toolchain.
    'react-native-zip-archive': {
      platforms: {
        android: null,
        ios: null,
      },
    },
    // Temporarily disable native autolink on RN 0.76 due Android API mismatch in this library version.
    'react-native-shared-element': {
      platforms: {
        android: null,
        ios: null,
      },
    },
    '@react-native-community/blur': {
      platforms: {
        android: null,
        ios: null,
      },
    },
    '@react-native-community/slider': {
      platforms: {
        android: null,
        ios: null,
      },
    },
    'expo': {
      platforms: {
        android: null,
        ios: null,
      },
    },
    'expo-keep-awake': {
      platforms: {
        android: null,
        ios: null,
      },
    },
  },
};

