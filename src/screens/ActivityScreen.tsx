import { type Palette, useThemedStyles } from './theme';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DailyStats } from '../specs/NativeAppBlocker';
import { Card, PageTitle, useUI } from './ui';

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    count: {
      color: palette.ink,
      fontSize: 42,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },
    track: {
      height: 10,
      borderRadius: 5,
      backgroundColor: palette.pale,
      overflow: 'hidden',
      flexDirection: 'row',
    },
    closed: { backgroundColor: palette.accent },
    continued: { backgroundColor: palette.highlight },
  });

export function ActivityScreen({
  stats,
  snoozeMinutes,
}: {
  stats: DailyStats;
  snoozeMinutes: number;
}) {
  const ui = useUI();
  const styles = useThemedStyles(createStyles);
  const total = stats.exits + stats.continues;
  return (
    <ScrollView style={ui.page} contentContainerStyle={ui.content}>
      <PageTitle
        title="Your activity"
        description="See the choices you made after an app launch pause today."
      />
      <Card>
        <Text style={styles.count}>{total}</Text>
        <Text style={ui.heading}>Completed choices</Text>
        {total > 0 ? (
          <View
            style={styles.track}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <View style={[styles.closed, { flex: stats.exits }]} />
            <View style={[styles.continued, { flex: stats.continues }]} />
          </View>
        ) : (
          <Text style={ui.text}>
            Your first choice will appear here after you close an app or
            continue.
          </Text>
        )}
      </Card>
      <Card>
        <Text style={ui.heading}>
          {stats.exits} closed · {stats.continues} continued
        </Text>
        {stats.exits > 0 && (
          <Text style={ui.text}>
            About {stats.exits * snoozeMinutes} minutes potentially saved,
            estimated using your current continue window for each close.
          </Text>
        )}
      </Card>
    </ScrollView>
  );
}
