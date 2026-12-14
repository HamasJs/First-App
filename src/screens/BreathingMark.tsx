import { type Palette, useThemedStyles } from './theme';
import React from 'react';
import { StyleSheet, View } from 'react-native';

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    outer: {
      width: 94,
      height: 94,
      borderRadius: 47,
      borderWidth: 1,
      borderColor: palette.ring,
      alignItems: 'center',
      justifyContent: 'center',
    },
    middle: {
      width: 72,
      height: 72,
      borderRadius: 36,
      borderWidth: 1,
      borderColor: palette.ringBright,
      alignItems: 'center',
      justifyContent: 'center',
    },
    inner: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: palette.highlight,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    bar: {
      width: 4,
      height: 17,
      borderRadius: 2,
      backgroundColor: palette.stage,
    },
  });

export function BreathingMark() {
  const styles = useThemedStyles(createStyles);
  return (
    <View
      style={styles.outer}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.middle}>
        <View style={styles.inner}>
          <View style={styles.bar} />
          <View style={styles.bar} />
        </View>
      </View>
    </View>
  );
}
