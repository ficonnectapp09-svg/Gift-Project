import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { CheckCircle2, Edit3 } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import SectionHeader from '../../components/common/SectionHeader';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { FAMILY_ROUTES } from '../../constants/routes';
import { formatCurrency } from '../../utils/formatters';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING } from '../../theme/theme';

const GuestDetailsScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const id = route?.params?.id;
  const [checkingIn, setCheckingIn] = useState(false);

  const { data: guest, isLoading, error, refetch } = useApiResource(
    (signal) => familyService.getGuestById(id, signal),
    [id],
  );

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      await familyService.checkInGuest(id);
      Alert.alert('Checked In', 'Guest attendance has been recorded.');
      refetch();
    } catch (err) {
      Alert.alert('Check-In Failed', extractApiError(err));
    } finally {
      setCheckingIn(false);
    }
  };

  const record = guest || route?.params?.guest;

  if (isLoading && !record) {
    return (
      <ScreenWrapper>
        <AppHeader title="Guest Details" showBack />
        <LoadingState message="Loading guest details..." />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper scrollable>
      <AppHeader title={record?.fullName || record?.name || 'Guest Details'} showBack />
      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      <SectionHeader title="Profile & Contact" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Mobile Number" value={record?.mobileNumber || record?.phone} />
        <DetailRow label="Email" value={record?.email} />
        <DetailRow label="Relationship" value={record?.relationship} />
        <DetailRow label="Group" value={record?.familyGroup} />
        <DetailRow label="City" value={record?.city} />
        <DetailRow label="Address" value={record?.address} isLast />
      </View>

      <SectionHeader title="Invitation, RSVP & Moi" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow
          label="Invitation Status"
          rightElement={<StatusBadge status={record?.invitationStatus || 'pending'} />}
        />
        <DetailRow
          label="RSVP Status"
          rightElement={<StatusBadge status={record?.rsvpStatus || 'pending'} />}
        />
        <DetailRow
          label="Attendance"
          rightElement={<StatusBadge status={record?.attendanceStatus || 'not_attended'} />}
        />
        <DetailRow label="Assigned Moi Card" value={record?.assignedMoiCardCode || 'Not Assigned'} />
        <DetailRow
          label="Total Moi Contributed"
          value={formatCurrency(record?.totalMoiContributed)}
          isLast
        />
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          title="Edit Guest"
          variant="outline"
          icon={<Edit3 size={16} color={theme.colors.text} />}
          onPress={() => navigation.navigate(FAMILY_ROUTES.GUEST_FORM, { guest: record })}
        />
        <PrimaryButton
          title="Mark Attendance Check-In"
          loading={checkingIn}
          icon={<CheckCircle2 size={16} color={theme.colors.white} />}
          onPress={handleCheckIn}
        />
      </View>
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
  actions: {
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
});

export default GuestDetailsScreen;
