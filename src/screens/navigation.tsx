import React from 'react';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import { MenuButton, destinations } from './Sidebar';
import { useTheme } from './theme';

type Destination = keyof typeof destinations;
type Routes = Record<Destination, undefined>;
type MenuRoute = {
  navigation: { navigate: (name: Destination) => void };
  route: { name: Destination };
};

export const Stack = createNativeStackNavigator<Routes>();

export function useScreenOptions(includeActivity: boolean, ready: boolean) {
  const { palette } = useTheme();
  return ({ navigation, route }: MenuRoute): NativeStackNavigationOptions => {
    const menuButton = () => (
      <MenuButton
        current={route.name}
        includeActivity={includeActivity}
        navigate={name =>
          navigation.navigate(
            !ready && (name === 'Apps' || name === 'Settings')
              ? 'Permissions'
              : name,
          )
        }
      />
    );
    return {
      title: destinations[route.name],
      headerStyle: { backgroundColor: palette.background },
      headerTintColor: palette.ink,
      headerShadowVisible: false,
      contentStyle: { backgroundColor: palette.background },
      headerLeft: route.name === 'Dashboard' ? menuButton : undefined,
      headerRight: route.name !== 'Dashboard' ? menuButton : undefined,
    };
  };
}
