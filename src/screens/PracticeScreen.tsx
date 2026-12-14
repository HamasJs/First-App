import { type Palette, useThemedStyles } from './theme';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BreathingMark } from './BreathingMark';
import { Action, Card, PageTitle, useUI } from './ui';

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    stage: {
      backgroundColor: palette.stage,
      borderRadius: 32,
      minHeight: 262,
      padding: 24,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 18,
    },
    phase: {
      color: palette.highlight,
      fontSize: 23,
      fontWeight: '700',
      textAlign: 'center',
    },
    timer: {
      color: palette.stageText,
      fontSize: 16,
      fontVariant: ['tabular-nums'],
    },
  });

export function PracticeScreen({
  seconds,
  done,
}: {
  seconds: number;
  done: () => void;
}) {
  const ui = useUI();
  const styles = useThemedStyles(createStyles);
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now);
  const scale = useRef(new Animated.Value(1)).current;
  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
  const active = remaining > 0;

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 125);
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.35,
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
  }, [active, scale]);

  const elapsed = now - (deadline - 1000 * seconds);
  const phase = active
    ? elapsed % 5000 < 2500
      ? 'Breathe in'
      : 'Breathe out'
    : deadline
    ? 'Pause complete'
    : 'Ready when you are';

  function start() {
    const startTime = Date.now();
    setNow(startTime);
    setDeadline(startTime + 1000 * seconds);
  }

  return (
    <ScrollView style={ui.page} contentContainerStyle={ui.content}>
      <PageTitle
        title="Take a breath"
        description="Let the circle guide one slow breath at a time."
      />
      <View style={styles.stage}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <BreathingMark />
        </Animated.View>
        <Text accessibilityLiveRegion="polite" style={styles.phase}>
          {phase}
        </Text>
        <Text style={styles.timer}>{active ? remaining : seconds} sec</Text>
      </View>
      {deadline > 0 && !active && (
        <Card>
          <Text style={ui.heading}>What do you want to do next?</Text>
          <Text style={ui.text}>
            Name one thing before you reach for another app.
          </Text>
        </Card>
      )}
      {!active && (
        <Action
          label={deadline ? 'Practice again' : 'Start breathing'}
          onPress={start}
        />
      )}
      <Action label="Back to dashboard" secondary onPress={done} />
    </ScrollView>
  );
}
