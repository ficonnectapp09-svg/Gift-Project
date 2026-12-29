import * as Keychain from 'react-native-keychain';

const SERVICE_ACCESS = 'com.weddingfamily.access_token';
const SERVICE_REFRESH = 'com.weddingfamily.refresh_token';

/**
 * Secure token storage backed by Keychain (iOS) / Keystore (Android).
 */
export const secureStorage = {
  async setTokens(accessToken, refreshToken) {
    if (accessToken) {
      await Keychain.setGenericPassword('access', accessToken, { service: SERVICE_ACCESS });
    }
    if (refreshToken) {
      await Keychain.setGenericPassword('refresh', refreshToken, { service: SERVICE_REFRESH });
    }
  },

  async getAccessToken() {
    try {
      const creds = await Keychain.getGenericPassword({ service: SERVICE_ACCESS });
      return creds ? creds.password : null;
    } catch {
      return null;
    }
  },

  async getRefreshToken() {
    try {
      const creds = await Keychain.getGenericPassword({ service: SERVICE_REFRESH });
      return creds ? creds.password : null;
    } catch {
      return null;
    }
  },

  async clearTokens() {
    await Promise.allSettled([
      Keychain.resetGenericPassword({ service: SERVICE_ACCESS }),
      Keychain.resetGenericPassword({ service: SERVICE_REFRESH }),
    ]);
  },
};
