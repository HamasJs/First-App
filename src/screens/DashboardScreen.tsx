import { type Palette, useThemedStyles, useTheme } from './theme';
import React, { type ReactNode } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { BreathingMark } from './BreathingMark';
import { Action, Card, PageTitle, ScreenLink, useUI } from './ui';

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    hero: {
      borderRadius: 28,
      backgroundColor: palette.stage,
      padding: 20,
      gap: 16,
    },
    heroText: { color: palette.stageText, fontSize: 15, lineHeight: 22 },
    heroTitle: {
      color: palette.highlight,
      fontSize: 22,
      lineHeight: 28,
      fontWeight: '700',
    },
    settings: { gap: 0 },
  });

export function DashboardScreen({
  running,
  busy,
  toggle,
  selectedCount,
  pauseSeconds,
  snoozeMinutes,
  monitoringLabel = 'Monitoring',
  status,
  children,
  choicesToday,
  openActivity,
  chooseApps,
  settings,
  permissions,
  openBattery,
  openPractice,
}: {
  running: boolean;
  busy: boolean;
  toggle: (enabled: boolean) => void;
  selectedCount: number;
  pauseSeconds: number;
  snoozeMinutes: number;
  monitoringLabel?: string;
  status?: string;
  children?: ReactNode;
  choicesToday?: number;
  openActivity?: () => void;
  chooseApps: () => void;
  settings: () => void;
  permissions: () => void;
  openBattery?: () => void;
  openPractice: () => void;
}) {
  const ui = useUI();
  const styles = useThemedStyles(createStyles);
  const { palette } = useTheme();
  return (
    <ScrollView style={ui.page} contentContainerStyle={ui.content}>
      <PageTitle title="Mindful Pause" />
      <View style={styles.hero}>
        <View style={ui.row}>
          <View style={ui.fill}>
            <Text style={styles.heroTitle}>Take a breath</Text>
            <Text style={styles.heroText}>
              Try a {pauseSeconds}-second pause before your next scroll.
            </Text>
          </View>
          <BreathingMark />
        </View>
        <Action
          label="Try a breathing pause"
          secondary
          onPress={openPractice}
        />
      </View>
      <Card>
        <View style={ui.row}>
          <View style={ui.fill}>
            <Text style={ui.heading}>{monitoringLabel}</Text>
            <Text style={ui.text}>
              {status ?? (running ? 'Active' : 'Off')} · {selectedCount}{' '}
              selected
            </Text>
          </View>
          <Switch
            accessibilityLabel={monitoringLabel}
            value={running}
            disabled={busy}
            trackColor={{ true: palette.accent }}
            onValueChange={toggle}
          />
        </View>
        <Action label="Choose apps" onPress={chooseApps} />
      </Card>
      {children}
      <Card>
        <View style={styles.settings}>
          {!!openActivity && (
            <ScreenLink
              label="Activity"
              detail={`${choicesToday ?? 0} intentional choices today`}
              onPress={openActivity}
            />
          )}
          <ScreenLink
            label="Settings"
            detail={`${pauseSeconds}-second pause · ${snoozeMinutes}-minute break`}
            onPress={settings}
          />
          <ScreenLink
            label="Permissions"
            detail="Manage the access Mindful Pause uses"
            onPress={permissions}
          />
        </View>
      </Card>
      {openBattery && (
        <Card>
          <Text style={ui.heading}>Battery optimization</Text>
          <Text style={ui.text}>
            If Android stops monitoring, check sleeping apps on Samsung,
            autostart and battery restrictions on Xiaomi, or background activity
            on OnePlus.
          </Text>
          <Action
            label="Open battery settings"
            secondary
            onPress={openBattery}
          />
        </Card>
      )}
    </ScrollView>
  );
}
