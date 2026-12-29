import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import SectionHeader from '../../components/common/SectionHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { supportService } from '../../services/supportService';
import { formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const TicketDetailsScreen = ({ route }) => {
  const { theme } = useTheme();
  const id = route?.params?.id;
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState(null);
  const [isSending, setIsSending] = useState(false);

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => supportService.getTicketById(id, signal),
    [id],
  );

  const messages = data?.messages || data?.replies || [];
  const isClosed = String(data?.status || '').toLowerCase() === 'closed';

  const handleSendReply = async () => {
    if (!replyText.trim()) {
      setReplyError('Reply message cannot be empty.');
      return;
    }
    setIsSending(true);
    setReplyError(null);
    try {
      await supportService.replyToTicket(id, { message: replyText.trim() });
      setReplyText('');
      await refetch();
    } catch (err) {
      setReplyError(err?.message || 'Unable to send reply.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Ticket Details" showBack />

      {isLoading && !data ? (
        <LoadingState message="Loading ticket conversation..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : (
        <>
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}>
            <DetailRow label="Ticket ID" value={data?.ticketCode || data?.id || id} />
            <DetailRow label="Subject" value={data?.subject} />
            <DetailRow label="Category" value={data?.category} />
            <DetailRow
              label="Status"
              rightElement={<StatusBadge status={data?.status} />}
            />
            <DetailRow
              label="Created On"
              value={formatDateTime(data?.createdAt)}
              isLast
            />
          </View>

          <SectionHeader title="Conversation" />
          {messages.length === 0 && Boolean(data?.message) ? (
            <View
              style={[
                styles.msgCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}>
              <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.primary }]}>
                You
              </Text>
              <Text style={[TYPOGRAPHY.body, { color: theme.colors.text, marginTop: 4 }]}>
                {data.message}
              </Text>
            </View>
          ) : (
            messages.map((msg, idx) => {
              const isOrganizer = msg.senderRole === 'organizer' || msg.isOwn;
              return (
                <View
                  key={String(msg.id || idx)}
                  style={[
                    styles.msgCard,
                    {
                      backgroundColor: isOrganizer
                        ? theme.colors.primaryLight
                        : theme.colors.surface,
                      borderColor: theme.colors.border,
                    },
                  ]}>
                  <View style={styles.msgHeader}>
                    <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.primary }]}>
                      {msg.senderName || (isOrganizer ? 'You' : 'Support Team')}
                    </Text>
                    <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textMuted }]}>
                      {formatDateTime(msg.createdAt)}
                    </Text>
                  </View>
                  <Text style={[TYPOGRAPHY.body, { color: theme.colors.text, marginTop: 4 }]}>
                    {msg.message || msg.body}
                  </Text>
                </View>
              );
            })
          )}

          {!isClosed && (
            <View style={styles.replyBox}>
              <FormInput
                label="Reply to Ticket"
                value={replyText}
                onChangeText={(text) => {
                  setReplyText(text);
                  if (replyError) {
                    setReplyError(null);
                  }
                }}
                placeholder="Write a reply..."
                multiline
                numberOfLines={3}
                error={replyError}
              />
              <PrimaryButton
                title="Send Reply"
                onPress={handleSendReply}
                loading={isSending}
              />
            </View>
          )}
        </>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginTop: SPACING.md,
  },
  msgCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  msgHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  replyBox: {
    marginTop: SPACING.md,
  },
});

export default TicketDetailsScreen;
