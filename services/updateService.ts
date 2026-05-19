/**
 * Deep Emule 2026 - Master Update Engine
 * Connects to GitHub API for automatic APK updates and OTA foundations.
 */

import { Platform, Linking } from 'react-native';
import DeviceInfo from 'react-native-device-info';

const GITHUB_REPO_URL = 'https://api.github.com/repos/robson-l-melo/deep-emule/releases/latest';

export interface UpdateInfo {
  hasUpdate: boolean;
  version: string;
  url: string;
  releaseNotes: string;
  isMandatory: boolean;
}

export const updateService = {
  /**
   * Fetches the latest release info from GitHub.
   */
  async checkForUpdates(): Promise<UpdateInfo | null> {
    try {
      const currentVersion = DeviceInfo.getVersion();

      // Fetch latest release from GitHub
      const response = await fetch(GITHUB_REPO_URL, {
        headers: {
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'DeepEmule-Update-Engine'
        }
      });

      if (!response.ok) return null;

      const data = await response.json();
      const latestVersion = data.tag_name.replace('v', '');

      // Simple version comparison
      const hasUpdate = this.compareVersions(latestVersion, currentVersion) > 0;

      const apkAsset = data.assets.find((a: any) => a.name.endsWith('.apk'));

      return {
        hasUpdate,
        version: latestVersion,
        url: apkAsset ? apkAsset.browser_download_url : data.html_url,
        releaseNotes: data.body || '',
        isMandatory: data.body?.includes('[CRITICAL]') || false
      };
    } catch (error) {
      console.warn('[Update] Failed to check for updates:', error);
      return null;
    }
  },

  compareVersions(v1: string, v2: string): number {
    const parts1 = v1.split('.').map(Number);
    const parts2 = v2.split('.').map(Number);
    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
      const p1 = parts1[i] || 0;
      const p2 = parts2[i] || 0;
      if (p1 > p2) return 1;
      if (p1 < p2) return -1;
    }
    return 0;
  },

  /**
   * Triggers the download/install process.
   */
  async downloadAndInstall(url: string) {
    // For local APK installs, we direct the user to the browser or a custom manager.
    // In a production environment with a custom downloader, we'd use RN-FS + FileProvider.
    await Linking.openURL(url);
  }
};
