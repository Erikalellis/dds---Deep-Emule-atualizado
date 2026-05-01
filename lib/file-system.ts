import RNFS from 'react-native-fs';
import { NativeModules, Platform } from 'react-native';

type SafRomEntry = {
  uri: string;
  name: string;
};

type StorageAccessNativeModule = {
  selectRomsDirectory(): Promise<string>;
  getSelectedRomsDirectory(): Promise<string | null>;
  listRomsInSelectedDirectory(): Promise<SafRomEntry[]>;
  pickFile(): Promise<string>;
  importUriToInternal(sourceUri: string, preferredName?: string | null): Promise<string>;
};

const { StorageAccess } = NativeModules as {
  StorageAccess?: StorageAccessNativeModule;
};

export const DOCUMENT_DIR_PATH = RNFS.DocumentDirectoryPath.replace(/\\/g, '/');
export const DOCUMENT_DIR_URI = `file://${DOCUMENT_DIR_PATH}/`;

export type PathInfo = {
  exists: boolean;
  isDirectory: boolean;
  path: string;
};

function dirname(path: string): string {
  const normalized = path.replace(/\\/g, '/').replace(/\/+$/, '');
  const idx = normalized.lastIndexOf('/');
  return idx > 0 ? normalized.slice(0, idx) : normalized;
}

export function stripFileScheme(path: string): string {
  return path.startsWith('file://') ? path.slice('file://'.length) : path;
}

export function toFileUri(path: string): string {
  if (path.startsWith('file://') || path.startsWith('content://')) {
    return path;
  }

  if (path.startsWith('/')) {
    return `file://${path}`;
  }

  return `${DOCUMENT_DIR_URI}${path.replace(/^\/+/, '')}`;
}

export async function statPath(path: string): Promise<PathInfo> {
  const normalized = stripFileScheme(path);
  try {
    const stat = await RNFS.stat(normalized);
    return {
      exists: true,
      isDirectory: stat.isDirectory(),
      path: stat.path.replace(/\\/g, '/'),
    };
  } catch {
    return {
      exists: false,
      isDirectory: false,
      path: normalized,
    };
  }
}

export async function exists(path: string): Promise<boolean> {
  return RNFS.exists(stripFileScheme(path));
}

export async function ensureDirectory(path: string): Promise<string> {
  const normalized = stripFileScheme(path);
  await RNFS.mkdir(normalized);
  return toFileUri(normalized);
}

export async function readDirectory(path: string) {
  return RNFS.readDir(stripFileScheme(path));
}

export async function readFileBase64(path: string): Promise<string> {
  return RNFS.readFile(stripFileScheme(path), 'base64');
}

export async function writeFileBase64(path: string, contentBase64: string): Promise<void> {
  const normalized = stripFileScheme(path);
  await RNFS.mkdir(dirname(normalized));
  await RNFS.writeFile(normalized, contentBase64, 'base64');
}

export async function copyLocalFile(sourcePath: string, destinationPath: string): Promise<string> {
  const from = stripFileScheme(sourcePath);
  const to = stripFileScheme(destinationPath);
  await RNFS.mkdir(dirname(to));
  await RNFS.copyFile(from, to);
  return toFileUri(to);
}

export async function deleteFile(path: string): Promise<void> {
  const normalized = stripFileScheme(path);
  if (await RNFS.exists(normalized)) {
    await RNFS.unlink(normalized);
  }
}

export async function downloadToFile(fromUrl: string, destinationPath: string): Promise<{ status: number }> {
  const to = stripFileScheme(destinationPath);
  await RNFS.mkdir(dirname(to));
  const result = await RNFS.downloadFile({
    fromUrl,
    toFile: to,
    background: false,
    discretionary: false,
  }).promise;

  return {
    status: result.statusCode,
  };
}

export type DownloadProgressInfo = {
  bytesWritten: number;
  contentLength: number;
  progress: number;
};

export async function downloadToFileWithProgress(
  fromUrl: string,
  destinationPath: string,
  onProgress?: (info: DownloadProgressInfo) => void,
): Promise<{ status: number; bytesWritten: number; contentLength: number }> {
  const to = stripFileScheme(destinationPath);
  await RNFS.mkdir(dirname(to));

  let trackedContentLength = 0;

  const result = await RNFS.downloadFile({
    fromUrl,
    toFile: to,
    background: false,
    discretionary: false,
    progressDivider: 5,
    progress: (event) => {
      const contentLength = Number(event.contentLength ?? 0);
      const bytesWritten = Number(event.bytesWritten ?? 0);
      if (contentLength > 0) {
        trackedContentLength = contentLength;
      }
      const progress = contentLength > 0 ? Math.round((bytesWritten / contentLength) * 100) : 0;
      onProgress?.({
        bytesWritten,
        contentLength,
        progress,
      });
    },
  }).promise;

  return {
    status: result.statusCode,
    bytesWritten: Number(result.bytesWritten ?? 0),
    contentLength: trackedContentLength,
  };
}

function requireStorageAccessModule(): StorageAccessNativeModule {
  if (Platform.OS !== 'android' || !StorageAccess) {
    throw new Error('StorageAccess nativo indisponível nesta plataforma.');
  }
  return StorageAccess;
}

export async function selectSafRomsDirectory(): Promise<string> {
  return requireStorageAccessModule().selectRomsDirectory();
}

export async function getSelectedSafRomsDirectory(): Promise<string | null> {
  return requireStorageAccessModule().getSelectedRomsDirectory();
}

export async function listSafRomEntries(): Promise<SafRomEntry[]> {
  return requireStorageAccessModule().listRomsInSelectedDirectory();
}

export async function pickSafFile(): Promise<string> {
    return requireStorageAccessModule().pickFile();
}

export async function importContentUriToInternal(sourceUri: string, preferredName?: string): Promise<string> {
  return requireStorageAccessModule().importUriToInternal(sourceUri, preferredName ?? null);
}

