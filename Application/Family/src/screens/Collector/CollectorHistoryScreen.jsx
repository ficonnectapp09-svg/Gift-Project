import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import SearchBar from '../../components/common/SearchBar';
import FilterChips from '../../components/common/FilterChips';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ListItemCard from '../../components/cards/ListItemCard';
import { useApiResource } from '../../hooks/useApiResource';
import { collectorService } from '../../services/collectorService';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Cash', value: 'cash' },
  { label: 'UPI / Digital', value: 'upi' },
];

const CollectorHistoryScreen = () => {
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('all');

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) =>
      collectorService.getCollections(method === 'all' ? {} : { paymentMethod: method }, signal),
    [method],
  );

  const items = useMemo(() => {
    const raw = Array.isArray(data) ? data : data?.items || data?.collections || [];
    if (!search.trim()) {
      return raw;
    }
    const q = search.trim().toLowerCase();
    return raw.filter(
      (t) =>
        String(t.guestName || '').toLowerCase().includes(q) ||
        String(t.transactionId || t.cardCode || '').toLowerCase().includes(q),
    );
  }, [data, search]);

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Collection History" subtitle="Your recorded Moi entries" />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Search guest or card..." />
      <FilterChips options={FILTERS} selected={method} onSelect={setMethod} />
      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      {isLoading && items.length === 0 ? (
        <LoadingState message="Loading collection history..." />
      ) : items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={Wallet}
            title="No collection history"
            description="Your submitted cash and digital Moi collections will appear here."
          />
        </View>
      ) : (
        items.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={Wallet}
              title={item.guestName || `Collection #${id}`}
              subtitle={`${item.paymentMethod || 'Cash'} • Ref: ${item.transactionReference || item.transactionId || '—'}`}
              metaLeft={formatDateTime(item.createdAt || item.collectionDate)}
              metaRight={formatCurrency(item.amount)}
              status={item.status || 'successful'}
              showChevron={false}
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  emptyWrap: {
    flex: 1,
  },
});

export default CollectorHistoryScreen;
