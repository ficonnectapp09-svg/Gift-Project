import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DARK_THEME, LIGHT_THEME } from '../theme/theme';
import { TRANSLATIONS } from '../i18n/translations';

const ThemeContext = createContext({
  theme: LIGHT_THEME,
  isDark: false,
  language: 'en',
  t: (k) => k,
  toggleTheme: () => {},
  setLanguage: () => {},
});

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(false);
  const [language, setLanguageState] = useState('en');

  useEffect(() => {
    AsyncStorage.getItem('user_mobile_theme').then((val) => {
      if (val === 'dark') setIsDark(true);
    });
    AsyncStorage.getItem('user_mobile_lang').then((val) => {
      if (val === 'ta' || val === 'en') setLanguageState(val);
    });
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      AsyncStorage.setItem('user_mobile_theme', next ? 'dark' : 'light').catch(() => {});
      return next;
    });
  };

  const setLanguage = (lang) => {
    setLanguageState(lang);
    AsyncStorage.setItem('user_mobile_lang', lang).catch(() => {});
  };

  const theme = isDark ? DARK_THEME : LIGHT_THEME;
  const t = (key) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark,
        language,
        t,
        toggleTheme,
        setLanguage,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
