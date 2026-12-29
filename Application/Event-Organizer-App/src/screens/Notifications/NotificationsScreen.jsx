import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, CheckCheck } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import FilterChips from '../../components/common/FilterChips';
import ConfirmModal from '../../components/modals/ConfirmModal';
import { useTheme } from '../../context/ThemeContext';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../redux/slices/notificationsSlice';
import { formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Unread', value: 'unread' },
  { label: 'Referrals', value: 'referral' },
  { label: 'Weddings', value: 'wedding' },
  { label: 'Payouts', value: 'payment' },
];

const NotificationsScreen = () => {
  const { theme } = useTheme();
  const dispatch = useDispatch();
  const { items, unreadCount, isLoading, error } = useSelector((state) => state.notifications);
  const [filter, setFilter] = useState('all');
  const [confirmMarkAll, setConfirmMarkAll] = useState(false);

  const loadNotifications = useCallback(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const filteredItems = items.filter((item) => {
    if (filter === 'all') {
      return true;
    }
    if (filter === 'unread') {
      return !item.isRead && !item.readAt;
    }
    const category = String(item.category || item.type || '').toLowerCase();
    return category.includes(filter);
  });

  const handleMarkRead = (item) => {
    const id = item.id || item._id;
    if (!item.isRead && !item.readAt && id) {
      dispatch(markNotificationRead(id));
    }
  };

  const handleMarkAll = () => {
    setConfirmMarkAll(false);
    dispatch(markAllNotificationsRead());
  };

  return (
    <ScreenWrapper scrollable refreshing={isLoading} onRefresh={loadNotifications}>
      <AppHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
        showBack
        rightAction={
          unreadCount > 0 ? (
            <TouchableOpacity
              onPress={() => setConfirmMarkAll(true)}
              style={[styles.markAllBtn, { backgroundColor: theme.colors.primaryLight }]}>
              <CheckCheck size={16} color={theme.colors.primary} />
              <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.primary, marginLeft: 4 }]}>
                Read All
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />

      <View style={styles.filterWrap}>
        <FilterChips options={FILTERS} selected={filter} onSelect={setFilter} />
      </View>

      {isLoading && items.length === 0 ? (
        <LoadingState message="Loading notifications..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadNotifications} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You have no notifications matching this filter."
        />
      ) : (
        filteredItems.map((item) => {
          const id = item.id || item._id;
          const isRead = Boolean(item.isRead || item.readAt);
          return (
            <TouchableOpacity
              key={String(id)}
              onPress={() => handleMarkRead(item)}
              activeOpacity={0.8}
              style={[
                styles.card,
                {
                  backgroundColor: isRead ? theme.colors.surface : theme.colors.primaryLight,
                  borderColor: isRead ? theme.colors.border : theme.colors.primary,
                },
              ]}>
              <View style={styles.cardHeader}>
                <Text
                  numberOfLines={1}
                  style={[TYPOGRAPHY.subtitle, { color: theme.colors.text, flex: 1 }]}>
                  {item.title || 'Update'}
                </Text>
                {!isRead && (
                  <View style={[styles.unreadDot, { backgroundColor: theme.colors.primary }]} />
                )}
              </View>
              <Text style={[TYPOGRAPHY.body, { color: theme.colors.textSecondary, marginTop: 4 }]}>
                {item.message || item.body}
              </Text>
              <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textMuted, marginTop: SPACING.xs }]}>
                {formatDateTime(item.createdAt)}
              </Text>
            </TouchableOpacity>
          );
        })
      )}

      <ConfirmModal
        visible={confirmMarkAll}
        title="Mark All as Read"
        message="Mark all notifications as read?"
        confirmLabel="Mark All Read"
        onConfirm={handleMarkAll}
        onCancel={() => setConfirmMarkAll(false)}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  filterWrap: {
    marginTop: SPACING.md,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: SPACING.sm,
  },
});

export default NotificationsScreen;
