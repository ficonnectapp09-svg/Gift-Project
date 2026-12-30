import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  ArrowUpRight,
  Bell,
  Calendar,
  Gift,
  HeartHandshake,
  History,
  Mail,
  PlusCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';
import { RADIUS, SPACING, TYPOGRAPHY } from '../theme/theme';
import {
  ErrorState,
  EventCard,
  FormInput,
  KeyboardAwareScreen,
  LoadingSkeleton,
  PrimaryButton,
  QuickActionCard,
  SecondaryButton,
  SummaryCard,
} from '../components/ui';

const WHY_FEATURES = [
  {
    icon: Sparkles,
    title: 'Interactive 3D Digital Invitations',
    desc: 'Open luxury 3D invitation books with family greetings, schedule, and venue directions.',
  },
  {
    icon: QrCode,
    title: 'Instant Event QR Scanning',
    desc: 'Scan verified family Collection QR codes directly from your camera or gallery.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Gift and Moi Payments',
    desc: 'Send Money Moi or sponsor gifts with backend-verified payments and instant receipts.',
  },
  {
    icon: History,
    title: 'Lifetime Gift History',
    desc: 'Keep every gift given and received permanently under your account—even after reinstalling.',
  },
  {
    icon: Users,
    title: 'Family-wise Gift Relationships',
    desc: 'Track verified family-wise and person-wise gift relationships across years.',
  },
  {
    icon: Calendar,
    title: 'Personal Event Management',
    desc: 'Register your own family events and manage invitations and collections seamlessly.',
  },
];

export default function HomeScreen({ navigation }) {
  const { isAuthenticated, user, demoLogin } = useAuth();
  const { theme, t } = useTheme();
  const insets = useSafeAreaInsets();
  const [slug, setSlug] = useState('');
  const [slugError, setSlugError] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!isAuthenticated) {
      setDashboard(null);
      setError('');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await userApi.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to sync dashboard from server');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') loadDashboard();
    });
    return () => sub.remove();
  }, [loadDashboard]);

  const openSlug = () => {
    const raw = slug.trim();
    if (!raw) {
      setSlugError('Please enter a valid invitation link or event code.');
      return;
    }
    const refMatch = raw.match(/[?&]ref=([^&#]+)/i);
    const extractedRef = refMatch ? decodeURIComponent(refMatch[1]).trim() : undefined;
    const withoutQuery = raw.split(/[?#]/)[0];
    const inviteMatch = withoutQuery.match(/\/(?:invite|greet)\/(.+)$/i);
    const pathPart = inviteMatch ? inviteMatch[1] : withoutQuery;
    const segments = pathPart.split('/').filter(Boolean);
    const cleaned = segments.length > 0 ? segments[segments.length - 1] : '';
    if (!cleaned) {
      setSlugError('Please enter a valid invitation link or event code.');
      return;
    }
    setSlugError('');
    navigation.navigate('EventDetail', { slug: cleaned, ...(extractedRef ? { ref: extractedRef } : {}) });
  };

  if (!isAuthenticated) {
    return (
      <KeyboardAwareScreen showHeader={false} contentContainerStyle={styles.container}>
        {/* 1. Brand Header */}
            <View style={[styles.brandCard, { backgroundColor: theme.colors.primaryDark, borderColor: theme.colors.secondary }]}>
              <Image source={require('../assets/logo.png')} style={styles.publicLogo} resizeMode="contain" />
              <Text style={[styles.publicTitle, { fontFamily: TYPOGRAPHY.serif }]}>Welcome to Gift Project</Text>
              <Text style={styles.publicSub}>
                Digital invitations, Money Moi, gift sponsorship, and permanent family-wise gift history in one place.
              </Text>
            </View>

            {/* 2. Authentication Section */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Get Started</Text>
              {!!demoError && (
                <View style={{ backgroundColor: theme.colors.dangerBg, padding: 10, borderRadius: 10 }}>
                  <Text style={{ color: theme.colors.danger, fontSize: 12, fontWeight: '600' }}>{demoError}</Text>
                </View>
              )}
              <View style={styles.authBtns}>
                <PrimaryButton title={t('login')} onPress={() => navigation.navigate('Login')} />
                <SecondaryButton title={t('register')} onPress={() => navigation.navigate('Register')} />
                <SecondaryButton
                  title={demoBusy ? 'Opening Demo...' : t('demoLogin')}
                  disabled={demoBusy}
                  onPress={async () => {
                    setDemoBusy(true);
                    setDemoError('');
                    try {
                      await demoLogin();
                    } catch (err) {
                      setDemoError(err?.response?.data?.message || err?.message || 'Demo login unavailable');
                    } finally {
                      setDemoBusy(false);
                    }
                  }}
                />
              </View>
            </View>

            {/* 3. Open Invitation Section */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Open Invitation Link</Text>
              <FormInput
                value={slug}
                onChangeText={(v) => {
                  setSlug(v);
                  if (slugError) setSlugError('');
                }}
                placeholder="Paste invitation link or event code..."
                error={slugError}
              />
              <PrimaryButton title={t('openInvitation')} onPress={openSlug} />
            </View>

            {/* 4. Why Gift Project Section */}
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Why Gift Project?</Text>
              <View style={{ gap: 14 }}>
                {WHY_FEATURES.map((f) => {
                  const Icon = f.icon;
                  return (
                    <View key={f.title} style={styles.featureRow}>
                      <View style={[styles.featureIcon, { backgroundColor: theme.colors.surfaceAlt, borderColor: theme.colors.border }]}>
                        <Icon color={theme.colors.primary} size={20} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.featureTitle, { color: theme.colors.text }]}>{f.title}</Text>
                        <Text style={{ color: theme.colors.textSecondary, fontSize: 12, lineHeight: 18 }}>{f.desc}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
      </KeyboardAwareScreen>
    );
  }

  const kpis = dashboard?.kpis || {};
  const qrsByWedding = new Map();
  for (const q of dashboard?.qrs || []) {
    if (!qrsByWedding.has(String(q.weddingId))) qrsByWedding.set(String(q.weddingId), q.publicSlug);
  }

  const firstName = (user?.name || 'Guest').split(' ')[0];

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView
        contentContainerStyle={styles.authScroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadDashboard} />}
      >
        {/* Family-App-Inspired Curved Royal Burgundy Header */}
        <View
          style={[
            styles.curvedHeader,
            {
              backgroundColor: theme.colors.primaryDark,
              paddingTop: insets.top + 14,
            },
          ]}
        >
          <View style={styles.topHeader}>
            <View style={styles.brandRow}>
              <View style={styles.logoPill}>
                <Image source={require('../assets/logo.png')} style={{ width: 26, height: 26 }} resizeMode="contain" />
              </View>
              <Text style={[styles.brandText, { fontFamily: TYPOGRAPHY.serif }]}>Gift Project</Text>
            </View>
            <View style={styles.topRight}>
              <TouchableOpacity
                onPress={() => navigation.navigate('Notifications')}
                style={styles.heroIconBtn}
                accessibilityLabel="Notifications"
              >
                <Bell color="#FFFFFF" size={19} />
                {(dashboard?.unreadNotifications || 0) > 0 && (
                  <View style={[styles.bellDot, { backgroundColor: theme.colors.secondary }]}>
                    <Text style={{ color: '#211B1C', fontSize: 9, fontWeight: '800' }}>
                      {dashboard.unreadNotifications > 99 ? '99+' : dashboard.unreadNotifications}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('Profile')}
                style={[styles.avatarCircle, { backgroundColor: theme.colors.secondary }]}
                accessibilityLabel="Profile"
              >
                {user?.profilePhoto ? (
                  <Image source={{ uri: user.profilePhoto }} style={styles.avatarImg} />
                ) : (
                  <Text style={{ color: '#211B1C', fontWeight: '800', fontSize: 14 }}>{firstName.charAt(0).toUpperCase()}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.heroGreeting}>
            <Text style={styles.heroSubGreeting}>
              {user?.isDemo ? 'Demo Session 👋' : 'Welcome back 👋'}
            </Text>
            <Text style={[styles.greetingName, { fontFamily: TYPOGRAPHY.serif }]} numberOfLines={1}>
              {user?.name || 'Guest'}
            </Text>
            <Text style={styles.heroTagline}>Celebrate moments. Preserve relationships.</Text>
          </View>
        </View>

        <View style={styles.bodyPad}>
          {error ? (
            <ErrorState message={error} onRetry={loadDashboard} />
          ) : loading && !dashboard ? (
            <LoadingSkeleton label="Syncing your dashboard..." />
          ) : (
            <>
              <View style={styles.overlapWrap}>
                <SummaryCard
                  items={[
                    {
                      label: 'Gifts Given',
                      value: `₹${Number(kpis.totalMonetaryContributions || 0).toLocaleString('en-IN')}`,
                      icon: <ArrowUpRight color={theme.colors.secondary} size={16} />,
                      onPress: () => navigation.navigate('History'),
                    },
                    {
                      label: 'Gifts Received',
                      value: `₹${Number(kpis.totalLifetimeGiftsReceived || 0).toLocaleString('en-IN')}`,
                      icon: <Gift color={theme.colors.secondary} size={16} />,
                      onPress: () => navigation.navigate('GiftsReceived'),
                    },
                    {
                      label: 'Events',
                      value: `${kpis.totalEventsConducted || 0} Conducted`,
                      icon: <Calendar color={theme.colors.secondary} size={16} />,
                      onPress: () => navigation.navigate('MyEventHistory'),
                    },
                    {
                      label: 'Contributed',
                      value: `${kpis.totalEventsContributed || 0} Events`,
                      icon: <HeartHandshake color={theme.colors.secondary} size={16} />,
                      onPress: () => navigation.navigate('Events'),
                    },
                  ]}
                />
              </View>

            <View style={styles.quickRow}>
              <QuickActionCard
                icon={<QrCode color={theme.colors.primary} size={22} />}
                label="Scan QR"
                onPress={() => navigation.navigate('Scan')}
              />
              <QuickActionCard
                icon={<Mail color={theme.colors.primary} size={22} />}
                label="Invitations"
                badgeCount={(dashboard?.savedInvitations || []).length}
                onPress={() => navigation.navigate('Events')}
              />
              <QuickActionCard
                icon={<PlusCircle color={theme.colors.primary} size={22} />}
                label="New Event"
                onPress={() => navigation.navigate('RegisterEvent')}
              />
              <QuickActionCard
                icon={<History color={theme.colors.primary} size={22} />}
                label="Gift History"
                onPress={() => navigation.navigate('History')}
              />
            </View>

            {(() => {
              const activeOwnerships =
                Array.isArray(dashboard?.activeEventOwnerships) && dashboard.activeEventOwnerships.length > 0
                  ? dashboard.activeEventOwnerships
                  : Array.isArray(user?.activeEventOwnerships)
                    ? user.activeEventOwnerships
                    : [];
              const pendingRequests = Array.isArray(dashboard?.pendingEventRequests) ? dashboard.pendingEventRequests : [];

              if (activeOwnerships.length > 0) {
                const primaryOwned = activeOwnerships[0];
                const ownedEventName = primaryOwned?.eventName || primaryOwned?.weddingId?.eventName || 'Your Approved Event';
                const handleOpenFamilyApp = async () => {
                  const scheme = dashboard?.platformLinks?.familyAppScheme || 'giftprojectfamily://dashboard';
                  try {
                    const supported = await Linking.canOpenURL(scheme);
                    if (supported) {
                      await Linking.openURL(scheme);
                      return;
                    }
                  } catch {
                    // Fallback below
                  }
                  if (dashboard?.platformLinks?.familyAppDownloadUrl) {
                    Linking.openURL(dashboard.platformLinks.familyAppDownloadUrl).catch(() => {});
                  } else {
                    Linking.openURL(scheme).catch(() => {
                      Alert.alert('Family Mobile App', 'Install the Gift Project Family Mobile App to open it directly from here.');
                    });
                  }
                };

                return (
                  <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.secondary }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ color: theme.colors.primary, fontSize: 11, fontWeight: '800' }}>
                        EVENT OWNER WELCOME ({activeOwnerships.length})
                      </Text>
                      <View style={{ backgroundColor: '#E2F3EB', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 }}>
                        <Text style={{ color: '#075A46', fontSize: 10, fontWeight: '800' }}>APPROVED &amp; ACTIVE</Text>
                      </View>
                    </View>
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{ownedEventName}</Text>
                    <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                      Assigned Family: {String(primaryOwned?.familySide || 'host').toUpperCase()} Family • Use your existing Gift Project login.
                    </Text>
                    <View style={{ gap: 10 }}>
                      {!!dashboard?.platformLinks?.familyWebUrl && (
                        <TouchableOpacity
                          onPress={() => Linking.openURL(dashboard.platformLinks.familyWebUrl).catch(() => {})}
                          style={{
                            borderWidth: 1,
                            borderColor: theme.colors.primary,
                            backgroundColor: '#FAF6ED',
                            padding: 12,
                            borderRadius: 12,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: '800' }}>Family Website</Text>
                            <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }} numberOfLines={1}>
                              {dashboard.platformLinks.familyWebUrl}
                            </Text>
                          </View>
                          <View style={{ backgroundColor: theme.colors.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}>
                            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Open Website</Text>
                          </View>
                        </TouchableOpacity>
                      )}
                      {!!dashboard?.platformLinks?.familyAppScheme && (
                        <TouchableOpacity
                          onPress={handleOpenFamilyApp}
                          style={{
                            borderWidth: 1,
                            borderColor: '#075A46',
                            backgroundColor: '#E2F3EB',
                            padding: 12,
                            borderRadius: 12,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: '800' }}>Family Mobile App</Text>
                            <Text style={{ color: '#075A46', fontSize: 11 }}>
                              Manage contacts, collectors &amp; live Moi
                            </Text>
                          </View>
                          <View style={{ backgroundColor: '#075A46', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 }}>
                            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Open App</Text>
                          </View>
                        </TouchableOpacity>
                      )}
                    </View>
                    <SecondaryButton title="View My Event History" onPress={() => navigation.navigate('MyEventHistory')} />
                  </View>
                );
              }

              if (pendingRequests.length > 0) {
                const pending = pendingRequests[0];
                return (
                  <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: '#C9952A' }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ color: theme.colors.primary, fontSize: 11, fontWeight: '800' }}>
                        EVENT OWNER REQUEST ({pendingRequests.length})
                      </Text>
                      <View style={{ backgroundColor: '#FAF1DC', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 }}>
                        <Text style={{ color: '#9A6B11', fontSize: 10, fontWeight: '800' }}>PENDING APPROVAL</Text>
                      </View>
                    </View>
                    <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                      {pending?.eventName || 'Event Registration'}
                    </Text>
                    <Text style={{ color: theme.colors.textSecondary, fontSize: 12, lineHeight: 18 }}>
                      Your request for {String(pending?.familySide || 'host').toUpperCase()} Family is awaiting Super Admin approval. Family Website &amp; App access will appear here once approved.
                    </Text>
                    <SecondaryButton title="Register Another Event" onPress={() => navigation.navigate('RegisterEvent')} />
                  </View>
                );
              }

              return (
                <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.secondary }]}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Planning a Celebration?</Text>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 12, lineHeight: 18 }}>
                    Create your event, invite your loved ones and manage all your gifts in one place.
                  </Text>
                  <PrimaryButton title="Become an Event Owner" onPress={() => navigation.navigate('RegisterEvent')} />
                </View>
              );
            })()}

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Upcoming Invitations</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Events')}>
                <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }}>View All</Text>
              </TouchableOpacity>
            </View>

            {(dashboard?.upcomingEvents || []).length === 0 ? (
              <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>No upcoming invitations yet. Scan an event QR or open a shared link.</Text>
              </View>
            ) : (
              (dashboard?.upcomingEvents || []).slice(0, 4).map((ev) => {
                const evSlug = qrsByWedding.get(String(ev._id)) || ev.weddingCode;
                return (
                  <EventCard
                    key={ev._id}
                    event={ev}
                    onPress={() => evSlug && navigation.navigate('EventDetail', { slug: evSlug })}
                  />
                );
              })
            )}
          </>
        )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: SPACING.screenPadding, paddingTop: 12, paddingBottom: 24, gap: SPACING.sectionGap },
  authScroll: { flexGrow: 1, paddingBottom: 28 },
  curvedHeader: {
    paddingHorizontal: SPACING.screenPadding,
    paddingBottom: 44,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  bodyPad: {
    paddingHorizontal: SPACING.screenPadding,
    gap: SPACING.sectionGap,
  },
  overlapWrap: { marginTop: -28 },
  topHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoPill: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { fontSize: 19, fontWeight: '800', color: '#E8C981' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  avatarCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  heroGreeting: { marginTop: 14, gap: 2 },
  heroSubGreeting: { color: '#E8C981', fontSize: 12, fontWeight: '700' },
  greetingName: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  heroTagline: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
  quickRow: { flexDirection: 'row', gap: 8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  card: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.cardPadding, gap: 12 },
  brandCard: { borderRadius: RADIUS.xl, borderWidth: 1.5, padding: 20, alignItems: 'center', gap: 10 },
  publicLogo: { width: 68, height: 68, backgroundColor: '#fff', borderRadius: 16 },
  publicTitle: { color: '#E8C981', fontSize: 24, fontWeight: '800', textAlign: 'center' },
  publicSub: { color: '#F8F5F6', fontSize: 13, textAlign: 'center', lineHeight: 20 },
  authBtns: { gap: SPACING.buttonGap },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  featureIcon: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: 14, fontWeight: '700' },
});
