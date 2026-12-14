import { TurboModuleRegistry } from 'react-native';
import type { TurboModule } from 'react-native';

export type LaunchableApp = { name: string; packageName: string; icon: string };
export type Permissions = {
  usage: boolean;
  overlay: boolean;
  notifications: boolean;
};
export type Config = {
  blocked: Array<string>;
  pauseSeconds: number;
  snoozeMinutes: number;
};
export type DailyStats = { exits: number; continues: number };

export interface Spec extends TurboModule {
  getAppearance(): Promise<string>;
  setAppearance(mode: string): Promise<void>;
  getInstalledApps(): Promise<Array<LaunchableApp>>;
  checkPermissions(): Promise<Permissions>;
  openPermissionSettings(type: string): Promise<void>;
  getConfig(): Promise<Config>;
  setBlockedPackages(packages: Array<string>): Promise<void>;
  updateConfig(pauseSeconds: number, snoozeMinutes: number): Promise<void>;
  startMonitoringService(): Promise<void>;
  stopMonitoringService(): Promise<void>;
  isServiceRunning(): Promise<boolean>;
  getDailyStats(): Promise<DailyStats>;
}

export default TurboModuleRegistry.get<Spec>('AppBlocker');
