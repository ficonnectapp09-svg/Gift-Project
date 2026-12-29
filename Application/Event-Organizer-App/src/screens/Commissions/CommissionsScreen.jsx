import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Award, CheckCircle2, Clock, CreditCard, ShieldCheck } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import StatCard from '../../components/cards/StatCard';
import FilterChips from '../../components/common/FilterChips';
import ListItemCard from '../../components/cards/ListItemCard';
import SectionHeader from '../../components/common/SectionHeader';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { commissionService } from '../../services/commissionService';
import { EARNINGS_ROUTES } from '../../constants/routes';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { SPACING } from '../../styles/theme';

const COMMISSION_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Eligible', value: 'eligible' },
  { label: 'Approved', value: 'approved' },
  { label: 'Paid', value: 'paid' },
];

const CommissionsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [statusFilter, setStatusFilter] = useState('all');

  const {
    data: summary,
    isLoading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useApiResource((signal) => commissionService.getSummary(signal), []);

  const {
    data: listData,
    isLoading: listLoading,
    isRefreshing,
    error: listError,
    refresh,
    refetch: refetchList,
  } = useApiResource(
    (signal) =>
      commissionService.getCommissions(
        statusFilter === 'all' ? {} : { status: statusFilter },
        signal,
      ),
    [statusFilter],
  );

  const commissions = useMemo(() => {
    if (Array.isArray(listData)) {
      return listData;
    }
    return listData?.items || listData?.commissions || [];
  }, [listData]);

  const handleRefreshAll = () => {
    refetchSummary();
    refresh();
  };

  if (summaryLoading && listLoading && !summary && !listData) {
    return (
      <ScreenWrapper>
        <AppHeader title="Commissions" showBack />
        <LoadingState message="Loading commission records..." />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={handleRefreshAll}>
      <AppHeader title="Commissions" subtitle="Authorized backend commission ledger" showBack />

      {Boolean(summaryError) && (
        <ErrorState compact message={summaryError} onRetry={refetchSummary} />
      )}

      <View style={styles.grid}>
        <StatCard
          label="Total Commission"
          value={formatCurrency(summary?.totalCommission)}
          icon={Award}
          accentColor={theme.colors.primary}
        />
        <StatCard
          label="Pending Commission"
          value={formatCurrency(summary?.pendingCommission)}
          icon={Clock}
          accentColor={theme.colors.warning}
        />
        <StatCard
          label="Eligible Commission"
          value={formatCurrency(summary?.eligibleCommission)}
          icon={ShieldCheck}
          accentColor={theme.colors.info}
        />
        <StatCard
          label="Approved Commission"
          value={formatCurrency(summary?.approvedCommission)}
          icon={CheckCircle2}
          accentColor={theme.colors.secondary}
        />
        <StatCard
          label="Paid Commission"
          value={formatCurrency(summary?.paidCommission)}
          icon={CreditCard}
          accentColor={theme.colors.success}
        />
      </View>

      <SectionHeader title="Commission History" />
      <FilterChips
        options={COMMISSION_FILTERS}
        selected={statusFilter}
        onSelect={setStatusFilter}
      />

      {Boolean(listError) && <ErrorState compact message={listError} onRetry={refetchList} />}

      {commissions.length === 0 ? (
        <EmptyState
          title="No commission records"
          description="No commission transactions match the selected status."
        />
      ) : (
        commissions.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={Award}
              title={item.weddingTitle || item.reference || `Commission #${id}`}
              subtitle={item.description || item.familyName}
              metaLeft={formatDate(item.createdAt || item.commissionDate)}
              metaRight={formatCurrency(item.amount)}
              status={item.status}
              onPress={() =>
                navigation.navigate(EARNINGS_ROUTES.COMMISSION_DETAILS, { id })
              }
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
});

export default CommissionsScreen;
