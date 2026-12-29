import React, { useEffect } from 'react';
import { StyleSheet, TouchableOpacity, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, CheckCheck } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ListItemCard from '../../components/cards/ListItemCard';
import { useTheme } from '../../context/ThemeContext';
import { fetchNotifications } from '../../store/slices/notificationsSlice';
import { notificationService } from '../../services/notificationService';
import { formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const NotificationsScreen = () => {
  const { theme } = useTheme();
  const dispatch = useDispatch();
  const { items, isLoading, error } = useSelector((state) => state.notifications);

  useEffect(() => {
    dispatch(fetchNotifications({ limit: 50 }));
  }, [dispatch]);

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      dispatch(fetchNotifications({ limit: 50 }));
    } catch {
      // Ignore if backend endpoint unavailable
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      dispatch(fetchNotifications({ limit: 50 }));
    } catch {
      // Ignore
    }
  };

  return (
    <ScreenWrapper
      scrollable
      refreshing={isLoading}
      onRefresh={() => dispatch(fetchNotifications({ limit: 50 }))}>
      <AppHeader
        title="Notifications"
        subtitle="Wedding, Moi & security alerts"
        showBack
        rightAction={
          items.length > 0 ? (
            <TouchableOpacity
              onPress={handleMarkAllRead}
              style={[styles.markBtn, { backgroundColor: theme.colors.primarySoft }]}>
              <CheckCheck size={16} color={theme.colors.primary} />
              <Text style={[TYPOGRAPHY.captionMedium, styles.markLabel, { color: theme.colors.primary }]}>
                Read All
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />

      {Boolean(error) && (
        <ErrorState compact message={error} onRetry={() => dispatch(fetchNotifications({ limit: 50 }))} />
      )}

      {isLoading && items.length === 0 ? (
        <LoadingState message="Loading notifications..." />
      ) : items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="Alerts for Moi collections, QR scans, RSVP updates, and assignments will appear here."
          />
        </View>
      ) : (
        items.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={Bell}
              title={item.title || 'Notification'}
              subtitle={item.message || item.body}
              metaLeft={formatDateTime(item.createdAt)}
              status={item.isRead ? 'read' : 'unread'}
              onPress={() => handleMarkRead(id)}
              showChevron={false}
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  markBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
  },
  markLabel: {
    marginLeft: 4,
  },
  emptyWrap: {
    flex: 1,
  },
});

export default NotificationsScreen;
