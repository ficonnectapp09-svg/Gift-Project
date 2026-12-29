import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSelector } from 'react-redux';
import { Bell, CalendarHeart, QrCode } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import SectionHeader from '../../components/common/SectionHeader';
import CollectionSummaryCard from '../../components/cards/CollectionSummaryCard';
import { TransactionCard } from '../../components/cards/DomainCards';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { collectorService } from '../../services/collectorService';
import { COLLECTOR_ROUTES, COLLECTOR_TAB_ROUTES } from '../../constants/routes';
import { getRoleDisplayLabel } from '../../constants/roles';
import { formatDate } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const CollectorDashboardScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { role } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);

  const { data: dashboard, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => collectorService.getDashboard(signal),
    [],
  );

  if (isLoading && !dashboard) {
    return (
      <ScreenWrapper>
        <LoadingSkeleton cards={3} />
      </ScreenWrapper>
    );
  }

  const wedding = dashboard?.assignedWedding || dashboard?.wedding || {};
  const stats = dashboard?.stats || dashboard || {};
  const recentCollections = dashboard?.recentCollections || [];

  return (
    <ScreenWrapper
      scrollable
      refreshing={isRefreshing}
      onRefresh={refresh}
      contentContainerStyle={styles.scrollPad}>
      {/* Curved Role-Themed Header */}
      <View style={[styles.curvedHeader, { backgroundColor: theme.colors.heroBg }]}>
        <View style={styles.topBar}>
          <View style={styles.titleWrap}>
            <Text style={[TYPOGRAPHY.h2, { color: theme.colors.heroText }]}>
              {getRoleDisplayLabel(role)}
            </Text>
            <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.heroTextMuted }]}>
              Dashboard
            </Text>
          </View>
          <View style={styles.topActions}>
            <ThemeToggleButton compact />
            <TouchableOpacity
              onPress={() => navigation.navigate(COLLECTOR_ROUTES.NOTIFICATIONS)}
              activeOpacity={0.8}
              accessibilityLabel="Notifications"
              style={[styles.bellBtn, { backgroundColor: theme.colors.heroSurface }]}>
              <Bell size={19} color={theme.colors.white} />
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

        <View style={styles.weddingPill}>
          <CalendarHeart size={14} color={theme.colors.secondary} />
          <Text numberOfLines={1} style={[TYPOGRAPHY.caption, styles.weddingText, { color: theme.colors.heroTextMuted }]}>
            {wedding.title || `${wedding.brideName || 'Bride'} & ${wedding.groomName || 'Groom'}`} •{' '}
            {formatDate(wedding.weddingDate)}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

        {/* Overlapping Today's Collection Card */}
        <View style={styles.overlapWrap}>
          <CollectionSummaryCard
            title="Today's Collection"
            amount={stats.todayCollection}
            transactionsCount={stats.successfulTransactions}
            cashAmount={stats.cashCollection}
            digitalAmount={stats.digitalCollection}
          />
        </View>

        {/* Prominent Royal Scan Moi Card CTA */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => navigation.navigate(COLLECTOR_TAB_ROUTES.SCAN_TAB)}
          style={[
            styles.scanBanner,
            { backgroundColor: theme.colors.heroBg, borderColor: theme.colors.goldBorder },
            theme.shadows.lg,
          ]}>
          <View style={[styles.scanInnerBorder, { borderColor: theme.colors.goldBorder }]}>
            <View style={[styles.scanQrBox, { backgroundColor: theme.colors.heroSurface }]}>
              <QrCode size={42} color={theme.colors.white} />
            </View>
            <Text style={[TYPOGRAPHY.h2, styles.scanTitle, { color: theme.colors.white }]}>
              Scan Moi Card
            </Text>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.heroTextMuted }]}>
              (Guest Collection)
            </Text>
          </View>
        </TouchableOpacity>

        <SectionHeader
          title="Recent Collections"
          actionLabel="View All"
          onAction={() => navigation.navigate(COLLECTOR_TAB_ROUTES.HISTORY_TAB)}
        />
        {recentCollections.length === 0 ? (
          <EmptyState
            icon={QrCode}
            title="No collections recorded yet"
            description="Tap Scan Moi Card above to verify a guest card and record Moi."
          />
        ) : (
          recentCollections.slice(0, 5).map((item) => {
            const id = item.id || item._id;
            return (
              <TransactionCard
                key={String(id)}
                transaction={item}
                onPress={() =>
                  navigation.navigate(COLLECTOR_TAB_ROUTES.HISTORY_TAB, {
                    screen: COLLECTOR_ROUTES.COLLECTION_DETAILS,
                    params: { transaction: item },
                  })
                }
              />
            );
          })
        )}
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  scrollPad: {
    padding: 0,
    paddingBottom: SPACING.xxxl,
  },
  curvedHeader: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 46,
    borderBottomLeftRadius: RADIUS.xxl,
    borderBottomRightRadius: RADIUS.xxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWrap: {
    flex: 1,
    marginRight: SPACING.sm,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCount: {
    position: 'absolute',
    top: -3,
    right: -3,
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
  weddingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  weddingText: {
    marginLeft: 6,
    flex: 1,
  },
  body: {
    paddingHorizontal: SPACING.lg,
  },
  overlapWrap: {
    marginTop: -28,
  },
  scanBanner: {
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    padding: 6,
    marginBottom: SPACING.md,
  },
  scanInnerBorder: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingVertical: SPACING.xl,
    alignItems: 'center',
  },
  scanQrBox: {
    width: 72,
    height: 72,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  scanTitle: {
    marginTop: 2,
  },
});

export default CollectorDashboardScreen;
