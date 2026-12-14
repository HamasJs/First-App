import React from 'react';
import { ScrollView, Text } from 'react-native';
import type { Permissions } from '../specs/NativeAppBlocker';
import { Action, Card, PageTitle, useUI } from './ui';

const steps = [
  {
    key: 'usage',
    title: 'Usage access',
    detail:
      'Check which app opens while monitoring is on, even when Mindful Pause is closed. App usage stays on this device.',
  },
  {
    key: 'overlay',
    title: 'Display over other apps',
    detail: 'Show a breathing pause over the app you opened.',
  },
  {
    key: 'notifications',
    title: 'Notifications',
    detail: 'Keep monitoring visible in the notification shade.',
  },
] as const;

type Props = { finish: () => void } & (
  | { permissions: Permissions; openSettings: (type: string) => void }
  | { authorized: boolean; busy: boolean; authorize: () => void }
);

export function OnboardingScreen(props: Props) {
  const ui = useUI();
  const cards =
    'permissions' in props
      ? steps.map(({ key, title, detail }) => ({
          title,
          detail,
          granted: props.permissions[key],
          busy: false,
          label: `Open ${title.toLowerCase()} settings`,
          action: () => props.openSettings(key),
        }))
      : [
          {
            title: 'Screen Time',
            detail:
              'Allow iOS to shield the apps, categories, and websites you choose.',
            granted: props.authorized,
            busy: props.busy,
            label: 'Authorize Screen Time',
            action: props.authorize,
          },
        ];
  const ready =
    'permissions' in props
      ? props.permissions.usage && props.permissions.overlay
      : props.authorized;
  return (
    <ScrollView style={ui.page} contentContainerStyle={ui.content}>
      <PageTitle
        title="Make space for a pause"
        description="Choose the apps you want to open more intentionally. Your choices and activity stay on this device."
      />
      {cards.map(({ title, detail, granted, busy, label, action }) => (
        <Card key={title}>
          <Text style={ui.heading}>{title}</Text>
          <Text style={ui.text}>{detail}</Text>
          {granted ? (
            <Text style={ui.text}>Granted</Text>
          ) : (
            !busy && <Action label={label} onPress={action} />
          )}
        </Card>
      ))}
      {ready && <Action label="Go to dashboard" onPress={props.finish} />}
    </ScrollView>
  );
}
