import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { LogOut, Settings } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import SectionHeader from '../../components/common/SectionHeader';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ConfirmModal from '../../components/modals/ConfirmModal';
import { useTheme } from '../../context/ThemeContext';
import { logoutUser } from '../../store/slices/authSlice';
import { resetNotifications } from '../../store/slices/notificationsSlice';
import { COLLECTOR_ROUTES } from '../../constants/routes';
import { getRoleDisplayLabel } from '../../constants/roles';
import { RADIUS, SPACING } from '../../theme/theme';

const CollectorProfileScreen = ({ navigation }) => {
  const { theme } = useTheme();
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
      <AppHeader
        title="Collector Profile"
        subtitle={getRoleDisplayLabel(role)}
        rightAction={
          <>
            <ThemeToggleButton compact />
            <TouchableOpacity
              onPress={() => navigation.navigate(COLLECTOR_ROUTES.SETTINGS)}
              accessibilityLabel="Settings"
              style={[
                styles.iconBtn,
                { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border },
              ]}>
              <Settings size={18} color={theme.colors.text} />
            </TouchableOpacity>
          </>
        }
      />

      <SectionHeader title="Collector Information" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Name" value={user?.name || user?.fullName} />
        <DetailRow label="Mobile Number" value={user?.phone || user?.mobileNumber} />
        <DetailRow label="Email" value={user?.email} />
        <DetailRow label="Assigned Role" value={getRoleDisplayLabel(role)} />
        <DetailRow
          label="Account Status"
          rightElement={<StatusBadge status={user?.status || 'active'} />}
          isLast
        />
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
        message="Sign out of your Moi Collector account?"
        confirmLabel="Logout"
        confirmVariant="danger"
        onConfirm={handleLogout}
        onCancel={() => setLogoutVisible(false)}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  logoutBtn: {
    marginTop: SPACING.md,
  },
});

export default CollectorProfileScreen;
