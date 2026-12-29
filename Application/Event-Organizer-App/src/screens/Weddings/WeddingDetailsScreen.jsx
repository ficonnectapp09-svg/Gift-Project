import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import SectionHeader from '../../components/common/SectionHeader';
import EmptyState from '../../components/common/EmptyState';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { weddingService } from '../../services/weddingService';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const WeddingDetailsScreen = ({ route }) => {
  const { theme } = useTheme();
  const id = route?.params?.id;

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => weddingService.getWeddingById(id, signal),
    [id],
  );

  const timeline = data?.timeline || data?.milestones || [];
  const progress = typeof data?.progressPercent === 'number' ? data.progressPercent : null;

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Wedding Details" showBack />

      {isLoading && !data ? (
        <LoadingState message="Loading wedding details..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : (
        <>
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}>
            <DetailRow label="Wedding ID" value={data?.weddingCode || data?.id || id} />
            <DetailRow label="Wedding Date" value={formatDate(data?.weddingDate)} />
            <DetailRow
              label="Wedding Status"
              rightElement={<StatusBadge status={data?.status} />}
            />
            <DetailRow
              label="Referral Attribution"
              value={data?.referralAttribution || data?.referralCode}
            />
            {progress !== null && (
              <View style={styles.progressWrap}>
                <View style={styles.progressLabelRow}>
                  <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
                    Wedding Progress
                  </Text>
                  <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.primary }]}>
                    {progress}%
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceAlt }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: theme.colors.primary,
                        width: `${Math.min(100, Math.max(0, progress))}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            )}
          </View>

          <SectionHeader title="Family Information" />
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}>
            <DetailRow
              label="Bride Family"
              value={data?.brideFamily?.name || data?.brideFamilyName}
            />
            <DetailRow
              label="Bride Family Status"
              rightElement={
                data?.brideFamily?.status ? (
                  <StatusBadge status={data.brideFamily.status} />
                ) : undefined
              }
              value={!data?.brideFamily?.status ? '—' : undefined}
            />
            <DetailRow
              label="Groom Family"
              value={data?.groomFamily?.name || data?.groomFamilyName}
            />
            <DetailRow
              label="Groom Family Status"
              rightElement={
                data?.groomFamily?.status ? (
                  <StatusBadge status={data.groomFamily.status} />
                ) : undefined
              }
              value={!data?.groomFamily?.status ? '—' : undefined}
              isLast
            />
          </View>

          <SectionHeader title="Wedding Timeline" />
          {timeline.length === 0 ? (
            <EmptyState
              title="No timeline events"
              description="Wedding progress milestones will appear here as they are updated."
            />
          ) : (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}>
              {timeline.map((step, index) => {
                const isLast = index === timeline.length - 1;
                return (
                  <View key={String(step.id || index)} style={styles.timelineItem}>
                    <View style={styles.timelineRail}>
                      <View
                        style={[
                          styles.dot,
                          {
                            backgroundColor: step.completed
                              ? theme.colors.success
                              : theme.colors.primary,
                          },
                        ]}
                      />
                      {!isLast && (
                        <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
                      )}
                    </View>
                    <View style={[styles.timelineBody, !isLast && { paddingBottom: SPACING.md }]}>
                      <View style={styles.timelineHeader}>
                        <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>
                          {step.title || step.stage}
                        </Text>
                        {Boolean(step.status) && <StatusBadge status={step.status} />}
                      </View>
                      {Boolean(step.description) && (
                        <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
                          {step.description}
                        </Text>
                      )}
                      {Boolean(step.date || step.createdAt) && (
                        <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textMuted, marginTop: 4 }]}>
                          {formatDateTime(step.date || step.createdAt)}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  progressWrap: {
    marginTop: SPACING.md,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  progressTrack: {
    height: 8,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  timelineItem: {
    flexDirection: 'row',
  },
  timelineRail: {
    alignItems: 'center',
    width: 20,
    marginRight: SPACING.md,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  timelineBody: {
    flex: 1,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
});

export default WeddingDetailsScreen;
