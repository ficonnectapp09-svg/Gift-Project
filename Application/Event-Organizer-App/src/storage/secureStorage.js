import * as Keychain from 'react-native-keychain';

const TOKEN_SERVICE = 'com.eventorganizermobile.auth.tokens';
const TOKEN_USERNAME = 'organizer_session';

/**
 * Secure native credential storage using Keychain (iOS) / Keystore (Android).
 * Never stores plain-text passwords and never uses AsyncStorage for tokens.
 */
export const secureStorage = {
  async saveTokens({ accessToken, refreshToken }) {
    if (!accessToken) {
      return false;
    }
    const payload = JSON.stringify({
      accessToken,
      refreshToken: refreshToken || null,
      savedAt: Date.now(),
    });
    await Keychain.setGenericPassword(TOKEN_USERNAME, payload, {
      service: TOKEN_SERVICE,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    return true;
  },

  async getTokens() {
    try {
      const credentials = await Keychain.getGenericPassword({
        service: TOKEN_SERVICE,
      });
      if (!credentials || !credentials.password) {
        return null;
      }
      const parsed = JSON.parse(credentials.password);
      return {
        accessToken: parsed.accessToken || null,
        refreshToken: parsed.refreshToken || null,
      };
    } catch {
      return null;
    }
  },

  async clearTokens() {
    try {
      await Keychain.resetGenericPassword({ service: TOKEN_SERVICE });
      return true;
    } catch {
      return false;
    }
  },
};
