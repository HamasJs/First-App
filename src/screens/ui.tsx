import React, { type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { type Palette, useThemedStyles } from './theme';

const createUI = (palette: Palette) =>
  StyleSheet.create({
    page: { backgroundColor: palette.background, flex: 1 },
    content: {
      paddingHorizontal: 22,
      paddingTop: 16,
      paddingBottom: 32,
      gap: 16,
    },
    card: {
      backgroundColor: palette.surface,
      padding: 18,
      borderRadius: 16,
      gap: 10,
      borderWidth: 1,
      borderColor: palette.border,
    },
    title: {
      color: palette.ink,
      fontFamily: Platform.select({ ios: 'System', android: 'sans-serif' }),
      fontWeight: '800',
      fontSize: 40,
      lineHeight: 46,
      letterSpacing: -1.4,
    },
    heading: { color: palette.ink, fontSize: 18, fontWeight: '700' },
    text: { color: palette.muted, fontSize: 15, lineHeight: 22 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    fill: { flex: 1 },
    button: {
      paddingVertical: 13,
      paddingHorizontal: 16,
      minHeight: 48,
      borderRadius: 16,
      backgroundColor: palette.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: {
      color: palette.onAccent,
      fontSize: 15,
      fontWeight: '700',
      textAlign: 'center',
    },
  });

export function useUI() {
  return useThemedStyles(createUI);
}

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    pressed: { opacity: 0.78 },
    secondary: { backgroundColor: palette.pale },
    secondaryText: { color: palette.ink },
    disabled: { opacity: 0.55 },
    headingGroup: { gap: 6, marginBottom: 4 },
    link: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    arrow: { color: palette.accent, fontSize: 22 },
  });

export function Action({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  const ui = useUI();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        secondary && styles.secondary,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[ui.buttonText, secondary && styles.secondaryText]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const ui = useUI();
  return <View style={ui.card}>{children}</View>;
}

export function PageTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  const ui = useUI();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.headingGroup}>
      <Text accessibilityRole="header" style={ui.title}>
        {title}
      </Text>
      {description && <Text style={ui.text}>{description}</Text>}
    </View>
  );
}

export function ScreenLink({
  label,
  detail,
  onPress,
}: {
  label: string;
  detail: string;
  onPress: () => void;
}) {
  const ui = useUI();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <View style={ui.fill}>
        <Text style={ui.heading}>{label}</Text>
        <Text style={ui.text}>{detail}</Text>
      </View>
      <Text importantForAccessibility="no" style={styles.arrow}>
        ›
      </Text>
    </Pressable>
  );
}
