/**
* Deep Emule 2026 - Gerenciador de Permissoes
* @module permissions
* @description Gerenciamento completo de permissoes para Android
* @version 3.0.0
*/

import { PermissionsAndroid, Platform, Alert, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ==================== TIPOS ====================

export interface PermissionStatus {
storage: boolean;
vibration: boolean;
internet: boolean;
camera: boolean;
microphone: boolean;
notifications: boolean;
bluetooth: boolean;
manageStorage: boolean;
}

export type PermissionType = keyof PermissionStatus;

// ==================== CONSTANTES ====================

const STORAGE_KEYS = {
PERMISSION_REQUEST_COUNT: '@deepemule/permission_request_count',
LAST_PERMISSION_DENIED: '@deepemule/last_permission_denied',
};

const MAX_REQUEST_ATTEMPTS = 3;
const COOLDOWN_DAYS = 7;

// ==================== CLASSE PRINCIPAL ====================

class PermissionsManager {
private cached: PermissionStatus | null = null;
private requestCount: Map<PermissionType, number> = new Map();

constructor() {
    this.loadRequestCounts();
  }

  private async loadRequestCounts(): Promise<void> {
    try {
      const countData = await AsyncStorage.getItem(STORAGE_KEYS.PERMISSION_REQUEST_COUNT);
      if (countData) {
        const counts = JSON.parse(countData);
        Object.entries(counts).forEach(([key, value]) => {
          this.requestCount.set(key as PermissionType, value as number);
        });
      }
    } catch (error) {
      console.warn('[PermissionsManager] Erro ao carregar contadores:', error);
    }
  }

  private async saveRequestCounts(): Promise<void> {
    try {
      const counts: Record<string, number> = {};
      this.requestCount.forEach((value, key) => {
        counts[key] = value;
      });
      await AsyncStorage.setItem(STORAGE_KEYS.PERMISSION_REQUEST_COUNT, JSON.stringify(counts));
    } catch (error) {
      console.warn('[PermissionsManager] Erro ao salvar contadores:', error);
    }
  }

  private async isRecentlyDeniedPermanently(permission: PermissionType): Promise<boolean> {
    try {
      const lastDenied = await AsyncStorage.getItem(STORAGE_KEYS.LAST_PERMISSION_DENIED);
      if (lastDenied) {
        const { type, timestamp } = JSON.parse(lastDenied);
        if (type === permission) {
          const daysSinceDenial = (Date.now() - timestamp) / (1000 * 60 * 60 * 24);
          return daysSinceDenial < COOLDOWN_DAYS;
        }
      }
    } catch (error) {
      console.warn('[PermissionsManager] Erro ao verificar cooldown:', error);
    }
    return false;
  }

  private async recordPermanentDenial(permission: PermissionType): Promise<void> {
    await AsyncStorage.setItem(
      STORAGE_KEYS.LAST_PERMISSION_DENIED,
      JSON.stringify({ type: permission, timestamp: Date.now() })
    );
  }

  async checkPermission(permission: PermissionType): Promise<boolean> {
    if (Platform.OS !== 'android') return true;

    switch (permission) {
      case 'storage':
        return await this.checkStoragePermission();
      case 'manageStorage':
        return await this.checkManageStoragePermission();
      case 'vibration':
        return await this.checkVibrationPermission();
      case 'internet':
        return true;
      case 'camera':
        return await this.checkCameraPermission();
      case 'microphone':
        return await this.checkMicrophonePermission();
      case 'notifications':
        return await this.checkNotificationPermission();
      case 'bluetooth':
        return await this.checkBluetoothPermission();
      default:
        return true;
    }
  }

  async checkPermissions(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') {
      return this.getAllTrueStatus();
    }

    const apiLevel = Platform.Version as number;
    const isAndroid13Plus = apiLevel >= 33;
    const isAndroid11Plus = apiLevel >= 30;
    const isAndroid12Plus = apiLevel >= 31;

    const status: PermissionStatus = {
      storage: await this.checkStoragePermission(),
      vibration: await this.checkVibrationPermission(),
      internet: true,
      camera: await this.checkCameraPermission(),
      microphone: await this.checkMicrophonePermission(),
      notifications: await this.checkNotificationPermission(),
      bluetooth: await this.checkBluetoothPermission(),
      manageStorage: await this.checkManageStoragePermission(),
    };

    this.cached = status;
    return status;
  }

  private getAllTrueStatus(): PermissionStatus {
    return {
      storage: true,
      vibration: true,
      internet: true,
      camera: true,
      microphone: true,
      notifications: true,
      bluetooth: true,
      manageStorage: true,
    };
  }

  // ==================== VERIFICACOES ESPECIFICAS ====================

  private async checkStoragePermission(): Promise<boolean> {
    const apiLevel = Platform.Version as number;

    if (apiLevel >= 33) {
      const readImages = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
      );
      const readVideo = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO
      );
      const readAudio = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO
      );
      return readImages && readVideo && readAudio;
    }

    if (apiLevel >= 30) {
      return await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
      );
    }

    return await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
    );
  }

  private async checkManageStoragePermission(): Promise<boolean> {
    const apiLevel = Platform.Version as number;
    if (apiLevel >= 30) {
      try {
        return await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.MANAGE_EXTERNAL_STORAGE
        );
      } catch {
        return false;
      }
    }
    return true;
  }

  private async checkVibrationPermission(): Promise<boolean> {
    try {
      return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.VIBRATE);
    } catch {
      return false;
    }
  }

  private async checkCameraPermission(): Promise<boolean> {
    try {
      return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
    } catch {
      return false;
    }
  }

  private async checkMicrophonePermission(): Promise<boolean> {
    try {
      return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
    } catch {
      return false;
    }
  }

  private async checkNotificationPermission(): Promise<boolean> {
    const apiLevel = Platform.Version as number;
    if (apiLevel >= 33) {
      try {
        return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      } catch {
        return false;
      }
    }
    return true;
  }

  private async checkBluetoothPermission(): Promise<boolean> {
    const apiLevel = Platform.Version as number;
    if (apiLevel >= 31) {
      try {
        const bluetoothConnect = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
        );
        const bluetoothScan = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN
        );
        return bluetoothConnect && bluetoothScan;
      } catch {
        return false;
      }
    }
    return true;
  }

  // ==================== SOLICITACOES DE PERMISSAO ====================

  async requestPermission(permission: PermissionType): Promise<boolean> {
    if (Platform.OS !== 'android') return true;

    if (await this.isRecentlyDeniedPermanently(permission)) {
      return false;
    }

    const attempts = this.requestCount.get(permission) || 0;
    if (attempts >= MAX_REQUEST_ATTEMPTS) {
      return false;
    }

    try {
      let result = false;

      switch (permission) {
        case 'storage':
          result = await this.requestStoragePermission();
          break;
        case 'manageStorage':
          result = await this.requestManageStoragePermission();
          break;
        case 'vibration':
          result = await this.requestVibrationPermission();
          break;
        case 'camera':
          result = await this.requestCameraPermission();
          break;
        case 'microphone':
          result = await this.requestMicrophonePermission();
          break;
        case 'notifications':
          result = await this.requestNotificationPermission();
          break;
        case 'bluetooth':
          result = await this.requestBluetoothPermission();
          break;
        default:
          result = true;
      }

      this.requestCount.set(permission, attempts + 1);
      await this.saveRequestCounts();

      if (!result && attempts >= 1) {
        await this.recordPermanentDenial(permission);
      }

      if (this.cached) {
        this.cached[permission] = result;
      }

      return result;
    } catch (error) {
      console.error('[PermissionsManager] Erro ao solicitar permissao:', error);
      return false;
    }
  }

  // ==================== SOLICITACOES ESPECIFICAS ====================

  private async requestStoragePermission(): Promise<boolean> {
    const apiLevel = Platform.Version as number;

    if (apiLevel >= 33) {
      const permissions = [
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
      ];

      const granted = await PermissionsAndroid.requestMultiple(permissions, {
        title: 'Deep Emule - Acesso aos Arquivos',
        message: 'Precisamos acessar suas ROMs e arquivos de jogos.',
        buttonPositive: 'Permitir Acesso',
        buttonNegative: 'Nao Agora',
      });

      return Object.values(granted).every(v => v === PermissionsAndroid.RESULTS.GRANTED);
    }

    if (apiLevel >= 30) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        {
          title: 'Deep Emule - Acesso ao Armazenamento',
          message: 'Precisamos acessar suas ROMs para funcionar.',
          buttonPositive: 'Permitir',
          buttonNegative: 'Negar',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      {
        title: 'Deep Emule - Acesso ao Armazenamento',
        message: 'Precisamos acessar suas ROMs.',
        buttonPositive: 'Permitir',
        buttonNegative: 'Negar',
      }
    );

    return granted === PermissionsAndroid.RESULTS.GRANTED;
  }

  private async requestManageStoragePermission(): Promise<boolean> {
    const apiLevel = Platform.Version as number;
    if (apiLevel >= 30) {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.MANAGE_EXTERNAL_STORAGE,
          {
            title: 'Deep Emule - Gerenciamento Completo',
            message: 'Para organizar seus arquivos de jogos.',
            buttonPositive: 'Permitir',
            buttonNegative: 'Pular',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch {
        return false;
      }
    }
    return true;
  }

  private async requestVibrationPermission(): Promise<boolean> {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.VIBRATE,
        {
          title: 'Deep Emule - Feedback Tatil',
          message: 'A vibracao melhora a experiencia nos controles.',
          buttonPositive: 'Ativar',
          buttonNegative: 'Nao Obrigado',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return true;
    }
  }

  private async requestCameraPermission(): Promise<boolean> {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: 'Deep Emule - Camera',
          message: 'Para capturar momentos de gameplay.',
          buttonPositive: 'Permitir',
          buttonNegative: 'Nao Agora',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }

  private async requestMicrophonePermission(): Promise<boolean> {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'Deep Emule - Microfone',
          message: 'Para jogos com chat de voz.',
          buttonPositive: 'Permitir',
          buttonNegative: 'Nao Agora',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }

  private async requestNotificationPermission(): Promise<boolean> {
    const apiLevel = Platform.Version as number;
    if (apiLevel >= 33) {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: 'Deep Emule - Notificacoes',
            message: 'Receba alertas sobre conquistas.',
            buttonPositive: 'Permitir',
            buttonNegative: 'Nao Agora',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch {
        return false;
      }
    }
    return true;
  }

  private async requestBluetoothPermission(): Promise<boolean> {
    const apiLevel = Platform.Version as number;
    if (apiLevel >= 31) {
      try {
        const permissions = [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        ];
        const granted = await PermissionsAndroid.requestMultiple(permissions, {
          title: 'Deep Emule - Bluetooth',
          message: 'Para conectar controles sem fio.',
          buttonPositive: 'Permitir',
          buttonNegative: 'Nao Agora',
        });
        return Object.values(granted).every(v => v === PermissionsAndroid.RESULTS.GRANTED);
      } catch {
        return false;
      }
    }
    return true;
  }

  // ==================== SOLICITACAO COMPLETA ====================

  async requestAllPermissions(): Promise<boolean> {
    const permissionsList: PermissionType[] = [
      'storage',
      'manageStorage',
      'vibration',
      'notifications',
      'bluetooth',
      'microphone',
      'camera',
    ];

    let allGranted = true;

    for (const permission of permissionsList) {
      const granted = await this.requestPermission(permission);
      allGranted = allGranted && granted;

      if (permissionsList.indexOf(permission) < permissionsList.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    if (!allGranted) {
      const storageStatus = await this.checkStoragePermission();
      if (!storageStatus) {
        this.showStorageRequiredDialog();
      }
    }

    return allGranted;
  }

  private showStorageRequiredDialog(): void {
    Alert.alert(
      'Permissao de Armazenamento Necessaria',
      'O Deep Emule precisa acessar suas ROMs para funcionar.\n\n' +
      'Sem esta permissao voce nao podera jogar seus games.',
      [
        {
          text: 'Abrir Configuracoes',
          onPress: () => Linking.openSettings(),
        },
        {
          text: 'Cancelar',
          style: 'cancel',
        },
      ]
    );
  }

  async getPermissionSummary(): Promise<string> {
    const status = await this.checkPermissions();
    const granted = Object.values(status).filter(v => v).length;
    const total = Object.keys(status).length;
    return `${granted}/${total} permissoes concedidas`;
  }

  async resetRequestCounts(): Promise<void> {
    this.requestCount.clear();
    await AsyncStorage.removeItem(STORAGE_KEYS.PERMISSION_REQUEST_COUNT);
    await AsyncStorage.removeItem(STORAGE_KEYS.LAST_PERMISSION_DENIED);
  }
}

export const permissionsManager = new PermissionsManager();