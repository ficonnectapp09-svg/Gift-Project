/**
 * Event Organizer Backend REST API Endpoints.
 * Scoped strictly to Event Organizer Backend endpoints.
 * Do not add Super Admin, Bride Family, Groom Family, Guest, or Collection Executive endpoints.
 */
export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REFRESH_TOKEN: '/auth/refresh-token',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    SESSION: '/auth/session',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  DASHBOARD: {
    OVERVIEW: '/dashboard',
  },
  PROFILE: {
    GET: '/profile',
    UPDATE: '/profile',
    UPLOAD_PHOTO: '/profile/photo',
  },
  REFERRALS: {
    SUMMARY: '/referrals/summary',
    LIST: '/referrals',
    DETAIL: (id) => `/referrals/${id}`,
  },
  FAMILIES: {
    LIST: '/families',
    DETAIL: (id) => `/families/${id}`,
  },
  WEDDINGS: {
    LIST: '/weddings',
    DETAIL: (id) => `/weddings/${id}`,
  },
  EVENT_TYPES: {
    LIST: '/../event-types',
  },
  COMMISSIONS: {
    SUMMARY: '/commissions/summary',
    LIST: '/commissions',
    DETAIL: (id) => `/commissions/${id}`,
  },
  EARNINGS: {
    SUMMARY: '/earnings/summary',
    HISTORY: '/earnings/history',
  },
  SETTLEMENTS: {
    SUMMARY: '/settlements/summary',
    LIST: '/settlements',
    CREATE: '/settlements',
    DETAIL: (id) => `/settlements/${id}`,
  },
  PAYMENTS: {
    LIST: '/payments',
    DETAIL: (id) => `/payments/${id}`,
  },
  NOTIFICATIONS: {
    LIST: '/notifications',
    MARK_READ: (id) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/read-all',
  },
  SUPPORT: {
    LIST: '/support/tickets',
    CREATE: '/support/tickets',
    DETAIL: (id) => `/support/tickets/${id}`,
    REPLY: (id) => `/support/tickets/${id}/replies`,
  },
  SETTINGS: {
    PREFERENCES: '/settings/preferences',
  },
};
