import Config from 'react-native-config';

/**
 * Environment configuration wrapper.
 * Reads values strictly from react-native-config (.env).
 * Never hardcode API URLs, credentials, or production secrets here.
 */
const ENV = {
  API_BASE_URL: (Config.API_BASE_URL || '').replace(/\/+$/, ''),
  API_TIMEOUT_MS: Number(Config.API_TIMEOUT_MS) || 15000,
  APP_ENV: Config.APP_ENV || (__DEV__ ? 'development' : 'production'),
  ENABLE_API_LOGGING: Config.ENABLE_API_LOGGING === 'true' && __DEV__,
};

export const isApiConfigured = () => Boolean(ENV.API_BASE_URL);

export default ENV;
