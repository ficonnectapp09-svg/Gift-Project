import React, { useMemo, useState } from 'react';
import { Alert, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Copy, Share2 } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import FilterChips from '../../components/common/FilterChips';
import ListItemCard from '../../components/cards/ListItemCard';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import SectionHeader from '../../components/common/SectionHeader';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { referralService } from '../../services/referralService';
import { REFERRAL_ROUTES } from '../../constants/routes';
import { formatDate } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const STATUS_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Approved', value: 'approved' },
  { label: 'Pending', value: 'pending' },
  { label: 'Rejected', value: 'rejected' },
];

const ReferralsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [statusFilter, setStatusFilter] = useState('all');

  const {
    data: summaryData,
    isLoading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useApiResource((signal) => referralService.getSummary(signal), []);

  const {
    data: listData,
    isLoading: listLoading,
    isRefreshing,
    error: listError,
    refresh,
    refetch: refetchList,
  } = useApiResource(
    (signal) =>
      referralService.getReferrals(
        statusFilter === 'all' ? {} : { status: statusFilter },
        signal,
      ),
    [statusFilter],
  );

  const referralCode = summaryData?.referralCode || summaryData?.code || null;
  const referralLink = summaryData?.referralLink || summaryData?.link || null;

  const referrals = useMemo(() => {
    if (Array.isArray(listData)) {
      return listData;
    }
    return listData?.items || listData?.referrals || [];
  }, [listData]);

  const handleShareReferral = async () => {
    if (!referralLink && !referralCode) {
      Alert.alert(
        'Referral Unavailable',
        'Your referral code and link have not been loaded from the server yet.',
      );
      return;
    }
    try {
      const message = referralLink
        ? `Join Gift Project using my Event Organizer referral code ${referralCode || ''}: ${referralLink}`
        : `Join Gift Project using my Event Organizer referral code: ${referralCode}`;
      await Share.share({
        title: 'Organizer Referral Link',
        message: message.trim(),
        url: referralLink || undefined,
      });
    } catch (error) {
      Alert.alert('Share Failed', error?.message || 'Unable to open native share sheet.');
    }
  };

  const handleRefreshAll = () => {
    refetchSummary();
    refresh();
  };

  if (summaryLoading && listLoading && !summaryData && !listData) {
    return (
      <ScreenWrapper>
        <AppHeader title="Referrals" />
        <LoadingState message="Loading referral details..." />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={handleRefreshAll}>
      <AppHeader title="Referrals" subtitle="Share your code & track attributions" />

      {Boolean(summaryError) && (
        <ErrorState compact message={summaryError} onRetry={refetchSummary} />
      )}

      {/* Referral Code, Link & QR Card */}
      <View
        style={[
          styles.qrCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}>
        <Text style={[TYPOGRAPHY.overline, { color: theme.colors.primary }]}>
          YOUR ORGANIZER REFERRAL
        </Text>

        {referralCode || referralLink ? (
          <>
            <View style={styles.qrWrapper}>
              <View style={[styles.qrBox, { backgroundColor: '#FFFFFF' }]}>
                <QRCode value={referralLink || referralCode} size={150} />
              </View>
            </View>

            <View
              style={[
                styles.codeBox,
                {
                  backgroundColor: theme.colors.surfaceAlt,
                  borderColor: theme.colors.border,
                },
              ]}>
              <View style={styles.codeTextWrap}>
                <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
                  Referral Code
                </Text>
                <Text selectable style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>
                  {referralCode || '—'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleShareReferral}
                accessibilityLabel="Share referral code"
                style={[styles.copyBtn, { backgroundColor: theme.colors.primaryLight }]}>
                <Copy size={16} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>

            {Boolean(referralLink) && (
              <Text
                selectable
                numberOfLines={2}
                style={[
                  TYPOGRAPHY.caption,
                  { color: theme.colors.textSecondary, marginTop: SPACING.sm, textAlign: 'center' },
                ]}>
                {referralLink}
              </Text>
            )}

            <PrimaryButton
              title="Share Referral Link"
              onPress={handleShareReferral}
              icon={<Share2 size={18} color={theme.colors.white} />}
              style={styles.shareBtn}
            />
          </>
        ) : (
          <EmptyState
            title="Referral code unavailable"
            description="Your referral code and link will appear once retrieved from the authorized backend."
          />
        )}
      </View>

      <SectionHeader title="Referral History" />
      <FilterChips
        options={STATUS_FILTERS}
        selected={statusFilter}
        onSelect={setStatusFilter}
      />

      {Boolean(listError) && <ErrorState compact message={listError} onRetry={refetchList} />}

      {referrals.length === 0 ? (
        <EmptyState
          title="No referrals found"
          description="No referral records match the selected filter."
        />
      ) : (
        referrals.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              title={item.familyName || item.referredName || `Referral #${id}`}
              subtitle={item.familyType ? `${item.familyType} Family` : item.notes}
              metaLeft={formatDate(item.referralDate || item.createdAt)}
              metaRight={item.referralCode || undefined}
              status={item.status}
              onPress={() =>
                navigation.navigate(REFERRAL_ROUTES.REFERRAL_DETAILS, { id })
              }
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  qrCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginTop: SPACING.md,
    alignItems: 'center',
  },
  qrWrapper: {
    marginVertical: SPACING.lg,
  },
  qrBox: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  codeBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  codeTextWrap: {
    flex: 1,
  },
  copyBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtn: {
    width: '100%',
    marginTop: SPACING.md,
  },
});

export default ReferralsScreen;
