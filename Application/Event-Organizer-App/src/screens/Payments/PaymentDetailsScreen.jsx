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
import { paymentService } from '../../services/paymentService';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING } from '../../styles/theme';

const PaymentDetailsScreen = ({ route }) => {
  const { theme } = useTheme();
  const id = route?.params?.id;

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => paymentService.getPaymentById(id, signal),
    [id],
  );

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Payment Details" showBack />

      {isLoading && !data ? (
        <LoadingState message="Loading payment details..." />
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
          <DetailRow label="Transaction ID" value={data?.transactionId || data?.id || id} />
          <DetailRow label="Payment Amount" value={formatCurrency(data?.amount)} />
          <DetailRow
            label="Payment Status"
            rightElement={<StatusBadge status={data?.status} />}
          />
          <DetailRow
            label="Payment Date"
            value={formatDateTime(data?.paymentDate || data?.createdAt)}
          />
          <DetailRow label="Payment Method" value={data?.method || data?.paymentMethod} />
          <DetailRow label="Settlement Ref" value={data?.settlementReference} />
          <DetailRow label="Remarks" value={data?.description || data?.notes} isLast />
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

export default PaymentDetailsScreen;
