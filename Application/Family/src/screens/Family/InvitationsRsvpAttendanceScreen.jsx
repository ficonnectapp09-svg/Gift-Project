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
import {
  CalendarCheck,
  CheckCircle2,
  CheckSquare,
  Mail,
  RefreshCw,
  Search,
  Send,
  Square,
  UserPlus,
  Users,
} from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FilterChips from '../../components/common/FilterChips';
import LoadingState from '../../components/common/ErrorState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ListItemCard from '../../components/cards/ListItemCard';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { FAMILY_ROUTES } from '../../constants/routes';
import { formatDate } from '../../utils/formatters';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const MODE_TABS = [
  { label: 'Recipients', value: 'recipients' },
  { label: 'Invitations', value: 'invitations' },
  { label: 'RSVP', value: 'rsvp' },
  { label: 'Attendance', value: 'attendance' },
];

const InvitationsRsvpAttendanceScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [mode, setMode] = useState('recipients');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [channel, setChannel] = useState('whatsapp');
  const [sending, setSending] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const [queueItems, setQueueItems] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [queueOpen, setQueueOpen] = useState(false);

  const DELIVERY_LABELS = {
    not_sent: 'Imported',
    awaiting_confirmation: 'Awaiting Confirmation',
    share_initiated: 'Share Initiated',
    owner_confirmed_sent: 'Owner Confirmed Sent',
    provider_accepted: 'Provider Accepted',
    delivered: 'Delivered',
    failed: 'Failed',
  };

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => {
      if (mode === 'recipients') return familyService.getRecipients(search ? { search } : {}, signal);
      if (mode === 'rsvp') return familyService.getRsvpSummary({}, signal);
      if (mode === 'attendance') return familyService.getAttendance({}, signal);
      return familyService.getInvitations({}, signal);
    },
    [mode, search],
  );

  const items = Array.isArray(data) ? data : data?.items || data?.records || [];

  const toggleRecipient = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllRecipients = () => {
    if (selectedIds.size === items.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((r) => r._id)));
    }
  };

  const handleOpenPreview = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) {
      Alert.alert('Select Recipients', 'Please select at least one recipient to send invitations.');
      return;
    }
    setPreviewOpen(true);
  };

  const handlePrepareQueue = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setSending(true);
    try {
      const res = await familyService.bulkSendRecipients({
        recipientIds: ids,
        channel,
        mode: 'composer',
        customMessage: customMessage.trim() || undefined,
      });
      const ready = (res?.results || []).filter((r) => r.message && r.status !== 'failed' && r.status !== 'skipped_already_sent');
      const failed = (res?.results || []).filter((r) => r.status === 'failed');
      setPreviewOpen(false);
      if (ready.length === 0) {
        const reasons = failed.map((f) => `${f.displayName}: ${f.reason || 'Unavailable'}`).slice(0, 3).join('\n');
        Alert.alert('No Eligible Recipients', reasons || 'Selected recipients were already sent or missing required contact details.');
        refetch();
        return;
      }
      setQueueItems(ready);
      setQueueIndex(0);
      setQueueOpen(true);
      if (failed.length > 0) {
        Alert.alert('Some Recipients Skipped', `${failed.length} recipient(s) missing ${channel === 'email' ? 'email' : 'mobile number'}.`);
      }
      refetch();
    } catch (err) {
      Alert.alert('Prepare Failed', extractApiError(err));
    } finally {
      setSending(false);
    }
  };

  const openComposerForCurrent = async (item) => {
    if (!item) return;
    familyService
      .confirmRecipientShareStatus(item.recipientId, { deliveryStatus: 'share_initiated', channel })
      .catch(() => {});

    if (channel === 'whatsapp') {
      const digits = item.whatsappDigits || String(item.phone || '').replace(/\D/g, '');
      if (!digits) {
        Alert.alert('Missing Number', `${item.displayName} does not have a valid WhatsApp mobile number.`);
        return;
      }
      const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(item.message)}`;
      try {
        const canOpen = await Linking.canOpenURL(waUrl);
        if (canOpen) {
          await Linking.openURL(waUrl);
          return;
        }
      } catch {
        // Fallback below
      }
      Linking.openURL(waUrl).catch(() => {
        Alert.alert('WhatsApp Unavailable', 'WhatsApp could not be opened. You can share or copy the invitation instead.', [
          { text: 'Share / Copy', onPress: () => Share.share({ message: item.message }).catch(() => {}) },
          { text: 'OK' },
        ]);
      });
      return;
    }

    if (channel === 'sms') {
      if (!item.phone) {
        Alert.alert('Missing Number', `${item.displayName} does not have a valid mobile number.`);
        return;
      }
      const sep = Platform.OS === 'ios' ? '&' : '?';
      const smsUrl = `sms:${item.phone}${sep}body=${encodeURIComponent(item.message)}`;
      Linking.openURL(smsUrl).catch(() => {
        Alert.alert('SMS Unavailable', 'Could not open SMS composer on this device.');
      });
      return;
    }

    if (channel === 'email') {
      if (!item.email) {
        Alert.alert('Missing Email', `${item.displayName} does not have an email address.`);
        return;
      }
      const mailUrl = `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(item.subject || 'Event Invitation')}&body=${encodeURIComponent(item.message)}`;
      Linking.openURL(mailUrl).catch(() => {
        Alert.alert('Email Unavailable', 'Could not open Email app on this device.');
      });
    }
  };

  const advanceQueue = async (markConfirmed) => {
    const current = queueItems[queueIndex];
    if (markConfirmed && current) {
      await familyService
        .confirmRecipientShareStatus(current.recipientId, { deliveryStatus: 'owner_confirmed_sent', channel })
        .catch(() => {});
    }
    if (queueIndex + 1 < queueItems.length) {
      setQueueIndex((i) => i + 1);
    } else {
      setQueueOpen(false);
      setQueueItems([]);
      setSelectedIds(new Set());
      refetch();
      Alert.alert('Queue Complete', 'Finished processing selected recipients.');
    }
  };

  const handleAction = async (item) => {
    const id = item.id || item._id;
    if (mode === 'invitations') {
      try {
        await Share.share({
          title: 'Event Invitation',
          message:
            item.shareMessage ||
            `You are cordially invited! ${item.invitationLink || ''}`.trim(),
        });
      } catch {
        // Ignore cancel
      }
      return;
    }
    if (mode === 'attendance') {
      try {
        await familyService.checkInGuest(item.guestId || id);
        Alert.alert('Checked In', `${item.guestName || 'Guest'} marked as attended.`);
        refetch();
      } catch (err) {
        Alert.alert('Check-In Failed', extractApiError(err));
      }
    }
  };

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader
        title="Invitations, Contacts & RSVP"
        showBack
        rightAction={
          <TouchableOpacity
            onPress={() => navigation.navigate(FAMILY_ROUTES.CONTACT_IMPORT)}
            style={[styles.importBtn, { backgroundColor: theme.colors.primary }]}
          >
            <UserPlus size={16} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />
      <FilterChips options={MODE_TABS} selected={mode} onSelect={setMode} />
      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      {mode === 'recipients' && (
        <View style={{ gap: 10, marginBottom: 12 }}>
          <View style={[styles.searchBox, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Search size={16} color={theme.colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search imported recipients..."
              placeholderTextColor={theme.colors.textMuted}
              style={{ flex: 1, fontSize: 13, color: theme.colors.text }}
            />
          </View>

          <View style={styles.channelRow}>
            {['whatsapp', 'sms', 'email'].map((ch) => (
              <TouchableOpacity
                key={ch}
                onPress={() => setChannel(ch)}
                style={[
                  styles.channelPill,
                  { borderColor: theme.colors.border },
                  channel === ch && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                ]}
              >
                <Text style={{ color: channel === ch ? '#FFFFFF' : theme.colors.text, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>
                  {ch}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {items.length > 0 && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <TouchableOpacity onPress={toggleAllRecipients}>
                <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }}>
                  {selectedIds.size === items.length ? 'Deselect All' : `Select All (${items.length})`}
                </Text>
              </TouchableOpacity>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                {selectedIds.size} selected
              </Text>
            </View>
          )}

          {selectedIds.size > 0 && (
            <PrimaryButton
              title={`Prepare & Send via ${channel.toUpperCase()} (${selectedIds.size} selected)`}
              onPress={handleOpenPreview}
              loading={sending}
              icon={Send}
            />
          )}
        </View>
      )}

      {isLoading && items.length === 0 ? (
        <View style={{ padding: 20, alignItems: 'center' }}>
          <Text style={{ color: theme.colors.textMuted }}>Loading {mode}...</Text>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={mode === 'recipients' ? Users : mode === 'invitations' ? Mail : mode === 'rsvp' ? CalendarCheck : CheckCircle2}
            title={`No ${mode} records yet`}
            description={
              mode === 'recipients'
                ? 'Tap the + Contact icon above to import selected contacts from your phone.'
                : 'Records synced with the Gift Project backend will appear here.'
            }
          />
        </View>
      ) : mode === 'recipients' ? (
        items.map((r) => {
          const isSel = selectedIds.has(r._id);
          return (
            <View
              key={r._id}
              style={[styles.recCard, { backgroundColor: theme.colors.surface, borderColor: isSel ? theme.colors.primary : theme.colors.border }]}
            >
              <TouchableOpacity onPress={() => toggleRecipient(r._id)} style={styles.recRow}>
                {isSel ? <CheckSquare size={20} color={theme.colors.primary} /> : <Square size={20} color={theme.colors.textMuted} />}
                <View style={{ flex: 1 }}>
                  <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>{r.displayName}</Text>
                  <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
                    {r.phone || r.email || 'No contact info'}
                  </Text>
                  <Text style={[TYPOGRAPHY.caption, { color: theme.colors.primary, marginTop: 2 }]}>
                    {DELIVERY_LABELS[r.deliveryStatus] || r.deliveryStatus} • RSVP: {r.rsvpStatus}
                  </Text>
                </View>
                {r.deliveryStatus === 'failed' && (
                  <TouchableOpacity
                    onPress={() => familyService.resendRecipient(r._id, { channel }).then(() => refetch())}
                    style={[styles.resendBtn, { borderColor: theme.colors.primary }]}
                  >
                    <RefreshCw size={14} color={theme.colors.primary} />
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            </View>
          );
        })
      ) : (
        items.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={mode === 'invitations' ? Mail : mode === 'rsvp' ? CalendarCheck : CheckCircle2}
              title={item.guestName || item.title || `Record #${id}`}
              subtitle={
                mode === 'rsvp'
                  ? `Attendees: ${item.attendeeCount || 1} • ${item.notes || 'No notes'}`
                  : mode === 'attendance'
                    ? `Event: ${item.eventName || 'Main Wedding'}`
                    : `${item.invitationType || 'Digital'} Invitation`
              }
              metaLeft={formatDate(item.updatedAt || item.createdAt)}
              status={item.status || item.rsvpStatus || item.attendanceStatus || 'pending'}
              onPress={mode === 'rsvp' ? undefined : () => handleAction(item)}
            />
          );
        })
      )}

      {/* Message Preview Modal */}
      <Modal visible={previewOpen} transparent animationType="slide" onRequestClose={() => setPreviewOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
        >
          <View style={{ backgroundColor: theme.colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>
                Preview {channel.toUpperCase()} Invitation ({selectedIds.size})
              </Text>
              <TouchableOpacity onPress={() => setPreviewOpen(false)}>
                <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>Close</Text>
              </TouchableOpacity>
            </View>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
              Leave blank to use the automatic backend greeting (includes event details, venue, family name, and personal link). You may use {'{{name}}'} and {'{{link}}'}.
            </Text>
            <TextInput
              multiline
              numberOfLines={5}
              value={customMessage}
              onChangeText={setCustomMessage}
              placeholder="Optional custom Tamil/English message..."
              placeholderTextColor={theme.colors.textMuted}
              style={{
                borderWidth: 1,
                borderColor: theme.colors.border,
                borderRadius: 12,
                padding: 12,
                minHeight: 110,
                textAlignVertical: 'top',
                color: theme.colors.text,
              }}
            />
            <PrimaryButton
              title={sending ? 'Preparing...' : `Start ${channel.toUpperCase()} Queue`}
              onPress={handlePrepareQueue}
              loading={sending}
              icon={Send}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Interactive Personal WhatsApp / SMS / Email Queue Modal */}
      <Modal visible={queueOpen} transparent animationType="slide" onRequestClose={() => setQueueOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: theme.colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '88%', gap: 12 }}>
            {(() => {
              const current = queueItems[queueIndex];
              if (!current) return null;
              return (
                <ScrollView contentContainerStyle={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>
                      Recipient {queueIndex + 1} of {queueItems.length}
                    </Text>
                    <TouchableOpacity onPress={() => { setQueueOpen(false); refetch(); }}>
                      <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>Close</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={{ backgroundColor: theme.colors.background, padding: 12, borderRadius: 12, gap: 4 }}>
                    <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>{current.displayName}</Text>
                    <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
                      {channel === 'email' ? current.email : current.phone}
                    </Text>
                  </View>
                  <View style={{ borderWidth: 1, borderColor: theme.colors.border, borderRadius: 12, padding: 12 }}>
                    <Text style={{ color: theme.colors.text, fontSize: 12, lineHeight: 18 }}>{current.message}</Text>
                  </View>
                  <PrimaryButton
                    title={
                      channel === 'whatsapp'
                        ? 'Open WhatsApp Chat'
                        : channel === 'sms'
                          ? 'Open SMS Composer'
                          : 'Open Email Composer'
                    }
                    onPress={() => openComposerForCurrent(current)}
                    icon={Send}
                  />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity
                      onPress={() => advanceQueue(true)}
                      style={{ flex: 1, backgroundColor: '#075A46', paddingVertical: 12, borderRadius: 12, alignItems: 'center' }}
                    >
                      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>
                        {queueIndex + 1 < queueItems.length ? 'Mark Sent & Next' : 'Mark Sent & Finish'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => advanceQueue(false)}
                      style={{ paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center' }}
                    >
                      <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 12 }}>Skip</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              );
            })()}
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  emptyWrap: { paddingVertical: SPACING.xxl },
  importBtn: { width: 36, height: 36, borderRadius: RADIUS.full, alignItems: 'center', justifyContent: 'center' },
  searchBox: { flexDirection: 'row', alignItems: 'center', borderRadius: RADIUS.md, borderWidth: 1, paddingHorizontal: 12, height: 44, gap: 8 },
  channelRow: { flexDirection: 'row', gap: 8 },
  channelPill: { flex: 1, paddingVertical: 8, borderRadius: RADIUS.md, borderWidth: 1, alignItems: 'center' },
  recCard: { borderRadius: RADIUS.md, borderWidth: 1, padding: 12, marginBottom: 8 },
  recRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  resendBtn: { padding: 8, borderRadius: RADIUS.md, borderWidth: 1 },
});

export default InvitationsRsvpAttendanceScreen;
