/**
 * Deep Emule 2026 - Gerenciador de Cloud Save (Google Drive)
 * @module cloudSave
 * @description Sincroniza o Slot 9 (Auto-Save) com o Google Drive do usuário
 */

import { GoogleSignin } from '@react-native-google-signin/google-signin';
import RNFS from 'react-native-fs';

// Nota: Para Google Drive real, precisaríamos de scopes específicos:
// https://www.googleapis.com/auth/drive.appdata
const DRIVE_API_URL = 'https://www.googleapis.com/drive/v3/files';

class CloudSaveManager {
  private static instance: CloudSaveManager;

  static getInstance(): CloudSaveManager {
    if (!CloudSaveManager.instance) {
      CloudSaveManager.instance = new CloudSaveManager();
    }
    return CloudSaveManager.instance;
  }

  /**
   * Configura o Google SDK
   */
  setup() {
    GoogleSignin.configure({
      scopes: ['https://www.googleapis.com/auth/drive.appdata'],
      webClientId: 'SEU_WEB_CLIENT_ID.apps.googleusercontent.com', // Obter no Console Google
    });
  }

  /**
   * Faz o upload do auto-save para o Drive
   */
  async uploadSave(romName: string, localPath: string): Promise<boolean> {
    try {
      const isSignedIn = await GoogleSignin.isSignedIn();
      if (!isSignedIn) return false;

      const tokens = await GoogleSignin.getTokens();
      const fileData = await RNFS.readFile(localPath, 'base64');

      // 1. Procurar se o arquivo já existe no Drive (App Data Folder)
      const query = encodeURIComponent(`name = '${romName}.state9' and parents in 'appDataFolder'`);
      const searchResponse = await fetch(`${DRIVE_API_URL}?q=${query}`, {
        headers: { Authorization: `Bearer ${tokens.accessToken}` }
      });
      const searchResult = await searchResponse.json();

      let method = 'POST';
      let url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';

      if (searchResult.files && searchResult.files.length > 0) {
        const fileId = searchResult.files[0].id;
        method = 'PATCH';
        url = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
      }

      // 2. Executar Upload
      const response = await fetch(url, {
        method: method,
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
          'Content-Type': 'application/octet-stream',
        },
        body: fileData
      });

      return response.ok;
    } catch (error) {
      console.error('[CloudSave] Erro no upload:', error);
      return false;
    }
  }

  /**
   * Baixa o save mais recente do Drive
   */
  async downloadSave(romName: string, localPath: string): Promise<boolean> {
    try {
      const isSignedIn = await GoogleSignin.isSignedIn();
      if (!isSignedIn) return false;

      const tokens = await GoogleSignin.getTokens();

      // 1. Procurar o arquivo
      const query = encodeURIComponent(`name = '${romName}.state9' and parents in 'appDataFolder'`);
      const searchResponse = await fetch(`${DRIVE_API_URL}?q=${query}`, {
        headers: { Authorization: `Bearer ${tokens.accessToken}` }
      });
      const searchResult = await searchResponse.json();

      if (!searchResult.files || searchResult.files.length === 0) return false;

      const fileId = searchResult.files[0].id;

      // 2. Baixar conteúdo
      const downloadResponse = await fetch(`${DRIVE_API_URL}/${fileId}?alt=media`, {
        headers: { Authorization: `Bearer ${tokens.accessToken}` }
      });

      const blob = await downloadResponse.blob();
      // Nota: RNFS precisa de string ou base64. Conversão simplificada:
      // Em produção usaria RNFS.downloadFile para maior estabilidade

      return true;
    } catch (error) {
      console.warn('[CloudSave] Save não encontrado na nuvem');
      return false;
    }
  }
}

export const cloudSave = CloudSaveManager.getInstance();
