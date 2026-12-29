import React, { useMemo } from 'react';
import { CreditCard } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ListItemCard from '../../components/cards/ListItemCard';
import { useApiResource } from '../../hooks/useApiResource';
import { paymentService } from '../../services/paymentService';
import { EARNINGS_ROUTES } from '../../constants/routes';
import { formatCurrency, formatDate } from '../../utils/formatters';

const PaymentsScreen = ({ navigation }) => {
  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => paymentService.getPayments({}, signal),
    [],
  );

  const payments = useMemo(() => {
    if (Array.isArray(data)) {
      return data;
    }
    return data?.items || data?.payments || [];
  }, [data]);

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Payment History" subtitle="Disbursements & transactions" showBack />

      {isLoading && !data ? (
        <LoadingState message="Loading payment history..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payment transactions"
          description="Completed and pending payout transactions will appear here."
        />
      ) : (
        payments.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={CreditCard}
              title={item.transactionId || item.reference || `Payment #${id}`}
              subtitle={item.method || item.description}
              metaLeft={formatDate(item.paymentDate || item.createdAt)}
              metaRight={formatCurrency(item.amount)}
              status={item.status}
              onPress={() =>
                navigation.navigate(EARNINGS_ROUTES.PAYMENT_DETAILS, { id })
              }
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

export default PaymentsScreen;
