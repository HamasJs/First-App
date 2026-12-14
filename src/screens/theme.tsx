import React, {
  createContext,
  useCallback,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useMemo,
  useState,
} from 'react';
import { DarkTheme, DefaultTheme } from '@react-navigation/native';
import { Platform, useColorScheme } from 'react-native';
import android from '../specs/NativeAppBlocker';
import ios from '../specs/NativeScreenTime';

const light = {
  background: '#F2F0FF',
  ink: '#21173C',
  muted: '#5A5070',
  accent: '#5D3FDA',
  onAccent: '#FFFFFF',
  surface: '#FCFAFF',
  border: '#D8CFF2',
  pale: '#E7DFFF',
  stage: '#24154C',
  stageText: '#E9E0FF',
  highlight: '#FFAB9A',
  ring: '#7255AC',
  ringBright: '#AF92E6',
};

const dark: typeof light = {
  background: '#130E21',
  ink: '#F7F0FF',
  muted: '#C0B3D4',
  accent: '#C3AEFF',
  onAccent: '#26134E',
  surface: '#20172F',
  border: '#453655',
  pale: '#33234B',
  stage: '#321E59',
  stageText: '#EEE3FF',
  highlight: '#FFAB9A',
  ring: '#8466BF',
  ringBright: '#BDA0F7',
};

export type Palette = typeof light;
export type AppearanceMode = 'system' | 'light' | 'dark';

type ThemeState = {
  palette: Palette;
  isDark: boolean;
  mode: AppearanceMode;
  setMode: (mode: AppearanceMode) => void;
  navigationTheme: typeof DefaultTheme;
};

const ThemeContext = createContext<ThemeState>({
  palette: light,
  isDark: false,
  mode: 'system',
  setMode: () => {},
  navigationTheme: DefaultTheme,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setCurrentMode] = useState<AppearanceMode>('system');
  const edited = useRef(false);
  const storage = Platform.OS === 'ios' ? ios : android;

  useEffect(() => {
    let mounted = true;
    storage
      ?.getAppearance?.()
      .then(saved => {
        if (
          mounted &&
          !edited.current &&
          (saved === 'system' || saved === 'light' || saved === 'dark')
        ) {
          setCurrentMode(saved);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [storage]);

  const setMode = useCallback(
    (next: AppearanceMode) => {
      edited.current = true;
      setCurrentMode(next);
      storage?.setAppearance?.(next).catch(() => {});
    },
    [storage],
  );
  const system = useColorScheme();
  const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';

  const value = useMemo(() => {
    const palette = isDark ? dark : light;
    const base = isDark ? DarkTheme : DefaultTheme;
    const navigationTheme = {
      ...base,
      colors: {
        ...base.colors,
        background: palette.background,
        card: palette.background,
        text: palette.ink,
        border: palette.border,
        primary: palette.accent,
      },
    };
    return { palette, isDark, mode, setMode, navigationTheme };
  }, [isDark, mode, setMode]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function useThemedStyles<T>(create: (palette: Palette) => T): T {
  const { palette } = useTheme();
  return useMemo(() => create(palette), [create, palette]);
}
