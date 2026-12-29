import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { buildTheme, LIGHT_THEME } from '../theme/theme';
import { preferencesStorage } from '../storage/preferencesStorage';

const VALID_MODES = ['light', 'dark', 'system'];

const ThemeContext = createContext({
  theme: LIGHT_THEME,
  themeMode: 'light',
  themePreference: 'system',
  familySide: 'bride',
  isDark: false,
  setThemeMode: () => {},
  toggleTheme: () => {},
  setFamilySide: () => {},
});

export const ThemeProvider = ({ children }) => {
  const systemScheme = useColorScheme();
  const [themePreference, setThemePreference] = useState('system');
  const [familySide, setFamilySide] = useState('bride');

  useEffect(() => {
    let mounted = true;
    preferencesStorage.getThemeMode().then((savedMode) => {
      if (mounted && VALID_MODES.includes(savedMode)) {
        setThemePreference(savedMode);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const themeMode =
    themePreference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themePreference;

  const setThemeMode = useCallback((mode) => {
    const validMode = VALID_MODES.includes(mode) ? mode : 'system';
    setThemePreference(validMode);
    preferencesStorage.setThemeMode(validMode);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = themeMode === 'dark' ? 'light' : 'dark';
    setThemePreference(next);
    preferencesStorage.setThemeMode(next);
  }, [themeMode]);

  const value = useMemo(() => {
    const isDark = themeMode === 'dark';
    const theme = buildTheme(themeMode, familySide);
    return {
      theme,
      themeMode,
      themePreference,
      familySide,
      isDark,
      setThemeMode,
      toggleTheme,
      setFamilySide,
    };
  }, [themeMode, themePreference, familySide, setThemeMode, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
