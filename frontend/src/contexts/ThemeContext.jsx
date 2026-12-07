import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ThemeContext = createContext(null);
const PREFS_KEY = 'bloomrakshak_ui_prefs';

const DEFAULT_PREFS = {
  theme: 'light',
  reducedMotion: false,
  highContrast: false,
  largeText: false,
};

export function ThemeProvider({ children }) {
  const [uiPrefs, setUiPrefs] = useState(() => {
    try {
      const raw = window.localStorage.getItem(PREFS_KEY);
      return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(uiPrefs));
    } catch {
      // ignore
    }
    const root = document.documentElement;
    root.classList.toggle('theme-forest-dark', uiPrefs.theme === 'forest_dark');
    root.classList.toggle('reduce-motion-mode', Boolean(uiPrefs.reducedMotion));
    root.classList.toggle('high-contrast-mode', Boolean(uiPrefs.highContrast));
    root.classList.toggle('large-text-mode', Boolean(uiPrefs.largeText));
  }, [uiPrefs]);

  const updateUiPrefs = useCallback((patch) => {
    setUiPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <ThemeContext.Provider value={{ uiPrefs, updateUiPrefs }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
