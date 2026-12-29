import React, { createContext, useContext, useEffect, useState } from 'react';
import { Language, TRANSLATIONS } from '../i18n/translations';

interface ThemeContextValue {
  isDark: boolean;
  language: Language;
  t: (key: string) => string;
  toggleDark: () => void;
  setLanguage: (lang: Language) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  language: 'en',
  t: (k) => k,
  toggleDark: () => {},
  setLanguage: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem('user_web_theme') === 'dark');
  const [language, setLanguage] = useState<Language>(
    () => (localStorage.getItem('user_web_lang') as Language) || 'en'
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    localStorage.setItem('user_web_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem('user_web_lang', language);
  }, [language]);

  const t = (key: string) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        language,
        t,
        toggleDark: () => setIsDark((p) => !p),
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
