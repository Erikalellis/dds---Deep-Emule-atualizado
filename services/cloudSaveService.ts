/**
 * Deep Emule 2026 - Cloud Save Evolution
 * Powered by Firebase Realtime Database
 */

import database from '@react-native-firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { readFileBase64, writeFileBase64, exists } from '@/lib/file-system';

export interface CloudSaveMetadata {
  gameId: string;
  gameTitle: string;
  slot: number;
  timestamp: number;
  device: string;
  checksum?: string;
}

const getUserId = async (): Promise<string> => {
  let uid = await AsyncStorage.getItem('cloud_user_id');
  if (!uid) {
    uid = `user_${Math.random().toString(36).substring(7)}`;
    await AsyncStorage.setItem('cloud_user_id', uid);
  }
  return uid;
};

export const cloudSaveService = {
  /**
   * Uploads a save state or SRAM file to the cloud.
   * For Phase 2, we use Firebase Realtime Database for small SRAM files.
   */
  async uploadSave(gameId: string, filePath: string, slot: number = 0): Promise<boolean> {
    try {
      const fileExists = await exists(filePath);
      if (!fileExists) return false;

      const dataBase64 = await readFileBase64(filePath);
      const userId = await getUserId();

      const safeGameId = gameId.replace(/[.$#[\]/]/g, '_');

      await database()
        .ref(`/saves/${userId}/${safeGameId}/slot_${slot}`)
        .set({
          data: dataBase64,
          timestamp: database.ServerValue.TIMESTAMP,
          slot,
          gameId
        });

      console.log(`[Cloud] Save uploaded for ${gameId} slot ${slot}`);
      return true;
    } catch (error) {
      console.error('[Cloud] Error uploading save:', error);
      return false;
    }
  },

  async downloadSave(gameId: string, targetPath: string, slot: number = 0): Promise<boolean> {
    try {
      const userId = await getUserId();
      const safeGameId = gameId.replace(/[.$#[\]/]/g, '_');

      const snapshot = await database()
        .ref(`/saves/${userId}/${safeGameId}/slot_${slot}`)
        .once('value');

      const val = snapshot.val();
      if (!val || !val.data) return false;

      await writeFileBase64(targetPath, val.data);
      console.log(`[Cloud] Save downloaded for ${gameId} slot ${slot}`);
      return true;
    } catch (error) {
      console.error('[Cloud] Error downloading save:', error);
      return false;
    }
  }
};
