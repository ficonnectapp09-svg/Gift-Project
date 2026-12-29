import React from 'react';
import { StyleSheet, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { referralService } from '../../services/referralService';
import { formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING } from '../../styles/theme';

const ReferralDetailsScreen = ({ route }) => {
  const { theme } = useTheme();
  const id = route?.params?.id;

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => referralService.getReferralById(id, signal),
    [id],
  );

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Referral Details" showBack />

      {isLoading && !data ? (
        <LoadingState message="Loading referral details..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : (
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <DetailRow label="Referral ID" value={data?.id || data?._id || id} />
          <DetailRow label="Family / Contact" value={data?.familyName || data?.referredName} />
          <DetailRow label="Family Side" value={data?.familyType} />
          <DetailRow
            label="Status"
            rightElement={<StatusBadge status={data?.status} />}
          />
          <DetailRow
            label="Referral Date"
            value={formatDateTime(data?.referralDate || data?.createdAt)}
          />
          <DetailRow label="Attribution Code" value={data?.referralCode} />
          <DetailRow label="Remarks" value={data?.notes || data?.remarks} isLast />
        </View>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginTop: SPACING.md,
  },
});

export default ReferralDetailsScreen;
