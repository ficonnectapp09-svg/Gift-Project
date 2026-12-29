import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Gift, HeartHandshake, Plane, Plus, Sparkles } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FilterChips from '../../components/common/FilterChips';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ListItemCard from '../../components/cards/ListItemCard';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { FAMILY_ROUTES } from '../../constants/routes';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { RADIUS } from '../../theme/theme';

const GIFT_TABS = [
  { label: 'Gift Registry', value: 'gifts' },
  { label: 'Gold Gifts', value: 'gold' },
  { label: 'Honeymoon', value: 'honeymoon' },
  { label: 'Lifetime Given', value: 'lifetime-given' },
  { label: 'Lifetime Received', value: 'lifetime-received' },
  { label: 'Relationships', value: 'relationships' },
];

const GiftsHubScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState('gifts');

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => {
      if (activeTab === 'gold') {
        return familyService.getGoldGifts({}, signal);
      }
      if (activeTab === 'honeymoon') {
        return familyService.getHoneymoonCampaigns(signal);
      }
      if (activeTab === 'lifetime-given') {
        return familyService.getLifetimeGiftsGiven({}, signal);
      }
      if (activeTab === 'lifetime-received') {
        return familyService.getLifetimeGiftsReceived({}, signal);
      }
      if (activeTab === 'relationships') {
        return familyService.getLifetimeRelationships({}, signal);
      }
      return familyService.getGifts({}, signal);
    },
    [activeTab],
  );

  const items = Array.isArray(data)
    ? data
    : data?.items || data?.gifts || data?.campaigns || [];

  const isLifetimeTab =
    activeTab === 'lifetime-given' ||
    activeTab === 'lifetime-received' ||
    activeTab === 'relationships';

  const Icon =
    activeTab === 'gold'
      ? Sparkles
      : activeTab === 'honeymoon'
        ? Plane
        : activeTab === 'lifetime-given'
          ? ArrowUpRight
          : activeTab === 'lifetime-received'
            ? ArrowDownLeft
            : activeTab === 'relationships'
              ? HeartHandshake
              : Gift;

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader
        title="Gifts & Lifetime History"
        subtitle="Registry, gold, honeymoon & permanent ledger"
        rightAction={
          !isLifetimeTab ? (
            <TouchableOpacity
              onPress={() => navigation.navigate(FAMILY_ROUTES.GIFT_FORM, { type: activeTab })}
              accessibilityLabel="Add item"
              style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}>
              <Plus size={18} color={theme.colors.white} />
            </TouchableOpacity>
          ) : undefined
        }
      />

      <FilterChips options={GIFT_TABS} selected={activeTab} onSelect={setActiveTab} />

      {(activeTab === 'lifetime-given' || activeTab === 'lifetime-received') && data?.summary && (
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <View style={{ flex: 1, backgroundColor: '#E2F3EB', padding: 10, borderRadius: 12 }}>
            <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '600' }}>Confirmed Monetary</Text>
            <Text style={{ fontSize: 14, color: '#075A46', fontWeight: '800' }}>
              {formatCurrency(data.summary.totalMonetary)}
            </Text>
          </View>
          <View style={{ flex: 1, backgroundColor: '#FAF1DC', padding: 10, borderRadius: 12 }}>
            <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '600' }}>Confirmed / Non-Monetary</Text>
            <Text style={{ fontSize: 14, color: '#9A6B11', fontWeight: '800' }}>
              {data.summary.confirmedCount || 0} / {data.summary.nonMonetaryCount || 0}
            </Text>
          </View>
        </View>
      )}

      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      {isLoading && items.length === 0 ? (
        <LoadingState message="Loading registry..." />
      ) : items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={Icon}
            title={`No ${activeTab === 'gold' ? 'gold gifts' : activeTab === 'honeymoon' ? 'honeymoon campaigns' : 'gift items'} yet`}
            description="Add items to track sponsorships, gold contributions, and donor records."
            actionLabel="Add Entry"
            onAction={() => navigation.navigate(FAMILY_ROUTES.GIFT_FORM, { type: activeTab })}
          />
        </View>
      ) : (
        items.map((item) => {
          const id = item.id || item._id || item.personUserId;
          if (activeTab === 'relationships') {
            return (
              <ListItemCard
                key={String(id)}
                leftIcon={HeartHandshake}
                title={item.personName || 'Verified Member'}
                subtitle={`${item.eventCount || 0} event(s) • ${item.givenCount || 0} given • ${item.receivedCount || 0} received`}
                metaLeft={`Given: ${formatCurrency(item.totalGivenMonetary)}`}
                metaRight={`Received: ${formatCurrency(item.totalReceivedMonetary)}`}
                showChevron={false}
              />
            );
          }
          if (activeTab === 'lifetime-given' || activeTab === 'lifetime-received') {
            return (
              <ListItemCard
                key={String(id)}
                leftIcon={activeTab === 'lifetime-given' ? ArrowUpRight : ArrowDownLeft}
                title={item.counterpartyName || 'Member'}
                subtitle={`${item.event?.eventName || 'Celebration'} • ${item.familyName || item.familySide} • ${String(item.category || '').toUpperCase()}`}
                metaLeft={formatDate(item.transactedAt)}
                metaRight={
                  item.isPhysicalGift
                    ? item.giftDetails || `${item.goldWeightGrams || ''}g Gift`
                    : formatCurrency(item.amount)
                }
                status={item.refundStatus === 'refunded' ? 'refunded' : item.status || 'completed'}
                showChevron={false}
              />
            );
          }
          if (activeTab === 'gold') {
            return (
              <ListItemCard
                key={String(id)}
                leftIcon={Sparkles}
                title={item.itemName || item.name || 'Gold Contribution'}
                subtitle={`${item.goldType || 'Gold'} • Weight: ${item.weight || '—'}g • Donor: ${item.donorName || '—'}`}
                metaLeft={formatDate(item.contributionDate || item.createdAt)}
                metaRight={item.estimatedValue ? formatCurrency(item.estimatedValue) : `Qty: ${item.quantity || 1}`}
                status={item.receivedStatus || item.status || 'received'}
                showChevron={false}
              />
            );
          }
          if (activeTab === 'honeymoon') {
            return (
              <ListItemCard
                key={String(id)}
                leftIcon={Plane}
                title={item.destination || item.title || 'Honeymoon Trip'}
                subtitle={item.description || 'Travel sponsorship campaign'}
                metaLeft={`Target: ${formatCurrency(item.targetAmount || item.sponsorshipTarget)}`}
                metaRight={`Raised: ${formatCurrency(item.contributionReceived || item.raisedAmount)}`}
                status={item.status || 'active'}
                showChevron={false}
              />
            );
          }
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={Gift}
              title={item.name || item.giftName || 'Gift Item'}
              subtitle={item.category || item.description}
              metaLeft={`Qty: ${item.quantity || 1}`}
              metaRight={`${formatCurrency(item.contributionReceived)} / ${formatCurrency(item.estimatedValue || item.sponsorshipTarget)}`}
              status={item.status || 'pending'}
              showChevron={false}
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

export default GiftsHubScreen;
