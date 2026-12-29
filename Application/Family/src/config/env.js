import Config from 'react-native-config';

export const ENV = {
  API_BASE_URL: Config.API_BASE_URL || 'http://localhost:5000/api/v1',
  FAMILY_PORTAL_BASE_PATH: Config.FAMILY_PORTAL_BASE_PATH || '/family-portal',
  COLLECTOR_PORTAL_BASE_PATH: Config.COLLECTOR_PORTAL_BASE_PATH || '/collector-portal',
  APP_ENV: Config.APP_ENV || 'development',
  REQUEST_TIMEOUT_MS: Number(Config.REQUEST_TIMEOUT_MS || 20000),
};
