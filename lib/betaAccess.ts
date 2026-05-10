/**
 * Deep Emule 2026 - Gerenciador de Acesso Beta
 * @module betaAccess
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
// Nota: Em um ambiente real, você usaria react-native-device-info
// Como não temos a lib instalada, vamos usar um mock baseado em timestamp se necessário
// import { getUniqueId } from 'react-native-device-info';

// URL do Firebase Realtime Database (Substitua pela sua)
const FIREBASE_DB_URL = 'https://deep-emule-beta-default-rtdb.firebaseio.com/betaCodes';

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
      const formattedCode = code.trim().toUpperCase();

      // Busca o código no Firebase
      const response = await fetch(`${FIREBASE_DB_URL}/${formattedCode}.json`);
      const data = await response.json();

      if (!data) {
        console.warn('[Beta] Código inexistente');
        return false;
      }

      if (data.used) {
        console.warn('[Beta] Código já utilizado');
        return false;
      }

      // Marcar código como usado
      await fetch(`${FIREBASE_DB_URL}/${formattedCode}.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          used: true,
          usedAt: new Date().toISOString(),
          // deviceId: await getUniqueId() // Habilitar se DeviceInfo estiver instalado
        })
      });

      // Persistir localmente
      await AsyncStorage.setItem('beta_access_token', formattedCode);
      await AsyncStorage.setItem('beta_validated', 'true');

      return true;
    } catch (error) {
      console.error('[Beta] Erro na validação:', error);
      return false;
    }
  }

  /**
   * Verifica se o usuário já tem acesso validado
   */
  async checkAccess(): Promise<boolean> {
    try {
      // 1. Verificar cache local
      const validated = await AsyncStorage.getItem('beta_validated');
      if (validated === 'true') return true;

      // 2. Verificar se existe um código salvo para re-validação
      const savedCode = await AsyncStorage.getItem('beta_access_token');
      if (savedCode) {
        // Opcional: Re-validar com o servidor se quiser banir códigos remotamente
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }

  /**
   * Limpa o acesso (logout do beta)
   */
  async clearAccess(): Promise<void> {
    await AsyncStorage.multiRemove(['beta_access_token', 'beta_validated']);
  }
}

export const betaManager = BetaManager.getInstance();
