/**
 * Deep Emule 2026 - Gerenciador de Atualizações
 * @module updateManager
 */

import { Platform } from 'react-native';
import packageJson from '../package.json';

// URL do arquivo JSON de controle no seu repositório GitHub
const UPDATE_CHECK_URL = 'https://raw.githubusercontent.com/SEU_USUARIO/deep-emule-v3/master/update.json';

export interface UpdateInfo {
  latestVersion: string;
  versionCode: number;
  apkUrl: string;
  releaseNotes: string;
  forceUpdate: boolean;
}

type UpdateListener = (info: UpdateInfo) => void;

class UpdateManager {
  private static instance: UpdateManager;
  private listener: UpdateListener | null = null;

  public currentVersion = packageJson.version;
  // Versão base do build.gradle (Deve ser incrementada a cada build oficial)
  public currentVersionCode = 1;

  static getInstance(): UpdateManager {
    if (!UpdateManager.instance) {
      UpdateManager.instance = new UpdateManager();
    }
    return UpdateManager.instance;
  }

  setListener(listener: UpdateListener) {
    this.listener = listener;
  }

  /**
   * Verifica se há uma nova versão disponível
   */
  async checkForUpdates(): Promise<void> {
    try {
      if (Platform.OS !== 'android') return;

      const response = await fetch(UPDATE_CHECK_URL);
      const data: UpdateInfo = await response.json();

      if (data.versionCode > this.currentVersionCode) {
        console.log('[Update] Nova versão detectada:', data.latestVersion);
        this.listener?.(data);
      }
    } catch (error) {
      console.warn('[Update] Falha ao verificar atualizações automáticas');
    }
  }
}

export const updateManager = UpdateManager.getInstance();
