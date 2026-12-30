import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';
import { ScreenWrapper } from '../components/ui';

export default function NotificationsScreen({ navigation }) {
  const { theme } = useTheme();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.getNotifications();
      setItems(res || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScreenWrapper
      title="Notifications"
      headerVariant="light"
      onBack={() => navigation.goBack()}
      bottomSafeArea
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <TouchableOpacity
        onPress={async () => {
          await userApi.markAllNotificationsRead();
          load();
        }}
        style={{ alignSelf: 'flex-end' }}
      >
        <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 12 }}>Mark all read</Text>
      </TouchableOpacity>

      {error ? (
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={{ color: theme.colors.danger, fontWeight: '700' }}>{error}</Text>
          <TouchableOpacity onPress={load}>
            <Text style={{ color: theme.colors.primary, fontWeight: '700', marginTop: 4 }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <Text style={{ color: theme.colors.textSecondary, textAlign: 'center', marginTop: 24 }}>No notifications yet.</Text>
      ) : (
        items.map((n) => (
          <View
            key={n._id}
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: n.isRead ? theme.colors.border : theme.colors.primary,
              },
            ]}
          >
            <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 14 }}>{n.title}</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{n.message}</Text>
            {!n.isRead && (
              <TouchableOpacity
                onPress={async () => {
                  await userApi.markNotificationRead(n._id);
                  load();
                }}
              >
                <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700', marginTop: 4 }}>Mark read</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 4 },
});
