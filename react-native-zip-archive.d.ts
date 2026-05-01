declare module 'react-native-zip-archive' {
  const RNZipArchive: {
    unzip(sourcePath: string, targetPath: string, charset?: string): Promise<string>;
  };

  export default RNZipArchive;
}

