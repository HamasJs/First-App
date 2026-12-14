import { TurboModuleRegistry } from 'react-native';
import type { TurboModule } from 'react-native';

export type ScreenTimeState = {
  authorized: boolean;
  enabled: boolean;
  count: number;
  pauseSeconds: number;
  snoozeMinutes: number;
  until: number;
};

export interface Spec extends TurboModule {
  getAppearance(): Promise<string>;
  setAppearance(mode: string): Promise<void>;
  getState(): Promise<ScreenTimeState>;
  authorize(): Promise<void>;
  pickApps(): Promise<void>;
  setEnabled(enabled: boolean): Promise<void>;
  configure(pauseSeconds: number, snoozeMinutes: number): Promise<void>;
  beginPause(): Promise<number>;
  allowBreak(): Promise<void>;
  endBreak(): Promise<void>;
}

export default TurboModuleRegistry.get<Spec>('ScreenTime');
