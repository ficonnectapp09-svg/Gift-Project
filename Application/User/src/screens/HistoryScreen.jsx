import React, { useCallback, useState } from 'react';
import { Modal, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Search } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';
import {
  EmptyState,
  ErrorState,
  FormInput,
  PrimaryButton,
  ScreenWrapper,
  SecondaryButton,
  TransactionCard,
} from '../components/ui';

export default function HistoryScreen({ navigation }) {
  const { isAuthenticated } = useAuth();
  const { theme, t } = useTheme();
  const [tab, setTab] = useState('given');
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState('');
  const [given, setGiven] = useState([]);
  const [received, setReceived] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [summary, setSummary] = useState({});
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError('');
    try {
      const [gRes, rRes, mRes] = await Promise.all([
        userApi.getContributions(search ? { search } : undefined),
        userApi.getGiftsReceived(search ? { search } : undefined),
        userApi.getMyEvents(),
      ]);
      setGiven(gRes.contributions || []);
      setSummary(gRes.summary || {});
      setReceived(rRes.items || []);
      setMyEvents(mRes.all || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to sync gift history from server');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, search]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!isAuthenticated) {
    return (
      <ScreenWrapper title="Gift History" headerVariant="light" scrollable={false} contentContainerStyle={styles.center}>
        <EmptyState
          title="Sign In for Lifetime Gift History"
          subtitle="Access your permanent Gifts Given, Gifts Received, Family-wise Relationships, and Digital Receipts."
          actionLabel={t('login')}
          onAction={() => navigation.navigate('Login')}
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper
      title="Gift History"
      headerVariant="light"
      rightElement={
        <TouchableOpacity onPress={() => setShowSearch((v) => !v)} style={styles.iconBtn}>
          <Search color={theme.colors.text} size={20} />
        </TouchableOpacity>
      }
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >

      {showSearch && (
        <FormInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by person, family, or event..."
        />
      )}

      {/* 3 Primary Tabs: Given | Received | My Events */}
      <View style={[styles.tabRow, { backgroundColor: theme.colors.surfaceAlt }]}>
        {[
          ['given', 'Given'],
          ['received', 'Received'],
          ['events', 'My Events'],
        ].map(([key, label]) => {
          const active = tab === key;
          return (
            <TouchableOpacity
              key={key}
              onPress={() => setTab(key)}
              style={[styles.tabBtn, active && { backgroundColor: theme.colors.primary }]}
            >
              <Text style={{ color: active ? '#FFFFFF' : theme.colors.text, fontSize: 12, fontWeight: '700' }}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.linkRow}>
        <SecondaryButton title="Gift Relationships" onPress={() => navigation.navigate('GiftRelationships')} style={{ flex: 1, height: 42 }} />
        <SecondaryButton title="My Events" onPress={() => navigation.navigate('MyEventHistory')} style={{ flex: 1, height: 42 }} />
      </View>

      {!!error && <ErrorState message={error} onRetry={load} />}

      {tab === 'given' && (
        <>
          <View style={[styles.summaryStrip, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Confirmed Monetary Given</Text>
            <Text style={{ color: theme.colors.primary, fontSize: 20, fontWeight: '800' }}>
              ₹{Number(summary.netConfirmedMonetary || 0).toLocaleString('en-IN')}
            </Text>
          </View>
          {given.length === 0 ? (
            <EmptyState title="No gifts given yet" subtitle="Your verified contributions will appear here permanently." />
          ) : (
            given.map((tx) => {
              const ev = tx.event;
              const evTitle = ev?.brideName && ev?.groomName ? `${ev.brideName} & ${ev.groomName}` : ev?.honoreeName || ev?.eventName || 'Event';
              return (
                <TransactionCard
                  key={tx._id}
                  title={tx.familyName || evTitle}
                  subtitle={`${evTitle} • ${tx.category}`}
                  amountText={tx.isPhysicalGift ? tx.giftDetails : `₹${Number(tx.amount || 0).toLocaleString('en-IN')}`}
                  dateText={new Date(tx.transactedAt).toLocaleDateString('en-IN')}
                  status={tx.status}
                  onPress={async () => {
                    try {
                      setReceipt(await userApi.getReceipt(tx._id));
                    } catch {
                      setError('Unable to load receipt');
                    }
                  }}
                />
              );
            })
          )}
        </>
      )}

      {tab === 'received' &&
        (received.length === 0 ? (
          <EmptyState title="No gifts received yet" subtitle="Gifts received across events you own or manage will appear here." />
        ) : (
          received.map((item) => (
            <TransactionCard
              key={item._id}
              title={item.counterpartyName || 'Contributor'}
              subtitle={`${item.category} • ${item.paymentMethod}`}
              amountText={item.isPhysicalGift ? item.giftDetails : `₹${Number(item.amount || 0).toLocaleString('en-IN')}`}
              dateText={new Date(item.transactedAt).toLocaleDateString('en-IN')}
              status={item.status}
            />
          ))
        ))}

      {tab === 'events' &&
        (myEvents.length === 0 ? (
          <EmptyState
            title="No owned events yet"
            subtitle="Register a family event to manage invitations and collections."
            actionLabel="Register New Event"
            onAction={() => navigation.navigate('RegisterEvent')}
          />
        ) : (
          myEvents.map((ev) => (
            <TransactionCard
              key={ev._id}
              title={ev.brideName && ev.groomName ? `${ev.brideName} & ${ev.groomName}` : ev.honoreeName || ev.eventName}
              subtitle={`${ev.weddingCode} • ${ev.venue}`}
              amountText={`₹${Number(ev.summary?.totalConfirmedMoi || 0).toLocaleString('en-IN')}`}
              dateText={new Date(ev.weddingDate).toLocaleDateString('en-IN')}
              status={ev.status}
              onPress={() => navigation.navigate('MyEventHistory')}
            />
          ))
        ))}

      <Modal visible={Boolean(receipt)} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={{ color: theme.colors.text, fontSize: 17, fontWeight: '800' }}>
              Receipt: {receipt?.receiptNumber}
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>Amount: ₹{receipt?.amount}</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>Family: {receipt?.familyName || receipt?.familySide}</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>Status: {receipt?.status}</Text>
            <PrimaryButton title="Close" onPress={() => setReceipt(null)} style={{ marginTop: 8 }} />
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 28, gap: 16 },
  center: { flex: 1, justifyContent: 'center', padding: 20 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: 18, fontWeight: '800' },
  iconBtn: { padding: 6 },
  tabRow: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  linkRow: { flexDirection: 'row', gap: 10 },
  summaryStrip: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 2 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 20, gap: 8 },
});
