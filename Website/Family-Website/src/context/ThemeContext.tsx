import React, { createContext, useContext, useEffect, useState } from 'react';
import { FamilySide } from '../constants/roles';

interface ThemeContextValue {
  isDark: boolean;
  familySide: FamilySide;
  toggleDark: () => void;
  setFamilySide: (side: FamilySide) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  familySide: 'bride',
  toggleDark: () => {},
  setFamilySide: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem('family_web_theme') === 'dark');
  const [familySide, setFamilySide] = useState<FamilySide>('bride');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('family_web_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        familySide,
        toggleDark: () => setIsDark((prev) => !prev),
        setFamilySide,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
