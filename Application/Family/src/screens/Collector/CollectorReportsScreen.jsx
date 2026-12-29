import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CheckCircle2, Clock, CreditCard, Users, Wallet } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import SectionHeader from '../../components/common/SectionHeader';
import StatCard from '../../components/cards/StatCard';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { collectorService } from '../../services/collectorService';
import { formatCurrency, formatNumber } from '../../utils/formatters';

const CollectorReportsScreen = () => {
  const { theme } = useTheme();
  const { data: report, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => collectorService.getDailyReport({}, signal),
    [],
  );

  if (isLoading && !report) {
    return (
      <ScreenWrapper>
        <AppHeader title="Daily Reports" />
        <LoadingState message="Loading daily report..." />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Daily Collection Report" subtitle="Own collector summary" />
      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      <SectionHeader title="Today's Totals" />
      <View style={styles.grid}>
        <StatCard
          label="Total Collected"
          value={formatCurrency(report?.totalAmount)}
          icon={Wallet}
          accentColor={theme.colors.primary}
        />
        <StatCard
          label="Cash Total"
          value={formatCurrency(report?.cashTotal)}
          icon={Wallet}
          accentColor={theme.colors.success}
        />
        <StatCard
          label="Digital Total"
          value={formatCurrency(report?.digitalTotal)}
          icon={CreditCard}
          accentColor={theme.colors.info}
        />
        <StatCard
          label="Transactions"
          value={formatNumber(report?.transactionCount)}
          icon={CheckCircle2}
          accentColor={theme.colors.secondary}
        />
        <StatCard
          label="Guests Served"
          value={formatNumber(report?.guestsServed)}
          icon={Users}
          accentColor={theme.colors.primary}
        />
        <StatCard
          label="Pending"
          value={formatNumber(report?.pendingCount)}
          icon={Clock}
          accentColor={theme.colors.warning}
        />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

export default CollectorReportsScreen;
