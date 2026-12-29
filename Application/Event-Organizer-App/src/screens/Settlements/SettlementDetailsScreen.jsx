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
import { settlementService } from '../../services/settlementService';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING } from '../../styles/theme';

const SettlementDetailsScreen = ({ route }) => {
  const { theme } = useTheme();
  const id = route?.params?.id;

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => settlementService.getSettlementById(id, signal),
    [id],
  );

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Settlement Details" showBack />

      {isLoading && !data ? (
        <LoadingState message="Loading settlement details..." />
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
          <DetailRow label="Settlement ID" value={data?.settlementCode || data?.id || id} />
          <DetailRow label="Requested Amount" value={formatCurrency(data?.amount)} />
          <DetailRow
            label="Status"
            rightElement={<StatusBadge status={data?.status} />}
          />
          <DetailRow
            label="Requested On"
            value={formatDateTime(data?.requestedAt || data?.createdAt)}
          />
          <DetailRow label="Payment Reference" value={data?.paymentReference} />
          <DetailRow
            label="Processed On"
            value={data?.processedAt ? formatDateTime(data.processedAt) : '—'}
          />
          {Boolean(data?.rejectionReason) && (
            <DetailRow label="Rejection Reason" value={data.rejectionReason} />
          )}
          <DetailRow label="Notes" value={data?.notes} isLast />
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

export default SettlementDetailsScreen;
