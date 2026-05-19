import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScannedGame } from './romScanner';

const RECENT_GAMES_KEY = '@deep_emule_recent_games';
const SETTINGS_KEY = '@deep_emule_settings';
const MAX_RECENT = 10;

export interface AppSettings {
  eliteMode: boolean;
  performanceMode: boolean;
  hapticsEnabled: boolean;
  cloudSyncEnabled: boolean;
}

export const appStateService = {
  async getRecentlyPlayed(): Promise<ScannedGame[]> {

    try {
      const stored = await AsyncStorage.getItem(RECENT_GAMES_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('[State] Error getting recent games:', error);
      return [];
    }
  },

  async addRecentlyPlayed(game: ScannedGame): Promise<void> {
    try {
      const recent = await this.getRecentlyPlayed();
      const filtered = recent.filter(g => g.id !== game.id);
      const updated = [game, ...filtered].slice(0, MAX_RECENT);

      await AsyncStorage.setItem(RECENT_GAMES_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error('[State] Error adding recent game:', error);
    }
  },

  async clearRecent(): Promise<void> {
    await AsyncStorage.removeItem(RECENT_GAMES_KEY);
  },

  async getSettings(): Promise<AppSettings> {
    try {
      const stored = await AsyncStorage.getItem(SETTINGS_KEY);
      return stored ? JSON.parse(stored) : {
        eliteMode: true,
        performanceMode: false,
        hapticsEnabled: true,
        cloudSyncEnabled: true
      };
    } catch {
      return { eliteMode: true, performanceMode: false, hapticsEnabled: true, cloudSyncEnabled: true };
    }
  },

  async updateSetting(key: keyof AppSettings, value: boolean): Promise<void> {
    const settings = await this.getSettings();
    settings[key] = value;
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
};

