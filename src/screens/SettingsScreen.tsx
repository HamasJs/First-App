import { type Palette, useThemedStyles } from './theme';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Config } from '../specs/NativeAppBlocker';
import { Card, PageTitle, useUI } from './ui';

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    option: {
      padding: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: palette.accent,
    },
    selected: { backgroundColor: palette.accent },
    selectedText: { color: palette.onAccent },
  });

export function SettingsScreen({
  config,
  update,
  busy = false,
}: {
  config: Pick<Config, 'pauseSeconds' | 'snoozeMinutes'>;
  busy?: boolean;
  update: (pause: number, snooze: number) => void;
}) {
  const ui = useUI();
  const styles = useThemedStyles(createStyles);
  return (
    <ScrollView style={ui.page} contentContainerStyle={ui.content}>
      <PageTitle
        title="Make it yours"
        description="Set how long you pause and how long you can continue."
      />
      {(['pauseSeconds', 'snoozeMinutes'] as const).map(key => {
        const pause = key === 'pauseSeconds';
        return (
          <Card key={key}>
            <Text style={ui.heading}>
              {pause ? 'Breathing pause' : 'Continue window'}
            </Text>
            <View style={ui.row}>
              {[5, 10, 15].map(value => {
                const selected = config[key] === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected, disabled: busy }}
                    disabled={busy}
                    style={[styles.option, selected && styles.selected]}
                    onPress={() =>
                      update(
                        pause ? value : config.pauseSeconds,
                        pause ? config.snoozeMinutes : value,
                      )
                    }
                  >
                    <Text style={[ui.text, selected && styles.selectedText]}>
                      {value} {pause ? 'sec' : 'min'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}
