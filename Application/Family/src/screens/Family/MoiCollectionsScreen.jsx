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
import { familyService } from '../../services/familyService';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

const METHOD_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Cash', value: 'cash' },
  { label: 'UPI / Digital', value: 'upi' },
  { label: 'QR Card', value: 'qr_card' },
];

const MoiCollectionsScreen = () => {
  const [search, setSearch] = useState('');
  const [method, setMethod] = useState('all');

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) =>
      familyService.getCollections(method === 'all' ? {} : { paymentMethod: method }, signal),
    [method],
  );

  const transactions = useMemo(() => {
    const raw = Array.isArray(data) ? data : data?.items || data?.transactions || [];
    if (!search.trim()) {
      return raw;
    }
    const q = search.trim().toLowerCase();
    return raw.filter(
      (t) =>
        String(t.guestName || '').toLowerCase().includes(q) ||
        String(t.collectorName || '').toLowerCase().includes(q) ||
        String(t.transactionId || t.reference || '').toLowerCase().includes(q),
    );
  }, [data, search]);

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Moi Collections" subtitle="Audited family-side transactions" showBack />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Search guest, collector, ref..." />
      <FilterChips options={METHOD_FILTERS} selected={method} onSelect={setMethod} />

      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      {isLoading && transactions.length === 0 ? (
        <LoadingState message="Loading Moi collections..." />
      ) : transactions.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={Wallet}
            title="No Moi collections recorded"
            description="Cash, UPI, and QR Moi collections recorded by your collectors will appear here."
          />
        </View>
      ) : (
        transactions.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={Wallet}
              title={item.guestName || `Collection #${id}`}
              subtitle={`${item.paymentMethod || 'Cash'} • Collector: ${item.collectorName || '—'}`}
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

export default MoiCollectionsScreen;
