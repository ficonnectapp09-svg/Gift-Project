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
import { commissionService } from '../../services/commissionService';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING } from '../../styles/theme';

const CommissionDetailsScreen = ({ route }) => {
  const { theme } = useTheme();
  const id = route?.params?.id;

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => commissionService.getCommissionById(id, signal),
    [id],
  );

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Commission Details" showBack />

      {isLoading && !data ? (
        <LoadingState message="Loading commission details..." />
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
          <DetailRow label="Commission ID" value={data?.id || data?._id || id} />
          <DetailRow label="Amount" value={formatCurrency(data?.amount)} />
          <DetailRow
            label="Status"
            rightElement={<StatusBadge status={data?.status} />}
          />
          <DetailRow label="Wedding" value={data?.weddingTitle || data?.weddingCode} />
          <DetailRow label="Referred Family" value={data?.familyName} />
          <DetailRow label="Reference" value={data?.reference || data?.transactionId} />
          <DetailRow
            label="Recorded On"
            value={formatDateTime(data?.createdAt || data?.commissionDate)}
          />
          <DetailRow label="Notes" value={data?.notes || data?.description} isLast />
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

export default CommissionDetailsScreen;
