/**
 * Gift Project — Family App Design System
 * 4 Role-Specific Palettes (Light & Dark):
 * - Bride Family & Bride Collector: Deep Burgundy / Maroon + Champagne Gold + Warm Ivory
 * - Groom Family & Groom Collector: Deep Emerald Green + Antique Gold + Warm Ivory
 */
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  full: 9999,
};

export const TYPOGRAPHY = {
  h1: { fontSize: 26, fontWeight: '700', lineHeight: 34, letterSpacing: -0.4 },
  h2: { fontSize: 20, fontWeight: '700', lineHeight: 28, letterSpacing: -0.3 },
  h3: { fontSize: 17, fontWeight: '600', lineHeight: 24, letterSpacing: -0.2 },
  subtitle: { fontSize: 15, fontWeight: '600', lineHeight: 22 },
  body: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
  bodyMedium: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '400', lineHeight: 16 },
  captionMedium: { fontSize: 12, fontWeight: '600', lineHeight: 16 },
  overline: { fontSize: 11, fontWeight: '700', lineHeight: 14, letterSpacing: 0.8 },
};

const BRIDE_LIGHT = {
  mode: 'light',
  familySide: 'bride',
  colors: {
    primary: '#7A1330',
    primaryDark: '#5B0B22',
    primaryLight: '#FBF0F3',
    primarySoft: 'rgba(122, 19, 48, 0.09)',
    secondary: '#C89B3C',
    secondaryLight: '#FDF7E7',
    accent: '#B45309',
    background: '#FAF5EE',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceAlt: '#F3ECE2',
    text: '#241419',
    textSecondary: '#614A52',
    textMuted: '#99868D',
    border: '#E9DDD0',
    borderSubtle: '#F1E8DD',
    divider: '#F0E7DC',
    success: '#15803D',
    successBg: '#DCFCE7',
    warning: '#B45309',
    warningBg: '#FEF3C7',
    danger: '#B91C1C',
    dangerBg: '#FEE2E2',
    info: '#0369A1',
    infoBg: '#E0F2FE',
    neutral: '#64748B',
    neutralBg: '#F1F5F9',
    white: '#FFFFFF',
    black: '#000000',
    overlay: 'rgba(36, 20, 25, 0.55)',
    tabBar: '#6E102B',
    tabBarInactive: 'rgba(255, 255, 255, 0.65)',
    tabBarActive: '#FDE68A',
    heroBg: '#6E102B',
    heroBgDeep: '#4F081D',
    heroSurface: 'rgba(255, 255, 255, 0.14)',
    heroText: '#FFFDF9',
    heroTextMuted: '#F5D8E0',
    goldBorder: '#D4AF37',
  },
};

const BRIDE_DARK = {
  mode: 'dark',
  familySide: 'bride',
  colors: {
    primary: '#C43B63',
    primaryDark: '#7A1330',
    primaryLight: '#2E111B',
    primarySoft: 'rgba(196, 59, 99, 0.18)',
    secondary: '#E2B954',
    secondaryLight: '#2B2210',
    accent: '#F59E0B',
    background: '#12090C',
    surface: '#1D1116',
    surfaceElevated: '#26171D',
    surfaceAlt: '#2B1B22',
    text: '#FAF5EE',
    textSecondary: '#D8C5CB',
    textMuted: '#8F7880',
    border: '#38222B',
    borderSubtle: '#2C1A21',
    divider: '#2E1B23',
    success: '#22C55E',
    successBg: '#052E16',
    warning: '#F59E0B',
    warningBg: '#451A03',
    danger: '#EF4444',
    dangerBg: '#450A0A',
    info: '#38BDF8',
    infoBg: '#082F49',
    neutral: '#94A3B8',
    neutralBg: '#2B1B22',
    white: '#FFFFFF',
    black: '#000000',
    overlay: 'rgba(0, 0, 0, 0.78)',
    tabBar: '#2A0B15',
    tabBarInactive: 'rgba(255, 255, 255, 0.58)',
    tabBarActive: '#FCD34D',
    heroBg: '#520B20',
    heroBgDeep: '#360614',
    heroSurface: 'rgba(255, 255, 255, 0.11)',
    heroText: '#FAF5EE',
    heroTextMuted: '#ECC9D3',
    goldBorder: '#E2B954',
  },
};

const GROOM_LIGHT = {
  mode: 'light',
  familySide: 'groom',
  colors: {
    primary: '#0E5A3E',
    primaryDark: '#09402C',
    primaryLight: '#EBF7F2',
    primarySoft: 'rgba(14, 90, 62, 0.09)',
    secondary: '#C89B3C',
    secondaryLight: '#FDF7E7',
    accent: '#B45309',
    background: '#FAF5EE',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceAlt: '#EAF2EE',
    text: '#11221B',
    textSecondary: '#445C52',
    textMuted: '#82998F',
    border: '#D6E5DD',
    borderSubtle: '#E6F0EB',
    divider: '#E8F0EC',
    success: '#15803D',
    successBg: '#DCFCE7',
    warning: '#B45309',
    warningBg: '#FEF3C7',
    danger: '#B91C1C',
    dangerBg: '#FEE2E2',
    info: '#0369A1',
    infoBg: '#E0F2FE',
    neutral: '#64748B',
    neutralBg: '#F1F5F9',
    white: '#FFFFFF',
    black: '#000000',
    overlay: 'rgba(17, 34, 27, 0.55)',
    tabBar: '#0B4B34',
    tabBarInactive: 'rgba(255, 255, 255, 0.65)',
    tabBarActive: '#FDE68A',
    heroBg: '#0B4B34',
    heroBgDeep: '#063222',
    heroSurface: 'rgba(255, 255, 255, 0.14)',
    heroText: '#FFFDF9',
    heroTextMuted: '#CBEAD9',
    goldBorder: '#D4AF37',
  },
};

const GROOM_DARK = {
  mode: 'dark',
  familySide: 'groom',
  colors: {
    primary: '#259B6E',
    primaryDark: '#0E5A3E',
    primaryLight: '#0D291E',
    primarySoft: 'rgba(37, 155, 110, 0.18)',
    secondary: '#E2B954',
    secondaryLight: '#2B2210',
    accent: '#F59E0B',
    background: '#08120E',
    surface: '#101F19',
    surfaceElevated: '#152821',
    surfaceAlt: '#1A3028',
    text: '#F3FAF6',
    textSecondary: '#C2D9CE',
    textMuted: '#739184',
    border: '#1F3B30',
    borderSubtle: '#193027',
    divider: '#1B342A',
    success: '#22C55E',
    successBg: '#052E16',
    warning: '#F59E0B',
    warningBg: '#451A03',
    danger: '#EF4444',
    dangerBg: '#450A0A',
    info: '#38BDF8',
    infoBg: '#082F49',
    neutral: '#94A3B8',
    neutralBg: '#1A3028',
    white: '#FFFFFF',
    black: '#000000',
    overlay: 'rgba(0, 0, 0, 0.78)',
    tabBar: '#092B1E',
    tabBarInactive: 'rgba(255, 255, 255, 0.58)',
    tabBarActive: '#FCD34D',
    heroBg: '#0A3E2B',
    heroBgDeep: '#052418',
    heroSurface: 'rgba(255, 255, 255, 0.11)',
    heroText: '#F3FAF6',
    heroTextMuted: '#BCE3D0',
    goldBorder: '#E2B954',
  },
};

const LIGHT_SHADOWS = {
  sm: {
    shadowColor: '#1E1417',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#1E1417',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.09,
    shadowRadius: 10,
    elevation: 3,
  },
  lg: {
    shadowColor: '#1E1417',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
};

const DARK_SHADOWS = {
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.36,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.48,
    shadowRadius: 18,
    elevation: 8,
  },
};

export const buildTheme = (mode = 'light', familySide = 'bride') => {
  const isDark = mode === 'dark';
  const base =
    familySide === 'groom'
      ? isDark
        ? GROOM_DARK
        : GROOM_LIGHT
      : isDark
        ? BRIDE_DARK
        : BRIDE_LIGHT;
  return {
    ...base,
    shadows: isDark ? DARK_SHADOWS : LIGHT_SHADOWS,
  };
};

export const LIGHT_THEME = buildTheme('light', 'bride');
export const DARK_THEME = buildTheme('dark', 'bride');
