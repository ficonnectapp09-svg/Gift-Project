import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSelector } from 'react-redux';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import SectionHeader from '../../components/common/SectionHeader';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { FAMILY_ROUTES } from '../../constants/routes';
import { getRoleDisplayLabel } from '../../constants/roles';
import { RADIUS, SPACING } from '../../theme/theme';

const FamilyProfileScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { user, role } = useSelector((state) => state.auth);

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Family Profile" subtitle={getRoleDisplayLabel(role)} showBack />

      <SectionHeader title="Account Information" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Name" value={user?.name || user?.fullName} />
        <DetailRow label="Email" value={user?.email} />
        <DetailRow label="Mobile" value={user?.phone || user?.mobileNumber} />
        <DetailRow label="Portal Role" value={getRoleDisplayLabel(role)} />
        <DetailRow
          label="Status"
          rightElement={<StatusBadge status={user?.status || 'active'} />}
          isLast
        />
      </View>

      <PrimaryButton
        title="Security & Theme Settings"
        variant="outline"
        onPress={() => navigation.navigate(FAMILY_ROUTES.SETTINGS)}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
});

export default FamilyProfileScreen;
