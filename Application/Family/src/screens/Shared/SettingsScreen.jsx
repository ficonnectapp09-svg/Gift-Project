import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronRight, Lock, LogOut, Moon, Smartphone, Sun } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import SectionHeader from '../../components/common/SectionHeader';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ConfirmModal from '../../components/modals/ConfirmModal';
import { useTheme } from '../../context/ThemeContext';
import { logoutUser } from '../../store/slices/authSlice';
import { resetNotifications } from '../../store/slices/notificationsSlice';
import { getRoleDisplayLabel } from '../../constants/roles';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const THEME_OPTIONS = [
  { key: 'light', label: 'Light', icon: Sun },
  { key: 'dark', label: 'Dark', icon: Moon },
  { key: 'system', label: 'System', icon: Smartphone },
];

const SettingsScreen = ({ navigation, changePasswordRoute }) => {
  const { theme, themePreference, setThemeMode } = useTheme();
  const dispatch = useDispatch();
  const { user, role } = useSelector((state) => state.auth);
  const [logoutVisible, setLogoutVisible] = useState(false);

  const handleLogout = async () => {
    setLogoutVisible(false);
    dispatch(resetNotifications());
    await dispatch(logoutUser());
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Settings" subtitle={getRoleDisplayLabel(role)} showBack />

      <SectionHeader title="Appearance" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <Text style={[TYPOGRAPHY.caption, styles.hint, { color: theme.colors.textSecondary }]}>
          Switch between Ivory Light Mode, Velvet Dark Mode, or System default.
        </Text>
        <View style={[styles.segmentedTrack, { backgroundColor: theme.colors.surfaceAlt }]}>
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = themePreference === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                activeOpacity={0.85}
                onPress={() => setThemeMode(opt.key)}
                style={[
                  styles.segmentBtn,
                  selected && {
                    backgroundColor: theme.colors.surface,
                    ...theme.shadows.sm,
                  },
                ]}>
                <Icon
                  size={16}
                  color={selected ? theme.colors.primary : theme.colors.textSecondary}
                />
                <Text
                  style={[
                    TYPOGRAPHY.captionMedium,
                    styles.segmentLabel,
                    { color: selected ? theme.colors.primary : theme.colors.textSecondary },
                  ]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <SectionHeader title="Account & Security" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
          Signed in as {user?.name || user?.fullName || 'User'} ({user?.email || '—'})
        </Text>
        {Boolean(changePasswordRoute) && (
          <TouchableOpacity
            onPress={() => navigation.navigate(changePasswordRoute)}
            style={[styles.linkRow, { borderTopColor: theme.colors.divider }]}>
            <View style={styles.rowLeft}>
              <Lock size={17} color={theme.colors.primary} />
              <Text style={[TYPOGRAPHY.bodyMedium, styles.rowLabel, { color: theme.colors.text }]}>
                Change Password
              </Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>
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
        message="Sign out of your Wedding Family & Moi account on this device?"
        confirmLabel="Logout"
        confirmVariant="danger"
        onConfirm={handleLogout}
        onCancel={() => setLogoutVisible(false)}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  hint: {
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
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowLabel: {
    marginLeft: SPACING.sm,
  },
  logoutBtn: {
    marginTop: SPACING.lg,
  },
});

export default SettingsScreen;
