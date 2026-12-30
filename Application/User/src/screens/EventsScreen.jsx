import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';
import { EventCard, ScreenWrapper } from '../components/ui';

export default function EventsScreen({ navigation }) {
  const { isAuthenticated } = useAuth();
  const { theme, t } = useTheme();
  const [data, setData] = useState({ events: [], completedEvents: [], cancelledEvents: [], qrs: [] });
  const [tab, setTab] = useState('upcoming');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError('');
    try {
      const res = await userApi.getEvents();
      setData(res);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to sync events from server');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!isAuthenticated) {
    return (
      <ScreenWrapper title={t('events')} headerVariant="light" scrollable={false} contentContainerStyle={styles.center}>
        <Text style={{ color: theme.colors.text, marginBottom: 12, textAlign: 'center' }}>
          Sign in to view your upcoming events &amp; invitations.
        </Text>
        <TouchableOpacity style={[styles.btn, { backgroundColor: theme.colors.primary }]} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.btnText}>{t('login')}</Text>
        </TouchableOpacity>
      </ScreenWrapper>
    );
  }

  const qrMap = new Map();
  for (const q of data?.qrs || []) {
    if (!qrMap.has(String(q.weddingId))) qrMap.set(String(q.weddingId), q.publicSlug);
  }

  const list =
    tab === 'completed'
      ? data?.completedEvents || []
      : tab === 'cancelled'
        ? data?.cancelledEvents || []
        : data?.events || [];

  return (
    <ScreenWrapper
      title={t('events')}
      subtitle="Chronological Invitations & Events"
      headerVariant="light"
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <View style={styles.tabs}>
        {['upcoming', 'completed', 'cancelled'].map((key) => (
          <TouchableOpacity
            key={key}
            onPress={() => setTab(key)}
            style={[
              styles.tabBtn,
              { borderColor: theme.colors.border },
              tab === key && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
            ]}
          >
            <Text style={{ color: tab === key ? '#fff' : theme.colors.text, fontSize: 12, fontWeight: '700' }}>
              {t(key)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? (
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text style={{ color: '#b91c1c', fontWeight: '700' }}>{error}</Text>
          <TouchableOpacity style={[styles.btn, { backgroundColor: theme.colors.primary, marginTop: 8, alignSelf: 'flex-start' }]} onPress={load}>
            <Text style={styles.btnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : list.length === 0 ? (
        <Text style={{ color: theme.colors.textMuted, textAlign: 'center', marginTop: 24 }}>No {tab} events found.</Text>
      ) : (
        list.map((ev) => {
          const slug = qrMap.get(String(ev._id)) || ev.weddingCode;
          return (
            <EventCard
              key={ev._id}
              event={ev}
              onPress={() => slug && navigation.navigate('EventDetail', { slug })}
            />
          );
        })
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 28, gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  btn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  btnText: { color: '#fff', fontWeight: '700' },
  tabs: { flexDirection: 'row', gap: 8 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#cbd5e1' },
  card: { borderRadius: 16, padding: 16, gap: 4 },
  title: { fontSize: 17, fontWeight: '800' },
});
