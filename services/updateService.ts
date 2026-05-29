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
  // Legacy fields for compatibility with UpdateModal
  latestVersion: string;
  apkUrl: string;
  forceUpdate: boolean;
  versionCode: number; // Added for strict compatibility
}

let updateListener: ((info: UpdateInfo) => void) | null = null;

export const updateService = {
  setListener(callback: (info: UpdateInfo) => void) {
    updateListener = callback;
  },

  /**
   * Fetches the latest release info from GitHub.
   */
  async checkForUpdates(): Promise<UpdateInfo | null> {
    try {
      const currentVersion = DeviceInfo.getVersion();

      const response = await fetch(GITHUB_REPO_URL, {
        headers: {
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'DeepEmule-Update-Engine'
        }
      });

      if (!response.ok) return null;

      const data = await response.json();
      const latestVersion = data.tag_name.replace('v', '');

      const hasUpdate = this.compareVersions(latestVersion, currentVersion) > 0;
      console.log(`[Update] Current: ${currentVersion} | Latest: ${latestVersion} | HasUpdate: ${hasUpdate}`);

      const apkAsset = data.assets.find((a: any) => a.name.endsWith('.apk'));
      const url = apkAsset ? apkAsset.browser_download_url : data.html_url;

      const updateInfo: UpdateInfo = {
        hasUpdate,
        version: latestVersion,
        url: url,
        releaseNotes: data.body || '',
        isMandatory: data.body?.includes('[CRITICAL]') || false,
        // Legacy
        latestVersion: latestVersion,
        apkUrl: url,
        forceUpdate: data.body?.includes('[CRITICAL]') || false,
        versionCode: 1 // Default for now
      };

      if (hasUpdate && updateListener) {
        updateListener(updateInfo);
      }

      return updateInfo;
    } catch (error) {
      console.warn('[Update] Failed to check for updates:', error);
      return null;
    }
  },

  compareVersions(v1: string, v2: string): number {
    const parts1 = String(v1).split('.').map(Number);
    const parts2 = String(v2).split('.').map(Number);
    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
      const p1 = parts1[i] || 0;
      const p2 = parts2[i] || 0;
      if (p1 > p2) return 1;
      if (p1 < p2) return -1;
    }
    return 0;
  },

  async downloadAndInstall(url: string) {
    await Linking.openURL(url);
  }
};
