import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CalendarHeart, CheckCircle2, Clock, LayoutGrid, List, Sparkles } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import SearchBar from '../../components/common/SearchBar';
import FilterChips from '../../components/common/FilterChips';
import StatusBadge from '../../components/common/StatusBadge';
import StatCard from '../../components/cards/StatCard';
import ListItemCard from '../../components/cards/ListItemCard';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { weddingService } from '../../services/weddingService';
import { WEDDING_ROUTES } from '../../constants/routes';
import { formatDate, formatNumber } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const WEDDING_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
  { label: 'Pending', value: 'pending' },
];

const WeddingsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) =>
      weddingService.getWeddings(
        {
          ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
        signal,
      ),
    [statusFilter, search],
  );

  const weddings = useMemo(() => {
    if (Array.isArray(data)) {
      return data;
    }
    return data?.items || data?.weddings || [];
  }, [data]);

  const counts = useMemo(() => {
    const activeCount = weddings.filter((w) => ['active', 'in_progress', 'ongoing', 'upcoming'].includes(w.status)).length;
    const completedCount = weddings.filter((w) => w.status === 'completed').length;
    const pendingCount = weddings.filter((w) => ['pending', 'pending_approval'].includes(w.status)).length;
    return {
      total: weddings.length,
      active: activeCount,
      completed: completedCount,
      pending: pendingCount,
    };
  }, [weddings]);

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader
        title="Weddings"
        subtitle="Track attributed weddings & progress"
        rightAction={
          <TouchableOpacity
            onPress={() => setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))}
            activeOpacity={0.8}
            accessibilityLabel={viewMode === 'grid' ? 'Switch to list view' : 'Switch to grid view'}
            style={[
              styles.modeBtn,
              {
                backgroundColor: theme.colors.surfaceAlt,
                borderColor: theme.colors.border,
              },
            ]}>
            {viewMode === 'grid' ? (
              <List size={18} color={theme.colors.primary} />
            ) : (
              <LayoutGrid size={18} color={theme.colors.primary} />
            )}
          </TouchableOpacity>
        }
      />

      {/* Quick Summary Grid */}
      <View style={styles.summaryGrid}>
        <StatCard
          label="Total Weddings"
          value={formatNumber(counts.total)}
          icon={CalendarHeart}
          accentColor={theme.colors.primary}
        />
        <StatCard
          label="Active / Ongoing"
          value={formatNumber(counts.active)}
          icon={Sparkles}
          accentColor={theme.colors.info}
        />
        <StatCard
          label="Completed"
          value={formatNumber(counts.completed)}
          icon={CheckCircle2}
          accentColor={theme.colors.success}
        />
        <StatCard
          label="Pending"
          value={formatNumber(counts.pending)}
          icon={Clock}
          accentColor={theme.colors.warning}
        />
      </View>

      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Search by wedding ID or family..."
      />

      <FilterChips
        options={WEDDING_FILTERS}
        selected={statusFilter}
        onSelect={setStatusFilter}
      />

      {isLoading && !data ? (
        <LoadingState message="Loading weddings..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : weddings.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            theme.shadows.sm,
          ]}>
          <EmptyState
            icon={CalendarHeart}
            title="No weddings found"
            description="Weddings attributed to your referrals will appear here in grid cards."
          />
        </View>
      ) : viewMode === 'grid' ? (
        <View style={styles.cardsGrid}>
          {weddings.map((item) => {
            const id = item.id || item._id;
            const progress =
              typeof item.progressPercent === 'number'
                ? Math.min(100, Math.max(0, item.progressPercent))
                : null;
            return (
              <TouchableOpacity
                key={String(id)}
                activeOpacity={0.82}
                onPress={() => navigation.navigate(WEDDING_ROUTES.WEDDING_DETAILS, { id })}
                style={[
                  styles.gridCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                  theme.shadows.sm,
                ]}>
                <View style={styles.gridTop}>
                  <View style={[styles.gridIcon, { backgroundColor: theme.colors.primarySoft }]}>
                    <CalendarHeart size={18} color={theme.colors.primary} />
                  </View>
                  <StatusBadge status={item.status} />
                </View>

                <Text numberOfLines={1} style={[TYPOGRAPHY.subtitle, styles.gridTitle, { color: theme.colors.text }]}>
                  {item.title || item.weddingCode || `Wedding #${id}`}
                </Text>

                <Text numberOfLines={2} style={[TYPOGRAPHY.caption, styles.gridSub, { color: theme.colors.textSecondary }]}>
                  {item.brideFamilyName || item.brideName || 'Bride'} &{' '}
                  {item.groomFamilyName || item.groomName || 'Groom'}
                </Text>

                <View style={styles.gridFooter}>
                  <Text numberOfLines={1} style={[TYPOGRAPHY.caption, { color: theme.colors.textMuted }]}>
                    {formatDate(item.weddingDate)}
                  </Text>
                  {progress !== null && (
                    <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceAlt }]}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${progress}%`, backgroundColor: theme.colors.primary },
                        ]}
                      />
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        weddings.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={CalendarHeart}
              title={item.title || item.weddingCode || `Wedding #${id}`}
              subtitle={`${item.brideFamilyName || 'Bride Family'} & ${item.groomFamilyName || 'Groom Family'}`}
              metaLeft={`Date: ${formatDate(item.weddingDate)}`}
              metaRight={item.progressPercent !== undefined ? `${item.progressPercent}%` : undefined}
              status={item.status}
              onPress={() => navigation.navigate(WEDDING_ROUTES.WEDDING_DETAILS, { id })}
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  modeBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  emptyCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    marginTop: SPACING.xs,
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  gridCard: {
    width: '48.5%',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
  },
  gridTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  gridIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: {
    marginBottom: 2,
  },
  gridSub: {
    minHeight: 32,
  },
  gridFooter: {
    marginTop: SPACING.sm,
    gap: 6,
  },
  progressTrack: {
    height: 5,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
});

export default WeddingsScreen;
