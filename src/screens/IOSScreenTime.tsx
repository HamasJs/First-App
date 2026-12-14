import { type Palette, useThemedStyles, useTheme } from './theme';
import { PracticeScreen } from './PracticeScreen';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, StatusBar, StyleSheet, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { AppPickerScreen } from './AppPickerScreen';
import { DashboardScreen } from './DashboardScreen';
import { OnboardingScreen } from './OnboardingScreen';
import { SettingsScreen } from './SettingsScreen';
import { Stack, useScreenOptions } from './navigation';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ScreenTimeState, Spec } from '../specs/NativeScreenTime';
import { Action, Card, useUI } from './ui';

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    circle: {
      alignSelf: 'center',
      width: 144,
      height: 144,
      borderRadius: 72,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.background,
    },
    countdown: {
      alignSelf: 'center',
      fontSize: 48,
      fontVariant: ['tabular-nums'],
    },
  });

export function IOSScreenTime({ screenTime }: { screenTime: Spec }) {
  const ui = useUI();
  const styles = useThemedStyles(createStyles);
  const [state, setState] = useState<ScreenTimeState>();
  const { isDark, navigationTheme } = useTheme();
  const screenOptions = useScreenOptions(false, state?.authorized ?? false);
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const scale = useRef(new Animated.Value(1)).current;

  const report = useCallback((reason: unknown) => {
    setError(
      reason instanceof Error ? reason.message : 'Screen Time is unavailable.',
    );
  }, []);

  const refresh = useCallback(async () => {
    try {
      setState(await screenTime.getState());
      setNow(Date.now());
    } catch (reason) {
      report(reason);
    }
  }, [report, screenTime]);

  useEffect(() => {
    refresh();
    const listener = AppState.addEventListener('change', value => {
      if (value === 'active') refresh();
    });
    return () => listener.remove();
  }, [refresh]);

  const until = state?.until ?? 0;
  const breaking = until > now;
  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
  const breathing = remaining > 0;
  useEffect(() => {
    if (until <= Date.now()) return;
    const timer = setTimeout(refresh, until - Date.now());
    return () => clearTimeout(timer);
  }, [refresh, until]);

  useEffect(() => {
    if (!breathing) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 0.87,
          duration: 2500,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 2500,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => {
      clearInterval(timer);
      animation.stop();
      scale.setValue(1);
    };
  }, [breathing, scale]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
      await refresh();
    } catch (reason) {
      report(reason);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={ui.page}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      {!!error && (
        <Text style={ui.text} accessibilityRole="alert">
          {error}
        </Text>
      )}
      {!state && !error && <Text style={ui.text}>Loading Screen Time…</Text>}
      {state && (
        <NavigationContainer theme={navigationTheme}>
          <Stack.Navigator
            initialRouteName={state.authorized ? 'Dashboard' : 'Permissions'}
            screenOptions={screenOptions}
          >
            <Stack.Screen name="Dashboard" options={{ title: ' ' }}>
              {({ navigation }) => (
                <DashboardScreen
                  running={state.enabled}
                  busy={busy}
                  toggle={enabled => {
                    if (!state.authorized) navigation.navigate('Permissions');
                    else if (enabled && !state.count)
                      navigation.navigate('Apps');
                    else
                      run(async () => {
                        await screenTime.setEnabled(enabled);
                        setDeadline(0);
                      });
                  }}
                  selectedCount={state.count}
                  snoozeMinutes={state.snoozeMinutes}
                  pauseSeconds={state.pauseSeconds}
                  openPractice={() => navigation.navigate('Practice')}
                  monitoringLabel="Screen Time shields"
                  status={breaking ? 'Break in progress' : undefined}
                  chooseApps={() =>
                    navigation.navigate(
                      state.authorized ? 'Apps' : 'Permissions',
                    )
                  }
                  settings={() =>
                    navigation.navigate(
                      state.authorized ? 'Settings' : 'Permissions',
                    )
                  }
                  permissions={() => navigation.navigate('Permissions')}
                >
                  {state.enabled && (
                    <Card>
                      <Text style={ui.heading}>
                        {breaking ? 'Temporary access' : 'Take a breath'}
                      </Text>
                      {breaking ? (
                        <>
                          <Text style={ui.text}>
                            Selected items are available until{' '}
                            {new Date(until).toLocaleTimeString([], {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                            .
                          </Text>
                          {!busy && (
                            <Action
                              label="End break now"
                              onPress={() =>
                                run(screenTime.endBreak.bind(screenTime))
                              }
                            />
                          )}
                        </>
                      ) : deadline ? (
                        <>
                          <Animated.View
                            style={[styles.circle, { transform: [{ scale }] }]}
                          >
                            <Text style={[ui.title, styles.countdown]}>
                              {remaining || 'Ready'}
                            </Text>
                          </Animated.View>
                          <Text style={ui.text}>
                            What are you opening, and what do you intend to do
                            there?
                          </Text>
                          {!busy && remaining === 0 && (
                            <Action
                              label={`Allow access for ${state.snoozeMinutes} min`}
                              onPress={() =>
                                run(async () => {
                                  await screenTime.allowBreak();
                                  setDeadline(0);
                                })
                              }
                            />
                          )}
                          {!busy && (
                            <Action
                              label="Keep shields on"
                              onPress={() => setDeadline(0)}
                            />
                          )}
                        </>
                      ) : (
                        <>
                          <Text style={ui.text}>
                            When iOS shows a shield, return here to take a pause
                            and start a temporary break.
                          </Text>
                          {!busy && (
                            <Action
                              label={`Start a ${state.pauseSeconds}-second pause`}
                              onPress={() =>
                                run(async () => {
                                  const seconds = await screenTime.beginPause();
                                  const start = Date.now();
                                  setNow(start);
                                  setDeadline(start + seconds * 1000);
                                })
                              }
                            />
                          )}
                        </>
                      )}
                    </Card>
                  )}
                </DashboardScreen>
              )}
            </Stack.Screen>
            <Stack.Screen name="Permissions">
              {({ navigation }) => (
                <OnboardingScreen
                  authorized={state.authorized}
                  busy={busy}
                  authorize={() => run(() => screenTime.authorize())}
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
                  count={state.count}
                  busy={busy}
                  openPicker={() =>
                    run(async () => {
                      await screenTime.pickApps();
                      setDeadline(0);
                    })
                  }
                />
              )}
            </Stack.Screen>
            <Stack.Screen name="Settings">
              {() => (
                <SettingsScreen
                  config={state}
                  busy={busy}
                  update={(pause, snooze) =>
                    run(() => screenTime.configure(pause, snooze))
                  }
                />
              )}
            </Stack.Screen>
            <Stack.Screen
              name="Practice"
              options={{ title: 'Breathing practice' }}
            >
              {({ navigation }) => (
                <PracticeScreen
                  seconds={state.pauseSeconds}
                  done={() => navigation.goBack()}
                />
              )}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      )}
    </SafeAreaView>
  );
}
