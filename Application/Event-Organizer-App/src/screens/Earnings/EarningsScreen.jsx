import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Award, CheckCircle2, Clock, CreditCard, Wallet } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import StatCard from '../../components/cards/StatCard';
import ListItemCard from '../../components/cards/ListItemCard';
import SectionHeader from '../../components/common/SectionHeader';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { earningsService } from '../../services/earningsService';
import { EARNINGS_ROUTES } from '../../constants/routes';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const EarningsScreen = ({ navigation }) => {
  const { theme } = useTheme();

  const {
    data: summary,
    isLoading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useApiResource((signal) => earningsService.getSummary(signal), []);

  const {
    data: historyData,
    isLoading: historyLoading,
    isRefreshing,
    error: historyError,
    refresh,
    refetch: refetchHistory,
  } = useApiResource((signal) => earningsService.getHistory({}, signal), []);

  const history = useMemo(() => {
    if (Array.isArray(historyData)) {
      return historyData;
    }
    return historyData?.items || historyData?.history || [];
  }, [historyData]);

  const handleRefreshAll = () => {
    refetchSummary();
    refresh();
  };

  if (summaryLoading && historyLoading && !summary && !historyData) {
    return (
      <ScreenWrapper>
        <AppHeader title="Earnings" />
        <LoadingState message="Loading earnings summary..." />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={handleRefreshAll}>
      <AppHeader title="Earnings" subtitle="Financial summary & payouts" />

      {Boolean(summaryError) && (
        <ErrorState compact message={summaryError} onRetry={refetchSummary} />
      )}

      <View style={styles.grid}>
        <StatCard
          label="Total Earnings"
          value={formatCurrency(summary?.totalEarnings)}
          icon={Award}
          accentColor={theme.colors.primary}
        />
        <StatCard
          label="Available Earnings"
          value={formatCurrency(summary?.availableEarnings)}
          icon={Wallet}
          accentColor={theme.colors.success}
        />
        <StatCard
          label="Pending Earnings"
          value={formatCurrency(summary?.pendingEarnings)}
          icon={Clock}
          accentColor={theme.colors.warning}
        />
        <StatCard
          label="Paid Earnings"
          value={formatCurrency(summary?.paidEarnings)}
          icon={CheckCircle2}
          accentColor={theme.colors.info}
        />
      </View>

      {/* Module Shortcuts */}
      <SectionHeader title="Financial Modules" />
      <View style={styles.navRow}>
        <TouchableOpacity
          onPress={() => navigation.navigate(EARNINGS_ROUTES.COMMISSIONS)}
          style={[
            styles.navCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}>
          <Award size={20} color={theme.colors.primary} />
          <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.text, marginTop: 6 }]}>
            Commissions
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate(EARNINGS_ROUTES.SETTLEMENTS)}
          style={[
            styles.navCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}>
          <Wallet size={20} color={theme.colors.success} />
          <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.text, marginTop: 6 }]}>
            Settlements
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate(EARNINGS_ROUTES.PAYMENTS)}
          style={[
            styles.navCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}>
          <CreditCard size={20} color={theme.colors.info} />
          <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.text, marginTop: 6 }]}>
            Payments
          </Text>
        </TouchableOpacity>
      </View>

      <SectionHeader title="Earnings History" />
      {Boolean(historyError) && (
        <ErrorState compact message={historyError} onRetry={refetchHistory} />
      )}

      {history.length === 0 ? (
        <EmptyState
          title="No earnings history"
          description="Your earnings entries will appear here once commissions are recorded."
        />
      ) : (
        history.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              title={item.title || item.description || `Earning #${id}`}
              subtitle={item.reference || item.type}
              metaLeft={formatDate(item.date || item.createdAt)}
              metaRight={formatCurrency(item.amount)}
              status={item.status}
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
  navRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  navCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
});

export default EarningsScreen;
