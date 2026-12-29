import React from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Plus, UserCheck } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ListItemCard from '../../components/cards/ListItemCard';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { FAMILY_ROUTES } from '../../constants/routes';
import { formatCurrency } from '../../utils/formatters';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS } from '../../theme/theme';

const CollectorsListScreen = ({ navigation }) => {
  const { theme } = useTheme();

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => familyService.getCollectors({}, signal),
    [],
  );

  const collectors = Array.isArray(data) ? data : data?.items || data?.collectors || [];

  const handleToggleStatus = (collector) => {
    const isActive = collector.status === 'active';
    const nextStatus = isActive ? 'suspended' : 'active';
    Alert.alert(
      isActive ? 'Suspend Collector?' : 'Activate Collector?',
      `Change ${collector.name || collector.fullName}'s access to ${nextStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await familyService.updateCollectorStatus(collector.id || collector._id, {
                status: nextStatus,
              });
              refetch();
            } catch (err) {
              Alert.alert('Update Failed', extractApiError(err));
            }
          },
        },
      ],
    );
  };

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader
        title="Moi Collectors"
        subtitle="Manage family-side collectors"
        showBack
        rightAction={
          <TouchableOpacity
            onPress={() => navigation.navigate(FAMILY_ROUTES.COLLECTOR_FORM)}
            accessibilityLabel="Add Collector"
            style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}>
            <Plus size={18} color={theme.colors.white} />
          </TouchableOpacity>
        }
      />

      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      {isLoading && collectors.length === 0 ? (
        <LoadingState message="Loading collectors..." />
      ) : collectors.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={UserCheck}
            title="No Moi collectors assigned"
            description="Create or invite collectors to scan Moi QR cards and record collections."
            actionLabel="Add Collector"
            onAction={() => navigation.navigate(FAMILY_ROUTES.COLLECTOR_FORM)}
          />
        </View>
      ) : (
        collectors.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={UserCheck}
              title={item.fullName || item.name || 'Collector'}
              subtitle={`${item.mobileNumber || item.phone || '—'} • ${item.email || ''}`}
              metaLeft={`Collected: ${formatCurrency(item.totalCollected)}`}
              status={item.status || 'active'}
              onPress={() => handleToggleStatus(item)}
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    flex: 1,
  },
});

export default CollectorsListScreen;
