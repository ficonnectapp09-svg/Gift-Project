import React from 'react';
import { StyleSheet, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import SectionHeader from '../../components/common/SectionHeader';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { formatDate } from '../../utils/formatters';
import { RADIUS, SPACING } from '../../theme/theme';

const WeddingProfileScreen = () => {
  const { theme } = useTheme();
  const { data: wedding, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => familyService.getWeddingProfile(signal),
    [],
  );

  if (isLoading && !wedding) {
    return (
      <ScreenWrapper>
        <AppHeader title="Wedding Profile" showBack />
        <LoadingState message="Loading wedding profile..." />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Wedding Profile" subtitle="Event & family details" showBack />
      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      <SectionHeader title="Wedding Details" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Wedding ID" value={wedding?.weddingCode || wedding?.id || wedding?._id} />
        <DetailRow label="Bride Name" value={wedding?.brideName} />
        <DetailRow label="Groom Name" value={wedding?.groomName} />
        <DetailRow label="Wedding Date" value={formatDate(wedding?.weddingDate)} />
        <DetailRow label="Wedding Time" value={wedding?.weddingTime || wedding?.muhurthamTime} />
        <DetailRow label="Venue" value={wedding?.venue} />
        <DetailRow label="Venue Address" value={wedding?.venueAddress} />
        <DetailRow
          label="Status"
          rightElement={<StatusBadge status={wedding?.status || 'active'} />}
          isLast
        />
      </View>

      <SectionHeader title="Family Side Contact" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Family Head" value={wedding?.familyHeadName || wedding?.contactName} />
        <DetailRow label="Contact Phone" value={wedding?.contactPhone} />
        <DetailRow label="Contact Email" value={wedding?.contactEmail} isLast />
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
});

export default WeddingProfileScreen;
