import React, { useMemo, useState } from 'react';
import { Users } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import SearchBar from '../../components/common/SearchBar';
import FilterChips from '../../components/common/FilterChips';
import ListItemCard from '../../components/cards/ListItemCard';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { DASHBOARD_ROUTES } from '../../constants/routes';
import { formatDate } from '../../utils/formatters';

const FAMILY_FILTERS = [
  { label: 'All Families', value: 'all' },
  { label: 'Bride Families', value: 'bride' },
  { label: 'Groom Families', value: 'groom' },
];

const FamiliesScreen = ({ navigation }) => {
  const [familyType, setFamilyType] = useState('all');
  const [search, setSearch] = useState('');

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) =>
      familyService.getFamilies(
        {
          ...(familyType !== 'all' ? { type: familyType } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
        signal,
      ),
    [familyType, search],
  );

  const families = useMemo(() => {
    if (Array.isArray(data)) {
      return data;
    }
    return data?.items || data?.families || [];
  }, [data]);

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader
        title="Referred Families"
        subtitle="Authorized bride & groom family records"
        showBack
      />

      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Search by family name or ID..."
      />

      <FilterChips
        options={FAMILY_FILTERS}
        selected={familyType}
        onSelect={setFamilyType}
      />

      {isLoading && !data ? (
        <LoadingState message="Loading families..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : families.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No families found"
          description="No authorized referred families match your current search or filter."
        />
      ) : (
        families.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={Users}
              title={item.familyName || item.name || `Family #${id}`}
              subtitle={`${item.familyType ? `${item.familyType} Family` : 'Family'} • Verification: ${item.verificationStatus || 'Pending'}`}
              metaLeft={formatDate(item.registeredAt || item.createdAt)}
              status={item.registrationStatus || item.status}
              onPress={() =>
                navigation.navigate(DASHBOARD_ROUTES.FAMILY_DETAILS, { id })
              }
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

export default FamiliesScreen;
