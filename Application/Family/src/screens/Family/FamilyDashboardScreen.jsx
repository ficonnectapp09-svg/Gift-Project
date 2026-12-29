import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSelector } from 'react-redux';
import {
  Award,
  Bell,
  Copy,
  ExternalLink,
  Gift,
  MessageCircle,
  QrCode,
  Share2,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import SectionHeader from '../../components/common/SectionHeader';
import WeddingProfileCard from '../../components/cards/WeddingProfileCard';
import DashboardMetricCard from '../../components/cards/DashboardMetricCard';
import CollectionSummaryCard from '../../components/cards/CollectionSummaryCard';
import { TransactionCard } from '../../components/cards/DomainCards';
import BarChartCard from '../../components/charts/BarChartCard';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { FAMILY_ROUTES, FAMILY_TAB_ROUTES } from '../../constants/routes';
import { getRoleDisplayLabel } from '../../constants/roles';
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const FamilyDashboardScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { role } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);

  const { data: dashboard, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => familyService.getDashboard(signal),
    [],
  );

  const [secondModalOpen, setSecondModalOpen] = useState(false);
  const [secondLookupQuery, setSecondLookupQuery] = useState('');
  const [secondLookupUser, setSecondLookupUser] = useState(null);
  const [secondForm, setSecondForm] = useState({
    familyHeadName: '',
    contactPersonName: '',
    phone: '',
    email: '',
    targetUserId: '',
  });
  const [secondBusy, setSecondBusy] = useState(false);
  const [secondError, setSecondError] = useState('');
  const [generatingRef, setGeneratingRef] = useState(false);

  const handleLookupSecondUser = async () => {
    if (!secondLookupQuery.trim()) return;
    setSecondError('');
    try {
      const found = await familyService.lookupUser(secondLookupQuery.trim());
      setSecondLookupUser(found);
      if (found?._id) {
        setSecondForm((f) => ({
          ...f,
          targetUserId: found._id,
          familyHeadName: f.familyHeadName || found.name || '',
          contactPersonName: f.contactPersonName || found.name || '',
        }));
      } else {
        setSecondError('No registered user found for that mobile or Gift ID. You can still enter details below.');
      }
    } catch (err) {
      setSecondError(err?.response?.data?.message || 'Unable to verify user');
    }
  };

  const handleOnboardSecondFamily = async () => {
    setSecondBusy(true);
    setSecondError('');
    try {
      const res = await familyService.onboardSecondFamily(secondForm);
      setSecondModalOpen(false);
      setSecondForm({ familyHeadName: '', contactPersonName: '', phone: '', email: '', targetUserId: '' });
      setSecondLookupUser(null);
      Alert.alert('Second Family Onboarded', res?.message || 'Second family has been linked to this event.');
      refresh();
    } catch (err) {
      setSecondError(err?.response?.data?.message || 'Unable to onboard second family');
    } finally {
      setSecondBusy(false);
    }
  };

  if (isLoading && !dashboard) {
    return (
      <ScreenWrapper>
        <LoadingSkeleton cards={3} />
      </ScreenWrapper>
    );
  }

  const wedding = dashboard?.wedding || {};
  const guestStats = dashboard?.guestStats || {};
  const moiStats = dashboard?.moiStats || {};
  const collectorStats = dashboard?.collectorStats || {};
  const giftStats = dashboard?.giftStats || {};
  const trendSeries = dashboard?.collectionTrend || [];
  const recentTransactions = dashboard?.recentTransactions || [];

  const canShareInvitation = ['bride_family', 'groom_family', 'host_family'].includes(role || '');
  const shareUrl = dashboard?.referral?.targetUrl || dashboard?.referral?.shareUrl || '';
  const eventTitle = wedding.eventName || `${wedding.brideName || 'Bride'} & ${wedding.groomName || 'Groom'}`;
  const eventTypeLabel =
    typeof dashboard?.eventType === 'string'
      ? dashboard.eventType
      : dashboard?.eventType?.name || 'Celebration';
  const invitingFamilyName = dashboard?.invitingFamily?.familyName || getRoleDisplayLabel(role);
  const inviteMessage = `You are cordially invited to ${eventTitle} by ${invitingFamilyName} on ${formatDate(wedding.weddingDate)}${wedding.weddingTime ? ` at ${wedding.weddingTime}` : ''}${wedding.venue ? `, ${wedding.venue}` : ''}.\n\nView Invitation & Send Wishes:\n${shareUrl}`;

  const handleNativeShare = async () => {
    if (!shareUrl) return;
    await Share.share({ message: inviteMessage, title: `${eventTitle} — Gift Project` });
  };

  const handleWhatsAppShare = async () => {
    if (!shareUrl) return;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(inviteMessage)}`;
    try {
      await Linking.openURL(waUrl);
    } catch {
      await Share.share({ message: inviteMessage });
    }
  };

  const handleGenerateReferral = async () => {
    setGeneratingRef(true);
    try {
      await familyService.generateReferral({});
      await refresh();
    } catch (e) {
      Alert.alert('Invitation Link', e?.message || 'Unable to generate invitation link');
    } finally {
      setGeneratingRef(false);
    }
  };

  const quickActions = [
    {
      label: 'Add Guest',
      icon: Users,
      color: theme.colors.primary,
      onPress: () =>
        navigation.navigate(FAMILY_TAB_ROUTES.GUESTS_TAB, { screen: FAMILY_ROUTES.GUEST_FORM }),
    },
    {
      label: 'Moi Cards',
      icon: QrCode,
      color: theme.colors.secondary,
      onPress: () =>
        navigation.navigate(FAMILY_TAB_ROUTES.MOI_TAB, { screen: FAMILY_ROUTES.MOI_CARDS }),
    },
    {
      label: 'Collectors',
      icon: UserCheck,
      color: theme.colors.success,
      onPress: () =>
        navigation.navigate(FAMILY_TAB_ROUTES.MORE_TAB, { screen: FAMILY_ROUTES.COLLECTORS_LIST }),
    },
    {
      label: 'Reports',
      icon: Award,
      color: theme.colors.info,
      onPress: () =>
        navigation.navigate(FAMILY_TAB_ROUTES.MORE_TAB, { screen: FAMILY_ROUTES.REPORTS }),
    },
  ];

  return (
    <ScreenWrapper
      scrollable
      refreshing={isRefreshing}
      onRefresh={refresh}
      contentContainerStyle={styles.scrollPad}>
      {/* Curved Role-Themed Header */}
      <View style={[styles.curvedHeader, { backgroundColor: theme.colors.heroBg }]}>
        <View style={styles.topBar}>
          <View style={styles.titleWrap}>
            <Text style={[TYPOGRAPHY.h2, { color: theme.colors.heroText }]}>
              {getRoleDisplayLabel(role)}
            </Text>
            <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.heroTextMuted }]}>
              Dashboard
            </Text>
          </View>
          <View style={styles.topActions}>
            <ThemeToggleButton compact />
            <TouchableOpacity
              onPress={() => navigation.navigate(FAMILY_ROUTES.NOTIFICATIONS)}
              activeOpacity={0.8}
              accessibilityLabel="Notifications"
              style={[styles.bellBtn, { backgroundColor: theme.colors.heroSurface }]}>
              <Bell size={19} color={theme.colors.white} />
              {unreadCount > 0 && (
                <View style={[styles.badgeCount, { backgroundColor: theme.colors.danger }]}>
                  <Text style={[styles.badgeText, { color: theme.colors.white }]}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

        {/* Overlapping Wedding Profile Card */}
        <View style={styles.overlapWrap}>
          <WeddingProfileCard
            wedding={wedding}
            onPress={() =>
              navigation.navigate(FAMILY_TAB_ROUTES.MORE_TAB, {
                screen: FAMILY_ROUTES.WEDDING_PROFILE,
              })
            }
          />
        </View>

        {/* Prominent Family Invitation Sharing Card */}
        {canShareInvitation && (
          <View
            style={[
              styles.inviteCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.secondary || '#D4AF37',
              },
            ]}>
            <View style={styles.inviteHeaderRow}>
              <Text style={[styles.inviteBadge, { backgroundColor: theme.colors.primary, color: '#FFFFFF' }]}>
                {eventTypeLabel}
              </Text>
              <Text style={[styles.inviteStatus, { color: theme.colors.success }]}>
                {dashboard?.collectionQr?.status || wedding.status || 'Active'}
              </Text>
            </View>
            <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text, marginTop: 6 }]}>{eventTitle}</Text>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textMuted, marginTop: 2 }]}>
              Inviting Family: {invitingFamilyName}
            </Text>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textMuted, marginTop: 2 }]}>
              {formatDate(wedding.weddingDate)}
              {wedding.weddingTime ? ` • ${wedding.weddingTime}` : ''}
              {wedding.venue ? ` • ${wedding.venue}` : ''}
            </Text>

            <View style={styles.inviteStatsRow}>
              <Text style={[styles.inviteStatPill, { color: theme.colors.text, borderColor: theme.colors.border }]}>
                Invited: {formatNumber(dashboard?.invitationAnalytics?.totalInvitations || 0)}
              </Text>
              <Text style={[styles.inviteStatPill, { color: theme.colors.text, borderColor: theme.colors.border }]}>
                Viewed: {formatNumber(dashboard?.invitationAnalytics?.viewedCount || 0)}
              </Text>
              <Text style={[styles.inviteStatPill, { color: theme.colors.text, borderColor: theme.colors.border }]}>
                Gifts: {formatNumber(dashboard?.invitationAnalytics?.totalContributions || 0)}
              </Text>
            </View>

            {shareUrl ? (
              <>
                <Text numberOfLines={1} style={[styles.inviteUrlText, { color: theme.colors.textMuted, borderColor: theme.colors.border }]}>
                  {shareUrl}
                </Text>
                <View style={styles.inviteActionsRow}>
                  <TouchableOpacity
                    onPress={() => navigation.navigate(FAMILY_ROUTES.CONTACT_IMPORT)}
                    style={[styles.inviteActionBtn, { backgroundColor: theme.colors.secondary || '#C9952A' }]}>
                    <Users size={15} color="#FFFFFF" />
                    <Text style={styles.inviteActionText}>Import Contacts</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => navigation.navigate(FAMILY_ROUTES.INVITATIONS)}
                    style={[styles.inviteActionBtn, { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.primary }]}>
                    <Text style={[styles.inviteActionText, { color: theme.colors.primary }]}>Recipients</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleWhatsAppShare}
                    style={[styles.inviteActionBtn, { backgroundColor: '#16803C' }]}>
                    <MessageCircle size={15} color="#FFFFFF" />
                    <Text style={styles.inviteActionText}>WhatsApp</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleNativeShare}
                    style={[styles.inviteActionBtn, { backgroundColor: theme.colors.primary }]}>
                    <Share2 size={15} color="#FFFFFF" />
                    <Text style={styles.inviteActionText}>Share</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => Share.share({ message: shareUrl })}
                    style={[styles.inviteActionBtn, { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }]}>
                    <Copy size={15} color={theme.colors.text} />
                    <Text style={[styles.inviteActionText, { color: theme.colors.text }]}>Copy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => Linking.openURL(shareUrl).catch(() => {})}
                    style={[styles.inviteActionBtn, { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.secondary || '#D4AF37' }]}>
                    <ExternalLink size={15} color={theme.colors.primary} />
                    <Text style={[styles.inviteActionText, { color: theme.colors.primary }]}>Preview</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <TouchableOpacity
                disabled={generatingRef}
                onPress={handleGenerateReferral}
                style={[styles.inviteGenerateBtn, { backgroundColor: theme.colors.primary, opacity: generatingRef ? 0.6 : 1 }]}>
                <Share2 size={16} color="#FFFFFF" />
                <Text style={styles.inviteActionText}>
                  {generatingRef ? 'Generating Link...' : 'Generate Shareable Invitation Link'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* 2x2 Reference Metric Grid */}
        <View style={styles.metricGrid}>
          <DashboardMetricCard
            label="Guests"
            value={formatNumber(guestStats.totalGuests)}
            subtitle={`${formatNumber(guestStats.confirmedGuests)} confirmed`}
            icon={Users}
            accentColor={theme.colors.primary}
            onPress={() => navigation.navigate(FAMILY_TAB_ROUTES.GUESTS_TAB)}
          />
          <DashboardMetricCard
            label="Moi Collected"
            value={formatCurrency(moiStats.totalCollection)}
            icon={Wallet}
            accentColor={theme.colors.secondary}
            onPress={() =>
              navigation.navigate(FAMILY_TAB_ROUTES.MOI_TAB, {
                screen: FAMILY_ROUTES.MOI_COLLECTIONS,
              })
            }
          />
          <DashboardMetricCard
            label="Cards"
            value={`${formatNumber(moiStats.totalCardsGenerated)} / ${formatNumber(moiStats.totalCardsAssigned)}`}
            subtitle="Generated / Assigned"
            icon={QrCode}
            accentColor={theme.colors.info}
            onPress={() =>
              navigation.navigate(FAMILY_TAB_ROUTES.MOI_TAB, {
                screen: FAMILY_ROUTES.MOI_CARDS,
              })
            }
          />
          <DashboardMetricCard
            label="Gifts"
            value={formatCurrency(giftStats.totalGiftContributions)}
            subtitle={`${formatNumber(giftStats.goldCount)} gold items`}
            icon={Gift}
            accentColor={theme.colors.success}
            onPress={() => navigation.navigate(FAMILY_TAB_ROUTES.GIFTS_TAB)}
          />
        </View>

        {/* Today's Collection Summary */}
        <CollectionSummaryCard
          title="Today's Collection"
          amount={collectorStats.todayCollection}
          transactionsCount={recentTransactions.length}
          cashAmount={moiStats.totalCashMoi}
          digitalAmount={moiStats.totalDigitalMoi}
        />

        {/* Permanent Event Owner Identity & Lifetime Gift History Summary */}
        {dashboard?.lifetimeSummary && (
          <View
            style={[
              styles.quickCard,
              {
                width: '100%',
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                marginBottom: SPACING.md,
                padding: SPACING.md,
                gap: 8,
              },
            ]}>
            <Text style={[TYPOGRAPHY.captionBold, { color: theme.colors.primary, textTransform: 'uppercase' }]}>
              Permanent Event Owner Identity &amp; Lifetime History
            </Text>
            <Text style={[TYPOGRAPHY.bodyBold, { color: theme.colors.text }]}>
              {dashboard.user?.name || 'Event Owner'} ({dashboard.user?.giftId || dashboard.user?.id || '—'})
            </Text>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
              {eventTypeLabel} • {invitingFamilyName}
              {dashboard.eventOwner?.assignmentId ? ` • Owner ID: ${String(dashboard.eventOwner.assignmentId).slice(-6).toUpperCase()}` : ''}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <View style={{ flex: 1, backgroundColor: '#F6E4E8', padding: 10, borderRadius: 10 }}>
                <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '600' }}>Lifetime Given</Text>
                <Text style={{ fontSize: 13, color: '#780B2C', fontWeight: '800' }}>
                  {formatCurrency(dashboard.lifetimeSummary.totalGivenMonetary)}
                </Text>
              </View>
              <View style={{ flex: 1, backgroundColor: '#E2F3EB', padding: 10, borderRadius: 10 }}>
                <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '600' }}>Lifetime Received</Text>
                <Text style={{ fontSize: 13, color: '#075A46', fontWeight: '800' }}>
                  {formatCurrency(dashboard.lifetimeSummary.totalReceivedMonetary)}
                </Text>
              </View>
              <View style={{ flex: 1, backgroundColor: '#FAF1DC', padding: 10, borderRadius: 10 }}>
                <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '600' }}>Relations</Text>
                <Text style={{ fontSize: 13, color: '#9A6B11', fontWeight: '800' }}>
                  {formatNumber(dashboard.lifetimeSummary.relationshipCount || 0)}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate(FAMILY_TAB_ROUTES.GIFTS_TAB)}
              style={[styles.inviteGenerateBtn, { backgroundColor: theme.colors.primary, marginTop: 4 }]}>
              <Text style={styles.inviteActionText}>Open Lifetime Gifts &amp; Relationships</Text>
            </TouchableOpacity>
          </View>
        )}

        {dashboard?.secondFamilyOnboarding?.eligible && (
          <View
            style={[
              styles.quickCard,
              {
                width: '100%',
                backgroundColor: theme.colors.surface,
                borderColor: '#C9952A',
                marginBottom: SPACING.md,
                padding: SPACING.md,
                gap: 8,
              },
            ]}>
            <Text style={[TYPOGRAPHY.captionBold, { color: '#9A6B11', textTransform: 'uppercase' }]}>
              Dual-Family Event Setup
            </Text>
            <Text style={[TYPOGRAPHY.bodyBold, { color: theme.colors.text }]}>
              Onboard {dashboard.secondFamilyOnboarding.missingSide === 'groom' ? 'Groom' : 'Bride'} Family
            </Text>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
              Link the {dashboard.secondFamilyOnboarding.missingSide === 'groom' ? 'Groom' : 'Bride'} Family representative so they receive their own Collection QR and Family dashboard.
            </Text>
            <TouchableOpacity
              onPress={() => {
                setSecondError('');
                setSecondModalOpen(true);
              }}
              style={[styles.inviteGenerateBtn, { backgroundColor: theme.colors.primary, marginTop: 4 }]}>
              <Text style={styles.inviteActionText}>
                Onboard {dashboard.secondFamilyOnboarding.missingSide === 'groom' ? 'Groom' : 'Bride'} Family
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Actions */}
        <SectionHeader title="Quick Actions" />
        <View style={styles.quickRow}>
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <TouchableOpacity
                key={action.label}
                onPress={action.onPress}
                activeOpacity={0.8}
                style={[
                  styles.quickCard,
                  { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                  theme.shadows.sm,
                ]}>
                <View style={[styles.quickIcon, { backgroundColor: `${action.color}18` }]}>
                  <Icon size={18} color={action.color} />
                </View>
                <Text
                  numberOfLines={1}
                  style={[TYPOGRAPHY.captionMedium, styles.quickLabel, { color: theme.colors.text }]}>
                  {action.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <SectionHeader title="Collection Trend" />
        <BarChartCard
          title="Moi Collection Trend"
          subtitle="Verified backend collection records"
          data={trendSeries}
        />

        <SectionHeader
          title="Recent Collections"
          actionLabel="View All"
          onAction={() =>
            navigation.navigate(FAMILY_TAB_ROUTES.MOI_TAB, {
              screen: FAMILY_ROUTES.MOI_COLLECTIONS,
            })
          }
        />
        {recentTransactions.length === 0 ? (
          <EmptyState
            title="No Moi transactions yet"
            description="Confirmed cash and digital Moi collections for your family side will appear here."
          />
        ) : (
          recentTransactions.slice(0, 4).map((item) => {
            const id = item.id || item._id;
            return <TransactionCard key={String(id)} transaction={item} />;
          })
        )}
      </View>

      <Modal visible={secondModalOpen} transparent animationType="slide" onRequestClose={() => setSecondModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View
            style={{
              backgroundColor: theme.colors.surface,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
              maxHeight: '88%',
            }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>
                  Onboard {dashboard?.secondFamilyOnboarding?.missingSide === 'groom' ? 'Groom' : 'Bride'} Family
                </Text>
                <TouchableOpacity onPress={() => setSecondModalOpen(false)}>
                  <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>Close</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={secondLookupQuery}
                  onChangeText={setSecondLookupQuery}
                  placeholder="Lookup Mobile or Gift ID (optional)"
                  placeholderTextColor={theme.colors.textSecondary}
                  style={{
                    flex: 1,
                    borderWidth: 1,
                    borderColor: theme.colors.border,
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    color: theme.colors.text,
                  }}
                />
                <TouchableOpacity
                  onPress={handleLookupSecondUser}
                  style={{ backgroundColor: '#FAF1DC', paddingHorizontal: 14, justifyContent: 'center', borderRadius: 10 }}>
                  <Text style={{ color: '#9A6B11', fontWeight: '700', fontSize: 12 }}>Verify</Text>
                </TouchableOpacity>
              </View>

              {secondLookupUser?._id && (
                <Text style={{ color: '#075A46', fontSize: 12, fontWeight: '700' }}>
                  Verified: {secondLookupUser.name} ({secondLookupUser.giftId})
                </Text>
              )}
              {!!secondError && <Text style={{ color: '#B42318', fontSize: 12, fontWeight: '600' }}>{secondError}</Text>}

              {[
                ['familyHeadName', 'Family Head Name *'],
                ['contactPersonName', 'Contact Person Name'],
                ['phone', '10-digit Mobile Number *'],
                ['email', 'Email Address *'],
              ].map(([key, placeholder]) => (
                <TextInput
                  key={key}
                  value={secondForm[key]}
                  onChangeText={(v) => setSecondForm((f) => ({ ...f, [key]: v }))}
                  placeholder={placeholder}
                  placeholderTextColor={theme.colors.textSecondary}
                  keyboardType={key === 'phone' ? 'phone-pad' : key === 'email' ? 'email-address' : 'default'}
                  autoCapitalize={key === 'email' ? 'none' : 'words'}
                  style={{
                    borderWidth: 1,
                    borderColor: theme.colors.border,
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    color: theme.colors.text,
                  }}
                />
              ))}

              <TouchableOpacity
                disabled={secondBusy}
                onPress={handleOnboardSecondFamily}
                style={[
                  styles.inviteGenerateBtn,
                  { backgroundColor: theme.colors.primary, opacity: secondBusy ? 0.6 : 1 },
                ]}>
                <Text style={styles.inviteActionText}>
                  {secondBusy ? 'Onboarding...' : 'Confirm & Onboard'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  scrollPad: {
    padding: 0,
    paddingBottom: SPACING.xxxl,
  },
  curvedHeader: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: 46,
    borderBottomLeftRadius: RADIUS.xxl,
    borderBottomRightRadius: RADIUS.xxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWrap: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCount: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: SPACING.lg,
  },
  overlapWrap: {
    marginTop: -28,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  quickRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  quickCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xs,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    marginTop: 6,
  },
  inviteCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  inviteHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inviteBadge: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  inviteStatus: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  inviteStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  inviteStatPill: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  inviteUrlText: {
    fontSize: 11,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  inviteActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  inviteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  inviteActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  inviteGenerateBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
  },
});

export default FamilyDashboardScreen;
