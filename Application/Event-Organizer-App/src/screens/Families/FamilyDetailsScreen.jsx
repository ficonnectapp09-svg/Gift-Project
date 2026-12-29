import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import SectionHeader from '../../components/common/SectionHeader';
import ListItemCard from '../../components/cards/ListItemCard';
import EmptyState from '../../components/common/EmptyState';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const FamilyDetailsScreen = ({ route }) => {
  const { theme } = useTheme();
  const id = route?.params?.id;

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => familyService.getFamilyById(id, signal),
    [id],
  );

  const history = data?.history || [];

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Family Details" showBack />

      {isLoading && !data ? (
        <LoadingState message="Loading family details..." />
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
            <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text, marginBottom: SPACING.sm }]}>
              {data?.familyName || data?.name || `Family #${id}`}
            </Text>
            <DetailRow label="Family Side" value={data?.familyType} />
            <DetailRow
              label="Registration Status"
              rightElement={<StatusBadge status={data?.registrationStatus || data?.status} />}
            />
            <DetailRow
              label="Verification Status"
              rightElement={<StatusBadge status={data?.verificationStatus} />}
            />
            <DetailRow label="Referral Attribution" value={data?.referralAttribution || data?.referralCode} />
            <DetailRow label="City / Region" value={data?.city || data?.location} />
            <DetailRow
              label="Registered On"
              value={formatDateTime(data?.registeredAt || data?.createdAt)}
              isLast
            />
          </View>

          <SectionHeader title="Family History" />
          {history.length === 0 ? (
            <EmptyState
              title="No history entries"
              description="Verification and attribution milestones will appear here."
            />
          ) : (
            history.map((entry, index) => (
              <ListItemCard
                key={String(entry.id || index)}
                title={entry.title || entry.event || 'Update'}
                subtitle={entry.description || entry.remarks}
                metaLeft={formatDateTime(entry.createdAt || entry.timestamp)}
                status={entry.status}
              />
            ))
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
    marginTop: SPACING.md,
  },
});

export default FamilyDetailsScreen;
