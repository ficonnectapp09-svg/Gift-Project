import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch } from 'react-redux';
import {
  Bell,
  ChevronRight,
  FileText,
  Globe,
  Lock,
  LogOut,
  Mail,
  Moon,
  Shield,
  Smartphone,
  Sun,
} from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import SectionHeader from '../../components/common/SectionHeader';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ConfirmModal from '../../components/modals/ConfirmModal';
import { useTheme } from '../../context/ThemeContext';
import { logoutOrganizer } from '../../redux/slices/authSlice';
import { resetDashboard } from '../../redux/slices/dashboardSlice';
import { resetNotifications } from '../../redux/slices/notificationsSlice';
import { settingsService } from '../../services/settingsService';
import { preferencesStorage } from '../../storage/preferencesStorage';
import { PROFILE_ROUTES } from '../../constants/routes';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const THEME_OPTIONS = [
  { key: 'light', label: 'Light', icon: Sun },
  { key: 'dark', label: 'Dark', icon: Moon },
  { key: 'system', label: 'System', icon: Smartphone },
];

const SettingsScreen = ({ navigation }) => {
  const { theme, themePreference, setThemeMode } = useTheme();
  const dispatch = useDispatch();
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [language, setLanguage] = useState('en');
  const [logoutVisible, setLogoutVisible] = useState(false);

  useEffect(() => {
    preferencesStorage.getLanguage().then((savedLang) => {
      if (savedLang) {
        setLanguage(savedLang);
      }
    });
  }, []);

  const handleToggleNotificationPref = async (key, nextValue) => {
    if (key === 'pushEnabled') {
      setPushEnabled(nextValue);
    } else {
      setEmailAlerts(nextValue);
    }
    try {
      await settingsService.updatePreferences({
        pushEnabled: key === 'pushEnabled' ? nextValue : pushEnabled,
        emailAlerts: key === 'emailAlerts' ? nextValue : emailAlerts,
        language,
      });
    } catch {
      // Backend preference sync is optional until endpoint is live
    }
  };

  const handleCycleLanguage = async () => {
    const nextLang = language === 'en' ? 'ta' : 'en';
    setLanguage(nextLang);
    await preferencesStorage.setLanguage(nextLang);
    try {
      await settingsService.updatePreferences({ language: nextLang });
    } catch {
      // Ignore if backend endpoint is not yet connected
    }
  };

  const handleLogout = async () => {
    setLogoutVisible(false);
    dispatch(resetDashboard());
    dispatch(resetNotifications());
    await dispatch(logoutOrganizer());
  };

  const renderLinkRow = (icon, label, onPress, rightText, isLast = false) => {
    const Icon = icon;
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.75}
        style={[
          isLast ? styles.lastRow : styles.row,
          !isLast && { borderBottomColor: theme.colors.divider },
        ]}>
        <View style={styles.rowLeft}>
          <View style={[styles.rowIconBox, { backgroundColor: theme.colors.primarySoft }]}>
            <Icon size={16} color={theme.colors.primary} />
          </View>
          <Text style={[TYPOGRAPHY.bodyMedium, styles.rowLabel, { color: theme.colors.text }]}>
            {label}
          </Text>
        </View>
        <View style={styles.rowRight}>
          {Boolean(rightText) && (
            <Text style={[TYPOGRAPHY.captionMedium, styles.rightText, { color: theme.colors.primary }]}>
              {rightText}
            </Text>
          )}
          <ChevronRight size={18} color={theme.colors.textMuted} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Settings" subtitle="Theme, alerts & security" showBack />

      <SectionHeader title="Appearance" />
      <View
        style={[
          styles.themeCard,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <Text style={[TYPOGRAPHY.caption, styles.themeHint, { color: theme.colors.textSecondary }]}>
          Choose Light Mode, Dark Mode, or match your device system setting.
        </Text>
        <View style={[styles.segmentedTrack, { backgroundColor: theme.colors.surfaceAlt }]}>
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = themePreference === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                activeOpacity={0.85}
                onPress={() => setThemeMode(opt.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={[
                  styles.segmentBtn,
                  isSelected && {
                    backgroundColor: theme.colors.surface,
                    ...theme.shadows.sm,
                  },
                ]}>
                <Icon
                  size={16}
                  color={isSelected ? theme.colors.primary : theme.colors.textSecondary}
                />
                <Text
                  style={[
                    TYPOGRAPHY.captionMedium,
                    styles.segmentLabel,
                    { color: isSelected ? theme.colors.primary : theme.colors.textSecondary },
                  ]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <SectionHeader title="Notifications & Language" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <View style={[styles.row, { borderBottomColor: theme.colors.divider }]}>
          <View style={styles.rowLeft}>
            <View style={[styles.rowIconBox, { backgroundColor: theme.colors.primarySoft }]}>
              <Bell size={16} color={theme.colors.primary} />
            </View>
            <Text style={[TYPOGRAPHY.bodyMedium, styles.rowLabel, { color: theme.colors.text }]}>
              In-App & Push Notifications
            </Text>
          </View>
          <Switch
            value={pushEnabled}
            onValueChange={(val) => handleToggleNotificationPref('pushEnabled', val)}
            trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
          />
        </View>

        <View style={[styles.row, { borderBottomColor: theme.colors.divider }]}>
          <View style={styles.rowLeft}>
            <View style={[styles.rowIconBox, { backgroundColor: theme.colors.primarySoft }]}>
              <Mail size={16} color={theme.colors.primary} />
            </View>
            <Text style={[TYPOGRAPHY.bodyMedium, styles.rowLabel, { color: theme.colors.text }]}>
              Email Updates
            </Text>
          </View>
          <Switch
            value={emailAlerts}
            onValueChange={(val) => handleToggleNotificationPref('emailAlerts', val)}
            trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
          />
        </View>

        {renderLinkRow(
          Globe,
          'Language Preference',
          handleCycleLanguage,
          language === 'en' ? 'English' : 'Tamil',
          true,
        )}
      </View>

      <SectionHeader title="Security & Legal" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        {renderLinkRow(Lock, 'Change Password', () =>
          navigation.navigate(PROFILE_ROUTES.CHANGE_PASSWORD),
        )}
        {renderLinkRow(Shield, 'Privacy Information', () =>
          navigation.navigate(PROFILE_ROUTES.PRIVACY_POLICY, { type: 'privacy' }),
        )}
        {renderLinkRow(
          FileText,
          'Terms and Conditions',
          () => navigation.navigate(PROFILE_ROUTES.TERMS_CONDITIONS, { type: 'terms' }),
          null,
          true,
        )}
      </View>

      <PrimaryButton
        title="Logout"
        variant="danger"
        icon={<LogOut size={18} color={theme.colors.white} />}
        onPress={() => setLogoutVisible(true)}
        style={styles.logoutBtn}
      />

      <ConfirmModal
        visible={logoutVisible}
        title="Confirm Logout"
        message="Sign out from your Event Organizer account on this device?"
        confirmLabel="Logout"
        confirmVariant="danger"
        onConfirm={handleLogout}
        onCancel={() => setLogoutVisible(false)}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  themeCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  themeHint: {
    marginBottom: SPACING.md,
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.sm + 2,
  },
  segmentLabel: {
    marginLeft: 6,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  lastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rowIconBox: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    marginLeft: SPACING.md,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightText: {
    marginRight: 6,
  },
  logoutBtn: {
    marginTop: SPACING.lg,
  },
});

export default SettingsScreen;
