import { ActivityScreen } from './src/screens/ActivityScreen';
import { PracticeScreen } from './src/screens/PracticeScreen';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { Stack, useScreenOptions } from './src/screens/navigation';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppPickerScreen } from './src/screens/AppPickerScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { IOSScreenTime } from './src/screens/IOSScreenTime';
import screenTime from './src/specs/NativeScreenTime';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { useUI } from './src/screens/ui';
import { ThemeProvider, useTheme } from './src/screens/theme';
import native, {
  type Config,
  type DailyStats,
  type Permissions,
  type Spec,
} from './src/specs/NativeAppBlocker';

const styles = StyleSheet.create({
  error: { padding: 12 },
  loading: { padding: 20 },
});

function AndroidApp({ blocker }: { blocker: Spec }) {
  const ui = useUI();
  const { isDark, navigationTheme } = useTheme();
  const screenOptions = useScreenOptions(true, true);
  const [permissions, setPermissions] = useState<Permissions>();
  const [config, setConfig] = useState<Config>();
  const [stats, setStats] = useState<DailyStats>({ exits: 0, continues: 0 });
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const writes = useRef(Promise.resolve());
  const configRef = useRef<Config | undefined>(undefined);

  const report = (reason: unknown) =>
    setError(
      reason instanceof Error ? reason.message : 'Something went wrong.',
    );

  const refresh = useCallback(async () => {
    try {
      const queued = writes.current;
      await queued;
      const [nextPermissions, nextConfig, nextStats, active] =
        await Promise.all([
          blocker.checkPermissions(),
          blocker.getConfig(),
          blocker.getDailyStats(),
          blocker.isServiceRunning(),
        ]);
      setPermissions(nextPermissions);
      if (writes.current === queued) {
        configRef.current = nextConfig;
        setConfig(nextConfig);
      }
      setStats(nextStats);
      setRunning(active);
    } catch {
      setError(
        'Couldn’t read monitoring settings. Return to the app to retry.',
      );
    }
  }, [blocker]);

  useEffect(() => {
    refresh();
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        Promise.all([blocker.getDailyStats(), blocker.isServiceRunning()]).then(
          ([value, active]) => {
            setStats(value);
            setRunning(active);
          },
          report,
        );
      }
    }, 1000);
    return () => {
      listener.remove();
      clearInterval(interval);
    };
  }, [blocker, refresh]);

  function openSettings(type: string) {
    setError('');
    blocker.openPermissionSettings(type).catch(report);
  }

  function save(next: Config, write: () => Promise<void>) {
    setError('');
    configRef.current = next;
    setConfig(next);
    writes.current = writes.current.then(write).catch(async reason => {
      report(reason);
      if (configRef.current === next) {
        try {
          const stored = await blocker.getConfig();
          if (configRef.current === next) {
            configRef.current = stored;
            setConfig(stored);
          }
        } catch (readError) {
          report(readError);
        }
      }
    });
  }

  async function toggleMonitoring(enabled: boolean) {
    setBusy(true);
    setError('');
    try {
      if (enabled) await blocker.startMonitoringService();
      else await blocker.stopMonitoringService();

      for (let attempt = 0; attempt < 10; attempt++) {
        const active = await blocker.isServiceRunning();
        setRunning(active);
        if (active === enabled) return;
        await new Promise<void>(resolve => setTimeout(resolve, 100));
      }
      setError(
        'Monitoring did not change state. Check your permissions and try again.',
      );
    } catch (reason) {
      report(reason);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={ui.page} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      {!!error && (
        <Text accessibilityRole="alert" style={[ui.text, styles.error]}>
          {error}
        </Text>
      )}
      {permissions && config ? (
        <NavigationContainer theme={navigationTheme}>
          <Stack.Navigator
            initialRouteName={
              permissions.usage && permissions.overlay
                ? 'Dashboard'
                : 'Permissions'
            }
            screenOptions={screenOptions}
          >
            <Stack.Screen name="Dashboard" options={{ title: ' ' }}>
              {({ navigation }) => (
                <DashboardScreen
                  running={running}
                  busy={busy}
                  selectedCount={config.blocked.length}
                  snoozeMinutes={config.snoozeMinutes}
                  pauseSeconds={config.pauseSeconds}
                  choicesToday={stats.exits + stats.continues}
                  openActivity={() => navigation.navigate('Activity')}
                  openPractice={() => navigation.navigate('Practice')}
                  toggle={enabled => {
                    if (enabled && (!permissions.usage || !permissions.overlay))
                      navigation.navigate('Permissions');
                    else toggleMonitoring(enabled);
                  }}
                  chooseApps={() => navigation.navigate('Apps')}
                  settings={() => navigation.navigate('Settings')}
                  permissions={() => navigation.navigate('Permissions')}
                  openBattery={() => openSettings('battery')}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Permissions">
              {({ navigation }) => (
                <OnboardingScreen
                  permissions={permissions}
                  openSettings={openSettings}
                  finish={() =>
                    navigation.reset({
                      index: 0,
                      routes: [{ name: 'Dashboard' }],
                    })
                  }
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Apps" options={{ title: 'Choose apps' }}>
              {() => (
                <AppPickerScreen
                  blocked={config.blocked}
                  toggle={(name, enabled) => {
                    const current = configRef.current ?? config;
                    const blocked = new Set(current.blocked);
                    if (enabled) blocked.add(name);
                    else blocked.delete(name);
                    const next = [...blocked];
                    save({ ...current, blocked: next }, () =>
                      blocker.setBlockedPackages(next),
                    );
                  }}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Settings">
              {() => (
                <SettingsScreen
                  config={config}
                  update={(pauseSeconds, snoozeMinutes) => {
                    save(
                      {
                        ...(configRef.current ?? config),
                        pauseSeconds,
                        snoozeMinutes,
                      },
                      () => blocker.updateConfig(pauseSeconds, snoozeMinutes),
                    );
                  }}
                />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="Practice"
              options={{ title: 'Breathing practice' }}
            >
              {({ navigation }) => (
                <PracticeScreen
                  seconds={config.pauseSeconds}
                  done={() => navigation.goBack()}
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Activity">
              {() => (
                <ActivityScreen
                  stats={stats}
                  snoozeMinutes={config.snoozeMinutes}
                />
              )}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      ) : (
        <Text style={[ui.text, styles.loading]}>
          Loading monitoring settings…
        </Text>
      )}
    </SafeAreaView>
  );
}

function PlatformApp() {
  const ui = useUI();
  if (Platform.OS === 'ios' && screenTime) {
    return (
      <SafeAreaProvider>
        <IOSScreenTime screenTime={screenTime} />
      </SafeAreaProvider>
    );
  }
  if (!native) {
    return (
      <View style={[ui.page, ui.content]}>
        <Text style={ui.text}>
          Mindful Pause’s native module is unavailable in this build.
        </Text>
      </View>
    );
  }
  return (
    <SafeAreaProvider>
      <AndroidApp blocker={native} />
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <PlatformApp />
    </ThemeProvider>
  );
}
