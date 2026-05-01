/**
 * Gerenciador de Permissões do Android 6.0+
 */

import { PermissionsAndroid, Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PermissionStatus {
  storage: boolean;
  vibration: boolean;
  internet: boolean;
}

class PermissionsManager {
  private cached: PermissionStatus | null = null;

  async checkPermissions(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') {
      return { storage: true, vibration: true, internet: true };
    }

    // Android 13+ (API 33+) não usa mais READ/WRITE_EXTERNAL_STORAGE para arquivos gerais.
    // Usamos SAF (Storage Access Framework) para a biblioteca e Armazenamento Interno para o motor.
    if (Platform.Version >= 33) {
        return { storage: true, vibration: true, internet: true };
    }

    // Verificar permissões para Android 12 ou inferior
    const storage = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
    );

    this.cached = {
      storage: storage,
      vibration: true,
      internet: true,
    };

    return this.cached;
  }

  async requestStoragePermission(): Promise<boolean> {
    if (Platform.OS !== 'android' || Platform.Version >= 33) return true;

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        {
          title: '📁 Deep-Emule - Acesso ao Armazenamento',
          message: 'Precisamos acessar suas ROMs para organizar sua biblioteca.',
          buttonPositive: 'Permitir',
        }
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.error('[PermissionsManager] Erro ao solicitar:', err);
      return false;
    }
  }

  async requestAllPermissions(): Promise<boolean> {
    // No Android 13+, ignoramos o bloqueio de permissão legado.
    if (Platform.OS === 'android' && Platform.Version >= 33) {
        return true;
    }

    const status = await this.checkPermissions();
    if (!status.storage) {
      return await this.requestStoragePermission();
    }
    return true;
  }
}

export const permissionsManager = new PermissionsManager();
