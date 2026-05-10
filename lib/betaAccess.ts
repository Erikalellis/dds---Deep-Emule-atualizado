/**
 * Deep Emule 2026 - Gerenciador de Acesso Beta (Native Firebase)
 * @module betaAccess
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import database from '@react-native-firebase/database';
import DeviceInfo from 'react-native-device-info';

export interface BetaAccess {
  isValid: boolean;
  code?: string;
}

class BetaManager {
  private static instance: BetaManager;

  static getInstance(): BetaManager {
    if (!BetaManager.instance) {
      BetaManager.instance = new BetaManager();
    }
    return BetaManager.instance;
  }

  /**
   * Valida um código de 16 caracteres no Firebase
   */
  async validateCode(code: string): Promise<boolean> {
    try {
      const formattedCode = code.trim().toUpperCase().replace(/-/g, '');
      const deviceId = await DeviceInfo.getUniqueId();

      // Referência ao nó do código no Realtime Database
      const snapshot = await database()
        .ref(`/betaCodes/${formattedCode}`)
        .once('value');

      const data = snapshot.val();

      if (!data) {
        console.warn('[Beta] Código inexistente');
        return false;
      }

      // Se o código já foi usado, verifica se é pelo MESMO aparelho
      if (data.used) {
        if (data.deviceId === deviceId) {
            console.log('[Beta] Re-validando acesso no mesmo dispositivo');
            await this.persistLocalAccess(formattedCode);
            return true;
        }
        console.warn('[Beta] Código já utilizado em outro dispositivo');
        return false;
      }

      // Marcar código como usado nativamente vinculado ao ID do hardware
      await database()
        .ref(`/betaCodes/${formattedCode}`)
        .update({
          used: true,
          usedAt: database.ServerValue.TIMESTAMP,
          deviceId: deviceId,
          model: await DeviceInfo.getModel()
        });

      await this.persistLocalAccess(formattedCode);

      return true;
    } catch (error) {
      console.error('[Beta] Erro na validação:', error);
      return false;
    }
  }

  private async persistLocalAccess(code: string) {
    await AsyncStorage.setItem('beta_access_token', code);
    await AsyncStorage.setItem('beta_validated', 'true');
  }

  /**
   * Verifica se o usuário já tem acesso validado
   */
  async checkAccess(): Promise<boolean> {
    try {
      const validated = await AsyncStorage.getItem('beta_validated');
      return validated === 'true';
    } catch {
      return false;
    }
  }

  /**
   * Limpa o acesso
   */
  async clearAccess(): Promise<void> {
    await AsyncStorage.multiRemove(['beta_access_token', 'beta_validated']);
  }
}

export const betaManager = BetaManager.getInstance();
