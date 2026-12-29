import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import StatCard from '../../components/cards/StatCard';
import ListItemCard from '../../components/cards/ListItemCard';
import SectionHeader from '../../components/common/SectionHeader';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { settlementService } from '../../services/settlementService';
import { EARNINGS_ROUTES } from '../../constants/routes';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { SPACING, TYPOGRAPHY } from '../../styles/theme';

const SettlementsScreen = ({ navigation }) => {
  const { theme } = useTheme();

  const {
    data: summary,
    isLoading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useApiResource((signal) => settlementService.getSummary(signal), []);

  const {
    data: listData,
    isLoading: listLoading,
    isRefreshing,
    error: listError,
    refresh,
    refetch: refetchList,
  } = useApiResource((signal) => settlementService.getSettlements({}, signal), []);

  const settlements = useMemo(() => {
    if (Array.isArray(listData)) {
      return listData;
    }
    return listData?.items || listData?.settlements || [];
  }, [listData]);

  const availableAmount = Number(summary?.availableSettlementAmount ?? 0);
  const canRequest =
    summary?.canRequestSettlement !== false && availableAmount > 0;

  const handleRefreshAll = () => {
    refetchSummary();
    refresh();
  };

  if (summaryLoading && listLoading && !summary && !listData) {
    return (
      <ScreenWrapper>
        <AppHeader title="Settlements" showBack />
        <LoadingState message="Loading settlements..." />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={handleRefreshAll}>
      <AppHeader title="Settlements" subtitle="Request & track payouts" showBack />

      {Boolean(summaryError) && (
        <ErrorState compact message={summaryError} onRetry={refetchSummary} />
      )}

      <View style={styles.summaryWrap}>
        <StatCard
          label="Available Settlement Amount"
          value={formatCurrency(summary?.availableSettlementAmount)}
          subtitle={summary?.ineligibilityReason || undefined}
          icon={Wallet}
          accentColor={theme.colors.success}
        />
      </View>

      <PrimaryButton
        title="Request Settlement"
        disabled={!canRequest}
        onPress={() =>
          navigation.navigate(EARNINGS_ROUTES.REQUEST_SETTLEMENT, {
            availableAmount: summary?.availableSettlementAmount,
          })
        }
        style={styles.requestBtn}
      />

      {!canRequest && Boolean(summary?.ineligibilityReason) && (
        <Text
          style={[
            TYPOGRAPHY.caption,
            { color: theme.colors.textSecondary, marginTop: SPACING.xs, textAlign: 'center' },
          ]}>
          {summary.ineligibilityReason}
        </Text>
      )}

      <SectionHeader title="Settlement History" />
      {Boolean(listError) && <ErrorState compact message={listError} onRetry={refetchList} />}

      {settlements.length === 0 ? (
        <EmptyState
          title="No settlement requests"
          description="Your submitted settlement requests will appear here."
        />
      ) : (
        settlements.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={Wallet}
              title={item.reference || item.settlementCode || `Settlement #${id}`}
              subtitle={item.paymentReference ? `Ref: ${item.paymentReference}` : item.notes}
              metaLeft={formatDate(item.requestedAt || item.createdAt)}
              metaRight={formatCurrency(item.amount)}
              status={item.status}
              onPress={() =>
                navigation.navigate(EARNINGS_ROUTES.SETTLEMENT_DETAILS, { id })
              }
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  summaryWrap: {
    marginTop: SPACING.md,
  },
  requestBtn: {
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
});

export default SettlementsScreen;
