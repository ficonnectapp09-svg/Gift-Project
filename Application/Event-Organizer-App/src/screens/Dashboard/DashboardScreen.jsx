import React, { useCallback, useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowUpRight,
  Award,
  Bell,
  CalendarHeart,
  CheckCircle2,
  Clock,
  CreditCard,
  HelpCircle,
  Share2,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import SectionHeader from '../../components/common/SectionHeader';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import StatCard from '../../components/cards/StatCard';
import ListItemCard from '../../components/cards/ListItemCard';
import BarChartCard from '../../components/charts/BarChartCard';
import { useTheme } from '../../context/ThemeContext';
import { fetchDashboardOverview } from '../../redux/slices/dashboardSlice';
import { fetchNotifications } from '../../redux/slices/notificationsSlice';
import {
  DASHBOARD_ROUTES,
  EARNINGS_ROUTES,
  REFERRAL_ROUTES,
  TAB_ROUTES,
  WEDDING_ROUTES,
} from '../../constants/routes';
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const getInitials = (name) => {
  if (!name) {
    return 'EO';
  }
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const DashboardScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const dispatch = useDispatch();
  const { organizer } = useSelector((state) => state.auth);
  const { overview, isLoading, error } = useSelector((state) => state.dashboard);
  const { unreadCount } = useSelector((state) => state.notifications);

  const loadData = useCallback(() => {
    dispatch(fetchDashboardOverview());
    dispatch(fetchNotifications({ limit: 5 }));
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const organizerName = organizer?.fullName || organizer?.name || 'Event Organizer';
  const stats = overview?.stats || overview || {};
  const recentReferrals = overview?.recentReferrals || [];
  const recentWeddings = overview?.recentWeddings || [];
  const recentTransactions = overview?.recentTransactions || [];
  const recentNotifications = overview?.recentNotifications || [];
  const earningsSeries = overview?.earningsOverview || overview?.earningsChart || [];

  const quickActions = [
    {
      label: 'Referrals',
      icon: Share2,
      color: theme.colors.primary,
      onPress: () => navigation.navigate(TAB_ROUTES.REFERRALS_TAB),
    },
    {
      label: 'Families',
      icon: Users,
      color: theme.colors.secondary,
      onPress: () => navigation.navigate(DASHBOARD_ROUTES.FAMILIES_LIST),
    },
    {
      label: 'Settlements',
      icon: Wallet,
      color: theme.colors.success,
      onPress: () =>
        navigation.navigate(TAB_ROUTES.EARNINGS_TAB, {
          screen: EARNINGS_ROUTES.SETTLEMENTS,
        }),
    },
    {
      label: 'Support',
      icon: HelpCircle,
      color: theme.colors.accent,
      onPress: () => navigation.navigate(DASHBOARD_ROUTES.SUPPORT_LIST),
    },
  ];

  if (isLoading && !overview) {
    return (
      <ScreenWrapper>
        <LoadingState message="Loading organizer dashboard..." />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper
      scrollable
      refreshing={isLoading}
      onRefresh={loadData}>
      {/* Top Greeting, Theme Switch & Notification Bell */}
      <View style={styles.topBar}>
        <View style={styles.profileRow}>
          <View style={[styles.avatarBadge, { backgroundColor: theme.colors.primarySoft }]}>
            <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.primary }]}>
              {getInitials(organizerName)}
            </Text>
          </View>
          <View style={styles.greetingWrap}>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
              Welcome back,
            </Text>
            <Text numberOfLines={1} style={[TYPOGRAPHY.h2, { color: theme.colors.text }]}>
              {organizerName}
            </Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <ThemeToggleButton compact />
          <TouchableOpacity
            onPress={() => navigation.navigate(DASHBOARD_ROUTES.NOTIFICATIONS)}
            activeOpacity={0.8}
            accessibilityLabel="Notifications"
            style={[
              styles.bellBtn,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
              theme.shadows.sm,
            ]}>
            <Bell size={19} color={theme.colors.text} />
            {unreadCount > 0 && (
              <View style={[styles.badgeCount, { backgroundColor: theme.colors.danger }]}>
                <Text style={[styles.badgeText, { color: theme.colors.white }]}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {Boolean(error) && <ErrorState compact message={error} onRetry={loadData} />}

      {/* Executive Earnings Hero Card */}
      <View style={[styles.heroCard, { backgroundColor: theme.colors.heroBg }, theme.shadows.lg]}>
        <View style={styles.heroHeader}>
          <View>
            <Text style={[TYPOGRAPHY.overline, { color: theme.colors.heroTextMuted }]}>
              TOTAL COMMISSION EARNED
            </Text>
            <Text style={[TYPOGRAPHY.h1, styles.heroAmount, { color: theme.colors.heroText }]}>
              {formatCurrency(stats.totalCommissionEarned)}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate(TAB_ROUTES.EARNINGS_TAB)}
            activeOpacity={0.85}
            style={[styles.heroCta, { backgroundColor: theme.colors.heroSurface }]}>
            <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.heroText }]}>
              Earnings
            </Text>
            <ArrowUpRight size={14} color={theme.colors.heroText} style={styles.heroCtaIcon} />
          </TouchableOpacity>
        </View>

        <View style={[styles.heroMetricsRow, { backgroundColor: theme.colors.heroSurface }]}>
          <View style={styles.heroMetricItem}>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.heroTextMuted }]}>
              Paid Out
            </Text>
            <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.heroText }]}>
              {formatCurrency(stats.paidCommission)}
            </Text>
          </View>
          <View style={[styles.heroDivider, { backgroundColor: theme.colors.heroTextMuted }]} />
          <View style={styles.heroMetricItem}>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.heroTextMuted }]}>
              Pending Payout
            </Text>
            <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.heroText }]}>
              {formatCurrency(stats.pendingSettlements)}
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActionsRow}>
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <TouchableOpacity
              key={action.label}
              onPress={action.onPress}
              activeOpacity={0.8}
              style={[
                styles.quickActionCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
                theme.shadows.sm,
              ]}>
              <View style={[styles.quickIcon, { backgroundColor: `${action.color}18` }]}>
                <Icon size={18} color={action.color} />
              </View>
              <Text
                numberOfLines={1}
                style={[TYPOGRAPHY.captionMedium, styles.quickLabel, { color: theme.colors.text }]}>
                {action.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Referral & Wedding Statistics */}
      <SectionHeader title="Referral & Wedding Overview" />
      <View style={styles.grid}>
        <StatCard
          label="Total Referrals"
          value={formatNumber(stats.totalReferrals)}
          icon={Share2}
          accentColor={theme.colors.primary}
          onPress={() => navigation.navigate(TAB_ROUTES.REFERRALS_TAB)}
        />
        <StatCard
          label="Approved Referrals"
          value={formatNumber(stats.approvedReferrals)}
          icon={CheckCircle2}
          accentColor={theme.colors.success}
        />
        <StatCard
          label="Pending Referrals"
          value={formatNumber(stats.pendingReferrals)}
          icon={Clock}
          accentColor={theme.colors.warning}
        />
        <StatCard
          label="Rejected Referrals"
          value={formatNumber(stats.rejectedReferrals)}
          icon={XCircle}
          accentColor={theme.colors.danger}
        />
        <StatCard
          label="Families Referred"
          value={formatNumber(stats.totalFamiliesReferred ?? stats.totalFamilies)}
          icon={Users}
          accentColor={theme.colors.secondary}
          onPress={() => navigation.navigate(DASHBOARD_ROUTES.FAMILIES_LIST)}
        />
        <StatCard
          label="Total Weddings"
          value={formatNumber(stats.totalWeddings)}
          icon={CalendarHeart}
          accentColor={theme.colors.accent}
          onPress={() => navigation.navigate(TAB_ROUTES.WEDDINGS_TAB)}
        />
      </View>

      {/* Commission & Settlement Statistics */}
      <SectionHeader title="Commission Breakdown" />
      <View style={styles.grid}>
        <StatCard
          label="Pending Commission"
          value={formatCurrency(stats.pendingCommission)}
          icon={Clock}
          accentColor={theme.colors.warning}
        />
        <StatCard
          label="Approved Commission"
          value={formatCurrency(stats.approvedCommission)}
          icon={Award}
          accentColor={theme.colors.info}
        />
        <StatCard
          label="Paid Commission"
          value={formatCurrency(stats.paidCommission)}
          icon={CreditCard}
          accentColor={theme.colors.success}
        />
        <StatCard
          label="Pending Settlements"
          value={formatCurrency(stats.pendingSettlements)}
          icon={Wallet}
          accentColor={theme.colors.accent}
          onPress={() =>
            navigation.navigate(TAB_ROUTES.EARNINGS_TAB, {
              screen: EARNINGS_ROUTES.SETTLEMENTS,
            })
          }
        />
      </View>

      {/* Earnings Overview Chart */}
      <SectionHeader
        title="Earnings Overview"
        actionLabel="View Earnings"
        onAction={() => navigation.navigate(TAB_ROUTES.EARNINGS_TAB)}
      />
      <BarChartCard
        title="Earnings Trend"
        subtitle="Commission & payout performance from backend records"
        data={earningsSeries}
      />

      {/* Recent Referrals */}
      <SectionHeader
        title="Recent Referrals"
        actionLabel="See All"
        onAction={() => navigation.navigate(TAB_ROUTES.REFERRALS_TAB)}
      />
      {recentReferrals.length === 0 ? (
        <EmptyState
          title="No recent referrals"
          description="Referrals attributed to your organizer code will appear here."
        />
      ) : (
        recentReferrals.slice(0, 3).map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              title={item.familyName || item.referredName || `Referral #${id}`}
              subtitle={item.familyType || item.notes}
              metaLeft={formatDate(item.createdAt || item.referralDate)}
              status={item.status}
              onPress={() =>
                navigation.navigate(TAB_ROUTES.REFERRALS_TAB, {
                  screen: REFERRAL_ROUTES.REFERRAL_DETAILS,
                  params: { id },
                })
              }
            />
          );
        })
      )}

      {/* Recent Weddings */}
      <SectionHeader
        title="Recent Weddings"
        actionLabel="See All"
        onAction={() => navigation.navigate(TAB_ROUTES.WEDDINGS_TAB)}
      />
      {recentWeddings.length === 0 ? (
        <EmptyState
          title="No recent weddings"
          description="Weddings linked to your referrals will appear here."
        />
      ) : (
        recentWeddings.slice(0, 3).map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              title={item.title || item.weddingCode || `Wedding #${id}`}
              subtitle={`${item.brideFamilyName || 'Bride Family'} & ${item.groomFamilyName || 'Groom Family'}`}
              metaLeft={formatDate(item.weddingDate)}
              status={item.status}
              onPress={() =>
                navigation.navigate(TAB_ROUTES.WEDDINGS_TAB, {
                  screen: WEDDING_ROUTES.WEDDING_DETAILS,
                  params: { id },
                })
              }
            />
          );
        })
      )}

      {/* Recent Transactions */}
      <SectionHeader
        title="Recent Transactions"
        actionLabel="Payment History"
        onAction={() =>
          navigation.navigate(TAB_ROUTES.EARNINGS_TAB, {
            screen: EARNINGS_ROUTES.PAYMENTS,
          })
        }
      />
      {recentTransactions.length === 0 ? (
        <EmptyState
          title="No recent transactions"
          description="Your commission and payout transactions will appear here."
        />
      ) : (
        recentTransactions.slice(0, 3).map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              title={item.reference || item.transactionId || `Transaction #${id}`}
              subtitle={item.description || item.type}
              metaLeft={formatDate(item.paymentDate || item.createdAt)}
              metaRight={formatCurrency(item.amount)}
              status={item.status}
            />
          );
        })
      )}

      {/* Recent Notifications */}
      <SectionHeader
        title="Recent Notifications"
        actionLabel="All Notifications"
        onAction={() => navigation.navigate(DASHBOARD_ROUTES.NOTIFICATIONS)}
      />
      {recentNotifications.length === 0 ? (
        <EmptyState
          title="No recent notifications"
          description="Updates on referrals, weddings, and payouts will appear here."
        />
      ) : (
        recentNotifications.slice(0, 3).map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              title={item.title || 'Notification'}
              subtitle={item.message || item.body}
              metaLeft={formatDate(item.createdAt)}
              status={item.isRead ? 'read' : 'unread'}
              onPress={() => navigation.navigate(DASHBOARD_ROUTES.NOTIFICATIONS)}
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.sm,
  },
  avatarBadge: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  greetingWrap: {
    flex: 1,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCount: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroAmount: {
    marginTop: SPACING.xs,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
  },
  heroCtaIcon: {
    marginLeft: 4,
  },
  heroMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.lg,
  },
  heroMetricItem: {
    flex: 1,
  },
  heroDivider: {
    width: 1,
    height: 28,
    opacity: 0.35,
    marginHorizontal: SPACING.md,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  quickActionCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xs,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    marginTop: 6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
});

export default DashboardScreen;
