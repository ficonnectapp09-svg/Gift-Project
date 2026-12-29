import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  THEME_MODE: '@event_organizer_theme_mode',
  LANGUAGE: '@event_organizer_language',
  ONBOARDING_SEEN: '@event_organizer_onboarding_seen',
};

/**
 * Non-sensitive user preference storage.
 * Do NOT store tokens, passwords, or sensitive PII here.
 */
export const preferencesStorage = {
  async getThemeMode() {
    try {
      return await AsyncStorage.getItem(KEYS.THEME_MODE);
    } catch {
      return null;
    }
  },

  async setThemeMode(mode) {
    try {
      await AsyncStorage.setItem(KEYS.THEME_MODE, mode);
    } catch {
      // Ignore storage write errors for non-critical UI preferences
    }
  },

  async getLanguage() {
    try {
      return await AsyncStorage.getItem(KEYS.LANGUAGE);
    } catch {
      return null;
    }
  },

  async setLanguage(language) {
    try {
      await AsyncStorage.setItem(KEYS.LANGUAGE, language);
    } catch {
      // Ignore storage write errors
    }
  },

  async hasSeenWelcome() {
    try {
      const value = await AsyncStorage.getItem(KEYS.ONBOARDING_SEEN);
      return value === 'true';
    } catch {
      return false;
    }
  },

  async setSeenWelcome() {
    try {
      await AsyncStorage.setItem(KEYS.ONBOARDING_SEEN, 'true');
    } catch {
      // Ignore
    }
  },
};
