import React, { useCallback, useEffect, useState } from 'react';
import { AppState, RefreshControl, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bookmark, Calendar, Check, Gift, History, Share2, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import InvitationBook from '../components/InvitationBook';
import { AppHeader, ErrorState, LoadingSkeleton, PrimaryButton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';

export default function EventDetailScreen({ route, navigation }) {
  const { slug: rawSlug, token, ref: referralCode } = route.params || {};
  const slug = token || rawSlug;
  const { isAuthenticated, setPendingRoute } = useAuth();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [rsvp, setRsvp] = useState('');

  useEffect(() => {
    if (!slug) return;
    AsyncStorage.setItem(
      'gp_pending_invite',
      JSON.stringify({ slug, referralCode: referralCode || undefined, invitationToken: slug })
    ).catch(() => {});
  }, [slug, referralCode]);

  const formatInvitationError = (err) => {
    if (!err?.response) {
      return 'Network connection failed. Please check your internet connection and tap Retry.';
    }
    const status = err.response.status;
    const code = err.response?.data?.code;
    const msg = err.response?.data?.message;
    if (code === 'INVITATION_NOT_PUBLISHED') return msg || 'This event invitation has not been published yet.';
    if (code === 'INVITATION_REVOKED' || code === 'PUBLIC_QR_INACTIVE' || code === 'INVITATION_UNAVAILABLE') {
      return msg || 'This invitation link is no longer active or has been revoked by the family.';
    }
    if (code === 'PUBLIC_QR_NOT_FOUND' || status === 404) {
      return msg || 'Invalid invitation link or event code.';
    }
    if (status === 401 || status === 403) {
      return msg || 'You are not authorized to view this invitation.';
    }
    if (status >= 500) {
      return 'The server is temporarily unavailable. Please tap Retry in a moment.';
    }
    return msg || 'Unable to load invitation.';
  };

  const load = useCallback(async () => {
    if (!slug) {
      setError('Missing invitation link or event code.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await userApi.getPublicEvent(slug, referralCode);
      setData(res);
    } catch (err) {
      setError(formatInvitationError(err));
    } finally {
      setLoading(false);
    }
  }, [slug, referralCode]);

  useEffect(() => {
    load();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') load();
    });
    const timer = setInterval(load, 30000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [load]);

  const onShare = async () => {
    const title =
      data?.event?.eventStructure === 'dual'
        ? `${data?.event?.brideName} & ${data?.event?.groomName}`
        : data?.event?.honoreeName || data?.event?.eventName || 'Celebration';
    await Share.share({
      message: `You are invited to ${title}: https://giftproject.in/invite/${slug}`,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader
        title="Event Invitation"
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity onPress={onShare} style={{ padding: 6 }}>
            <Share2 color="#FFFFFF" size={20} />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <LoadingSkeleton label="Opening your invitation..." />
      ) : error && !data ? (
        <View style={{ padding: 20 }}>
          <ErrorState message={error} onRetry={load} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.container, { paddingBottom: Math.max(24, insets.bottom + 16) }]}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        >
          <InvitationBook data={data} slug={slug} isAuthenticated={isAuthenticated} />

          {/* Family Theme & Referring Member */}
          {data?.referringMember && (
            <View style={[styles.relBox, { backgroundColor: theme.colors.surfaceAlt, borderColor: data?.familyTheme?.primary || theme.colors.primary }]}>
              <Text style={{ color: data?.familyTheme?.primary || theme.colors.primary, fontWeight: '800', fontSize: 12 }}>
                {data?.familyTheme?.label || 'Inviting Family'} • Invited by {data.referringMember.memberName}
              </Text>
            </View>
          )}

          {/* Save & Optional RSVP Row */}
          <View style={styles.quickTabs}>
            <TouchableOpacity
              onPress={async () => {
                if (!isAuthenticated) {
                  setPendingRoute({ name: 'EventDetail', params: { slug, ref: referralCode } });
                  navigation.navigate('Login');
                  return;
                }
                if (saved) {
                  await userApi.unsaveInvitation(slug);
                  setSaved(false);
                } else {
                  await userApi.saveInvitation(slug);
                  setSaved(true);
                }
              }}
              style={[styles.qTab, { backgroundColor: theme.colors.surface, borderColor: saved ? theme.colors.primary : theme.colors.border }]}
            >
              <Bookmark color={theme.colors.primary} size={16} />
              <Text style={[styles.qTabLabel, { color: theme.colors.text }]}>{saved ? 'Saved' : 'Save'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                if (!isAuthenticated) {
                  setPendingRoute({ name: 'EventDetail', params: { slug, ref: referralCode } });
                  navigation.navigate('Login');
                  return;
                }
                await userApi.rsvpInvitation(slug, 'accepted', 1);
                setRsvp('accepted');
              }}
              style={[styles.qTab, { backgroundColor: rsvp === 'accepted' ? theme.colors.success : theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <Check color={rsvp === 'accepted' ? '#fff' : theme.colors.success} size={16} />
              <Text style={[styles.qTabLabel, { color: rsvp === 'accepted' ? '#fff' : theme.colors.text }]}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                if (!isAuthenticated) {
                  setPendingRoute({ name: 'EventDetail', params: { slug, ref: referralCode } });
                  navigation.navigate('Login');
                  return;
                }
                await userApi.rsvpInvitation(slug, 'maybe', 1);
                setRsvp('maybe');
              }}
              style={[styles.qTab, { backgroundColor: rsvp === 'maybe' ? '#C9952A' : theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <Text style={[styles.qTabLabel, { color: rsvp === 'maybe' ? '#fff' : theme.colors.text }]}>Maybe</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={async () => {
                if (!isAuthenticated) {
                  setPendingRoute({ name: 'EventDetail', params: { slug, ref: referralCode } });
                  navigation.navigate('Login');
                  return;
                }
                await userApi.rsvpInvitation(slug, 'declined', 1);
                setRsvp('declined');
              }}
              style={[styles.qTab, { backgroundColor: rsvp === 'declined' ? theme.colors.danger : theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <X color={rsvp === 'declined' ? '#fff' : theme.colors.danger} size={16} />
              <Text style={[styles.qTabLabel, { color: rsvp === 'declined' ? '#fff' : theme.colors.text }]}>Decline</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Quick Tabs */}
          <View style={styles.quickTabs}>
            <TouchableOpacity
              onPress={() => navigation.navigate('Events')}
              style={[styles.qTab, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <Calendar color={theme.colors.primary} size={18} />
              <Text style={[styles.qTabLabel, { color: theme.colors.text }]}>Event Details</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('SendGift', { slug, data })}
              style={[styles.qTab, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <Gift color={theme.colors.primary} size={18} />
              <Text style={[styles.qTabLabel, { color: theme.colors.text }]}>Gift Options</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (!isAuthenticated) {
                  setPendingRoute({ name: 'EventDetail', params: { slug } });
                  navigation.navigate('Login');
                } else {
                  navigation.navigate('GiftRelationships');
                }
              }}
              style={[styles.qTab, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            >
              <History color={theme.colors.primary} size={18} />
              <Text style={[styles.qTabLabel, { color: theme.colors.text }]}>Previous Gifts</Text>
            </TouchableOpacity>
          </View>

          {isAuthenticated && data?.previousGiftRelationship && (
            <View style={[styles.relBox, { backgroundColor: theme.colors.warningBg, borderColor: theme.colors.secondary }]}>
              <Text style={{ color: theme.colors.warningText, fontWeight: '800', fontSize: 13 }}>
                Previous Gift Relationship (Private)
              </Text>
              <Text style={{ color: theme.colors.warningText, fontSize: 12 }}>
                {data.previousGiftRelationship.previousContributorName} previously contributed ₹
                {Number(data.previousGiftRelationship.totalConfirmedMonetary || 0).toLocaleString('en-IN')} across{' '}
                {data.previousGiftRelationship.contributionCount} gift(s).
              </Text>
            </View>
          )}

          <PrimaryButton
            title="Send Gift"
            icon={<Gift color="#FFFFFF" size={18} />}
            onPress={() => navigation.navigate('SendGift', { slug, data })}
          />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16 },
  quickTabs: { flexDirection: 'row', gap: 10 },
  qTab: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 5,
  },
  qTabLabel: { fontSize: 11, fontWeight: '700' },
  relBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 4 },
});
