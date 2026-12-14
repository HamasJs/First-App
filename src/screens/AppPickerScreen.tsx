import { type Palette, useThemedStyles, useTheme } from './theme';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import NativeAppBlocker, {
  type LaunchableApp,
} from '../specs/NativeAppBlocker';
import { Action, Card, PageTitle, useUI } from './ui';

const createStyles = (palette: Palette) =>
  StyleSheet.create({
    input: {
      backgroundColor: palette.surface,
      borderRadius: 12,
      padding: 14,
      color: palette.ink,
    },
    icon: { width: 40, height: 40 },
    list: { gap: 8, paddingBottom: 16 },
  });

function AndroidAppList({
  blocked,
  toggle,
}: {
  blocked: string[];
  toggle: (name: string, enabled: boolean) => void;
}) {
  const ui = useUI();
  const styles = useThemedStyles(createStyles);
  const { palette, isDark } = useTheme();
  const [apps, setApps] = useState<LaunchableApp[]>();
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  useEffect(() => {
    let mounted = true;
    NativeAppBlocker?.getInstalledApps().then(
      value => {
        if (mounted) setApps(value);
      },
      () => {
        if (mounted) setFailed(true);
      },
    );
    return () => {
      mounted = false;
    };
  }, []);

  const query = search.trim().toLowerCase();
  return (
    <View style={[ui.page, ui.content]}>
      <PageTitle
        title="Choose your apps"
        description="Add a pause to apps you tend to open on autopilot."
      />
      <TextInput
        accessibilityLabel="Search apps"
        placeholder="Search apps"
        placeholderTextColor={palette.muted}
        keyboardAppearance={isDark ? 'dark' : 'light'}
        value={search}
        onChangeText={setSearch}
        style={styles.input}
        autoCorrect={false}
      />
      {failed ? (
        <Text style={ui.text}>
          Couldn’t load apps. Reopen this screen to try again.
        </Text>
      ) : !apps ? (
        <ActivityIndicator />
      ) : (
        <FlatList
          data={apps.filter(app =>
            `${app.name} ${app.packageName}`.toLowerCase().includes(query),
          )}
          keyExtractor={app => app.packageName}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={ui.text}>No matching apps.</Text>}
          renderItem={({ item }) => (
            <View style={[ui.card, ui.row]}>
              {!!item.icon && (
                <Image source={{ uri: item.icon }} style={styles.icon} />
              )}
              <View style={ui.fill}>
                <Text style={ui.heading}>{item.name}</Text>
                <Text style={ui.text}>{item.packageName}</Text>
              </View>
              <Switch
                accessibilityLabel={`Pause before opening ${item.name}`}
                value={blocked.includes(item.packageName)}
                onValueChange={enabled => toggle(item.packageName, enabled)}
              />
            </View>
          )}
        />
      )}
    </View>
  );
}

export function AppPickerScreen(
  props:
    | { blocked: string[]; toggle: (name: string, enabled: boolean) => void }
    | { count: number; busy: boolean; openPicker: () => void },
) {
  const ui = useUI();
  if ('blocked' in props) return <AndroidAppList {...props} />;
  return (
    <ScrollView style={ui.page} contentContainerStyle={ui.content}>
      <PageTitle
        title="Choose your apps"
        description="Add a pause to apps you tend to open on autopilot."
      />
      <Card>
        <Text style={ui.heading}>Choose what to shield</Text>
        <Text style={ui.text}>
          {props.count} selected apps, categories, or websites
        </Text>
        <Text style={ui.text}>
          Use the Screen Time picker to view or change your selection.
        </Text>
        {!props.busy && (
          <Action label="Open Screen Time picker" onPress={props.openPicker} />
        )}
      </Card>
    </ScrollView>
  );
}
