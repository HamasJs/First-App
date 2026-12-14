import React, { useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useTheme,
  useThemedStyles,
  type AppearanceMode,
  type Palette,
} from './theme';
import { useUI } from './ui';

export const destinations = {
  Dashboard: 'Dashboard',
  Apps: 'Choose apps',
  Practice: 'Breathing practice',
  Activity: 'Activity',
  Settings: 'Settings',
  Permissions: 'Permissions',
} as const;

type Destination = keyof typeof destinations;
const modes: AppearanceMode[] = ['system', 'light', 'dark'];

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    trigger: {
      minWidth: 44,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    line: {
      height: 2,
      width: 20,
      borderRadius: 1,
      backgroundColor: palette.ink,
    },
    scrim: { flex: 1, backgroundColor: 'rgba(10, 4, 22, 0.60)' },
    drawer: {
      height: '100%',
      backgroundColor: palette.surface,
      borderRightWidth: 1,
      borderColor: palette.border,
    },
    scroll: { padding: 18, gap: 17 },
    brand: {
      color: palette.ink,
      fontWeight: '800',
      fontSize: 25,
      flexShrink: 1,
    },
    close: { fontSize: 24, color: palette.ink },
    navigation: { gap: 4 },
    item: {
      minHeight: 49,
      justifyContent: 'center',
      paddingHorizontal: 13,
      borderRadius: 12,
    },
    selected: { backgroundColor: palette.pale },
    itemText: { color: palette.ink, fontSize: 16, fontWeight: '600' },
    appearance: {
      gap: 9,
      borderTopWidth: 1,
      borderColor: palette.border,
      paddingTop: 16,
    },
    choice: {
      minHeight: 44,
      flexBasis: '30%',
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 5,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: palette.border,
    },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    choiceText: {
      fontSize: 13,
      color: palette.ink,
      textAlign: 'center',
      fontWeight: '600',
    },
  });

export function MenuButton({
  current,
  includeActivity,
  navigate,
}: {
  current: Destination;
  includeActivity: boolean;
  navigate: (destination: Destination) => void;
}) {
  const [visible, setVisible] = useState(false);
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(340, width * 0.88);
  const offset = useRef(new Animated.Value(-drawerWidth)).current;
  const { mode, setMode } = useTheme();
  const styles = useThemedStyles(createStyles);
  const ui = useUI();

  function close() {
    setVisible(false);
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open menu"
        style={styles.trigger}
        onPress={() => {
          offset.setValue(-drawerWidth);
          setVisible(true);
        }}
      >
        <View style={styles.line} />
        <View style={styles.line} />
        <View style={styles.line} />
      </Pressable>
      <Modal
        visible={visible}
        transparent
        onRequestClose={close}
        onShow={() =>
          Animated.timing(offset, {
            toValue: 0,
            duration: 220,
            useNativeDriver: true,
          }).start()
        }
      >
        <View style={styles.scrim}>
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityElementsHidden
            importantForAccessibility="no"
            onPress={close}
          />
          <Animated.View
            accessibilityViewIsModal
            onAccessibilityEscape={close}
            style={[
              styles.drawer,
              { width: drawerWidth, transform: [{ translateX: offset }] },
            ]}
          >
            <SafeAreaView style={ui.fill}>
              <ScrollView contentContainerStyle={styles.scroll}>
                <View style={ui.row}>
                  <Text
                    accessibilityRole="header"
                    style={[styles.brand, ui.fill]}
                  >
                    Mindful Pause
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close menu"
                    onPress={close}
                    style={styles.trigger}
                  >
                    <Text style={styles.close}>×</Text>
                  </Pressable>
                </View>
                <View style={styles.navigation}>
                  {(Object.keys(destinations) as Destination[])
                    .filter(item => includeActivity || item !== 'Activity')
                    .map(item => (
                      <Pressable
                        key={item}
                        accessibilityRole="button"
                        accessibilityState={{ selected: current === item }}
                        style={[
                          styles.item,
                          current === item && styles.selected,
                        ]}
                        onPress={() => {
                          close();
                          if (item !== current) navigate(item);
                        }}
                      >
                        <Text style={styles.itemText}>
                          {destinations[item]}
                        </Text>
                      </Pressable>
                    ))}
                </View>
                <View style={styles.appearance}>
                  <Text accessibilityRole="header" style={ui.heading}>
                    Appearance
                  </Text>
                  <View style={styles.choices}>
                    {modes.map(value => (
                      <Pressable
                        key={value}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: value === mode }}
                        style={[
                          styles.choice,
                          value === mode && styles.selected,
                        ]}
                        onPress={() => setMode(value)}
                      >
                        <Text style={styles.choiceText}>
                          {value.charAt(0).toUpperCase() + value.slice(1)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </ScrollView>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}
