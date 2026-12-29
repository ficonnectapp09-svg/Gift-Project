import React, { useMemo, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Plus, Users } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import SearchBar from '../../components/common/SearchBar';
import FilterChips from '../../components/common/FilterChips';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ListItemCard from '../../components/cards/ListItemCard';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { FAMILY_ROUTES } from '../../constants/routes';
import { RADIUS } from '../../theme/theme';

const RSVP_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Pending', value: 'pending' },
  { label: 'Declined', value: 'declined' },
];

const GuestsListScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [search, setSearch] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState('all');

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) =>
      familyService.getGuests(
        rsvpFilter === 'all' ? {} : { rsvpStatus: rsvpFilter },
        signal,
      ),
    [rsvpFilter],
  );

  const guests = useMemo(() => {
    const raw = Array.isArray(data) ? data : data?.items || data?.guests || [];
    if (!search.trim()) {
      return raw;
    }
    const q = search.trim().toLowerCase();
    return raw.filter(
      (g) =>
        String(g.fullName || g.name || '').toLowerCase().includes(q) ||
        String(g.mobileNumber || g.phone || '').toLowerCase().includes(q) ||
        String(g.city || '').toLowerCase().includes(q),
    );
  }, [data, search]);

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader
        title="Guests"
        subtitle="Family-side guest directory"
        rightAction={
          <TouchableOpacity
            onPress={() => navigation.navigate(FAMILY_ROUTES.GUEST_FORM)}
            accessibilityLabel="Add Guest"
            style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}>
            <Plus size={18} color={theme.colors.white} />
          </TouchableOpacity>
        }
      />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search name, phone, city..." />
      <FilterChips options={RSVP_FILTERS} selected={rsvpFilter} onSelect={setRsvpFilter} />

      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      {isLoading && guests.length === 0 ? (
        <LoadingState message="Loading guest list..." />
      ) : guests.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={Users}
            title="No guests found"
            description="Add guests to manage invitations, RSVP, attendance, and Moi card assignments."
            actionLabel="Add Guest"
            onAction={() => navigation.navigate(FAMILY_ROUTES.GUEST_FORM)}
          />
        </View>
      ) : (
        guests.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={Users}
              title={item.fullName || item.name || 'Guest'}
              subtitle={`${item.relationship || item.category || 'Guest'} • ${item.mobileNumber || item.phone || 'No phone'}`}
              metaLeft={item.city || item.familyGroup || '—'}
              metaRight={item.assignedMoiCardCode ? `Card: ${item.assignedMoiCardCode}` : 'No Card'}
              status={item.rsvpStatus || 'pending'}
              onPress={() => navigation.navigate(FAMILY_ROUTES.GUEST_DETAILS, { id, guest: item })}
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

export default GuestsListScreen;
