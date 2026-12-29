import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  THEME_MODE: '@family_app_theme_mode',
  LANGUAGE: '@family_app_language',
  ONBOARDING_SEEN: '@family_app_onboarding_seen',
};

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
      // Ignore non-critical preference storage errors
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
      // Ignore
    }
  },

  async hasSeenWelcome() {
    try {
      const val = await AsyncStorage.getItem(KEYS.ONBOARDING_SEEN);
      return val === 'true';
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
