import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';
import { DatePickerField, EventCard, FormError, FormInput, PincodeInput, ScreenWrapper, TimePickerField } from '../components/ui';
import { validateDateYYYYMMDD, validatePincode } from '../utils/validation';

export function RegisterEventScreen({ navigation }) {
  const { theme } = useTheme();
  const [step, setStep] = useState(1);
  const [eventTypes, setEventTypes] = useState([]);
  const [form, setForm] = useState({
    eventTypeCode: 'wedding',
    eventName: 'Wedding Ceremony',
    familySide: 'bride',
    brideName: '',
    groomName: '',
    honoreeName: '',
    familyHeadName: '',
    weddingDate: '',
    weddingTime: '10:00 AM',
    venue: '',
    address: '',
    district: '',
    state: 'Tamil Nadu',
    pincode: '',
    referralCodeUsed: '',
    greetingMessage: 'We cordially invite you and your family to celebrate with us.',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    userApi.getEventTypes().then((types) => {
      if (Array.isArray(types) && types.length > 0) {
        setEventTypes(types);
        setForm((f) => ({ ...f, eventTypeCode: types[0].code, eventName: types[0].name }));
      }
    }).catch(() => {});
  }, []);

  const selectedType = eventTypes.find((t) => t.code === form.eventTypeCode);
  const isDual = (selectedType?.structure || (form.eventTypeCode === 'wedding' ? 'dual' : 'single')) === 'dual';

  const onSubmit = async () => {
    setBusy(true);
    setError('');
    try {
      await userApi.registerEvent({
        ...form,
        greetingConfig: { message: form.greetingMessage },
      });
      navigation.replace('MyEventHistory');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to register event');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenWrapper
      title={`Become an Event Owner (${step}/3)`}
      headerVariant="light"
      onBack={() => (step > 1 ? setStep((s) => s - 1) : navigation.goBack())}
      keyboardAware
      bottomSafeArea
    >
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Uses your permanent Gift Project identity. Once approved, Family management permissions activate automatically.
        </Text>
        {!!error && <Text style={[styles.error, { backgroundColor: theme.colors.dangerBg, color: theme.colors.danger }]}>{error}</Text>}

        {step === 1 && (
          <>
            <Text style={[styles.title, { color: theme.colors.text }]}>Step 1: Event Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(eventTypes.length > 0 ? eventTypes : [{ code: 'wedding', name: 'Wedding', structure: 'dual' }]).map((et) => {
                const active = form.eventTypeCode === et.code;
                return (
                  <TouchableOpacity
                    key={et.code}
                    onPress={() => setForm((p) => ({ ...p, eventTypeCode: et.code, eventName: et.name }))}
                    style={[
                      styles.tabBtn,
                      {
                        flex: 0,
                        paddingHorizontal: 12,
                        borderColor: active ? theme.colors.primary : theme.colors.border,
                        backgroundColor: active ? theme.colors.primary : theme.colors.background,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#fff' : theme.colors.text, fontSize: 12, fontWeight: '700' }}>{et.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              value={form.eventName}
              onChangeText={(v) => setForm((p) => ({ ...p, eventName: v }))}
              placeholder="Event Title *"
              placeholderTextColor={theme.colors.placeholder}
              style={[styles.input, { color: theme.colors.text, borderColor: theme.colors.inputBorder, backgroundColor: theme.colors.inputBg }]}
            />
            <TouchableOpacity style={[styles.btn, { backgroundColor: theme.colors.primary }]} onPress={() => setStep(2)}>
              <Text style={styles.btnText}>Next: Family Info</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={[styles.title, { color: theme.colors.text }]}>Step 2: {isDual ? 'Bride & Groom' : 'Host Family'}</Text>
            {isDual && (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {[
                  { key: 'bride', label: 'Bride Family' },
                  { key: 'groom', label: 'Groom Family' },
                ].map((opt) => {
                  const selected = form.familySide === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setForm((p) => ({ ...p, familySide: opt.key }))}
                      style={{
                        flex: 1,
                        paddingVertical: 11,
                        borderRadius: 12,
                        borderWidth: 1.5,
                        borderColor: selected ? theme.colors.primary : theme.colors.border,
                        backgroundColor: selected ? '#F6E4E8' : theme.colors.surface,
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ color: selected ? theme.colors.primary : theme.colors.text, fontWeight: '700', fontSize: 13 }}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
            {(isDual
              ? [
                  ['brideName', 'Bride Name *'],
                  ['groomName', 'Groom Name *'],
                  ['familyHeadName', 'Inviting Family Head'],
                ]
              : [
                  ['honoreeName', 'Honoree Name *'],
                  ['familyHeadName', 'Host Family Head'],
                ]
            ).map(([k, label]) => (
              <TextInput
                key={k}
                value={form[k]}
                onChangeText={(v) => setForm((p) => ({ ...p, [k]: v }))}
                placeholder={label}
                placeholderTextColor={theme.colors.placeholder}
                style={[styles.input, { color: theme.colors.text, borderColor: theme.colors.inputBorder, backgroundColor: theme.colors.inputBg }]}
              />
            ))}
            <TouchableOpacity style={[styles.btn, { backgroundColor: theme.colors.primary }]} onPress={() => setStep(3)}>
              <Text style={styles.btnText}>Next: Date &amp; Venue</Text>
            </TouchableOpacity>
          </>
        )}

        {step === 3 && (
          <>
            <Text style={[styles.title, { color: theme.colors.text }]}>Step 3: Date, Venue &amp; Submit</Text>
            <DatePickerField label="Event Date" required value={form.weddingDate} onChange={(v) => setForm((p) => ({ ...p, weddingDate: v }))} />
            <TimePickerField label="Event Time" required value={form.weddingTime} onChange={(v) => setForm((p) => ({ ...p, weddingTime: v }))} />
            <FormInput label="Venue *" value={form.venue} onChangeText={(v) => setForm((p) => ({ ...p, venue: v }))} placeholder="Venue name" />
            <FormInput label="Address *" value={form.address} onChangeText={(v) => setForm((p) => ({ ...p, address: v }))} placeholder="Street / Area" />
            <FormInput label="District *" value={form.district} onChangeText={(v) => setForm((p) => ({ ...p, district: v }))} placeholder="District" />
            <FormInput label="State *" value={form.state} onChangeText={(v) => setForm((p) => ({ ...p, state: v }))} placeholder="State" />
            <PincodeInput label="Pincode *" value={form.pincode} onChangeText={(v) => setForm((p) => ({ ...p, pincode: v }))} placeholder="6-digit PIN code" />
            <FormInput label="Organizer Referral Code (optional)" value={form.referralCodeUsed} onChangeText={(v) => setForm((p) => ({ ...p, referralCodeUsed: v }))} placeholder="Referral code" autoCapitalize="characters" />
            <FormInput label="Family Greeting" value={form.greetingMessage} onChangeText={(v) => setForm((p) => ({ ...p, greetingMessage: v }))} placeholder="Greeting message" />
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: theme.colors.primary, opacity: busy ? 0.6 : 1 }]}
              onPress={() => {
                const dErr = validateDateYYYYMMDD(form.weddingDate, true);
                const pErr = validatePincode(form.pincode, true);
                if (dErr || pErr) {
                  setError(dErr || pErr);
                  return;
                }
                onSubmit();
              }}
              disabled={busy}
            >
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Submit for Approval</Text>}
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScreenWrapper>
  );
}

export function MyEventHistoryScreen({ navigation }) {
  const { theme } = useTheme();
  const [data, setData] = useState({});
  const [tab, setTab] = useState('upcoming');
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    userApi.getMyEvents().then(setData).catch((err) => setError(err?.response?.data?.message || 'Unable to load events'));
  };

  useEffect(() => {
    load();
  }, []);

  const list = data?.[tab] || [];

  return (
    <ScreenWrapper
      title="My Event History"
      headerVariant="light"
      onBack={() => navigation.goBack()}
      bottomSafeArea
    >
      <TouchableOpacity style={[styles.btn, { backgroundColor: theme.colors.primary }]} onPress={() => navigation.navigate('RegisterEvent')}>
        <Text style={styles.btnText}>+ Register New Event</Text>
      </TouchableOpacity>
      <View style={styles.tabs}>
        {['upcoming', 'pending', 'completed', 'cancelled'].map((k) => (
          <TouchableOpacity
            key={k}
            onPress={() => setTab(k)}
            style={[styles.tabBtn, { borderColor: theme.colors.border }, tab === k && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }]}
          >
            <Text style={{ color: tab === k ? '#fff' : theme.colors.text, fontSize: 11, fontWeight: '700' }}>
              {k.toUpperCase()} ({(data?.[k] || []).length})
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {!!error && <Text style={[styles.error, { backgroundColor: theme.colors.dangerBg, color: theme.colors.danger }]}>{error}</Text>}
      {list.map((ev) => (
        <View key={ev._id} style={{ gap: 6 }}>
          <EventCard
            event={ev}
            onPress={() => ev.weddingCode && navigation.navigate('EventDetail', { slug: ev.weddingCode })}
          />
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12, paddingHorizontal: 4 }}>
            Confirmed Moi: ₹{Number(ev.summary?.totalConfirmedMoi || 0).toLocaleString('en-IN')} • Settlement: {ev.settlementStatus || 'pending'}
          </Text>
        </View>
      ))}
    </ScreenWrapper>
  );
}

export function GiftsReceivedScreen({ navigation }) {
  const { theme } = useTheme();
  const [data, setData] = useState({ items: [], summary: {} });
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    userApi.getGiftsReceived().then(setData).catch((err) => setError(err?.response?.data?.message || 'Unable to load gifts received'));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <ScreenWrapper
      title="Gifts Received"
      headerVariant="light"
      onBack={() => navigation.goBack()}
      bottomSafeArea
    >
      {!!error && (
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={{ color: theme.colors.danger, fontWeight: '700' }}>{error}</Text>
          <TouchableOpacity style={[styles.btn, { backgroundColor: theme.colors.primary }]} onPress={load}>
            <Text style={styles.btnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Confirmed Monetary Received</Text>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          ₹{Number(data.summary?.netConfirmedMonetary || 0).toLocaleString('en-IN')}
        </Text>
      </View>
      {(data.items || []).map((item) => (
        <View key={item._id} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={{ color: theme.colors.text, fontWeight: '700' }}>
            {item.counterpartyName || 'Contributor'} — ₹{Number(item.amount || 0).toLocaleString('en-IN')}
          </Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            {item.transactionId} • {item.category} • {item.status}
          </Text>
        </View>
      ))}
    </ScreenWrapper>
  );
}

export function GiftRelationshipsScreen({ navigation }) {
  const { theme } = useTheme();
  const [families, setFamilies] = useState([]);
  const [persons, setPersons] = useState([]);
  const [mode, setMode] = useState('families');
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    Promise.all([userApi.getFamilyRelationships(), userApi.getPersonRelationships()])
      .then(([f, p]) => {
        setFamilies(f || []);
        setPersons(p || []);
      })
      .catch((err) => setError(err?.response?.data?.message || 'Unable to load gift relationships'));
  };

  useEffect(() => {
    load();
  }, []);

  const list = mode === 'families' ? families : persons;

  return (
    <ScreenWrapper
      title="Gift Relationships"
      headerVariant="light"
      onBack={() => navigation.goBack()}
      bottomSafeArea
    >
      <View style={styles.tabs}>
        <TouchableOpacity
          onPress={() => setMode('families')}
          style={[styles.tabBtn, { borderColor: theme.colors.border }, mode === 'families' && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }]}
        >
          <Text style={{ color: mode === 'families' ? '#fff' : theme.colors.text, fontWeight: '700', fontSize: 12 }}>
            Family-wise
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMode('persons')}
          style={[styles.tabBtn, { borderColor: theme.colors.border }, mode === 'persons' && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }]}
        >
          <Text style={{ color: mode === 'persons' ? '#fff' : theme.colors.text, fontWeight: '700', fontSize: 12 }}>
            Person-wise
          </Text>
        </TouchableOpacity>
      </View>
      {!!error && <Text style={[styles.error, { backgroundColor: theme.colors.dangerBg, color: theme.colors.danger }]}>{error}</Text>}
      {list.map((row) => (
        <View key={row.familyId || row.personUserId} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>{row.familyName || row.personName}</Text>
          <Text style={{ color: theme.colors.primary, fontSize: 13, fontWeight: '700' }}>
            Given: ₹{Number(row.totalGivenMonetary || 0).toLocaleString('en-IN')} ({row.givenCount || 0})
          </Text>
          <Text style={{ color: theme.colors.success, fontSize: 13, fontWeight: '700' }}>
            Received: ₹{Number(row.totalReceivedMonetary || 0).toLocaleString('en-IN')} ({row.receivedCount || 0})
          </Text>
        </View>
      ))}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  title: { fontSize: 17, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, fontSize: 14 },
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  error: { padding: 10, borderRadius: 10, fontSize: 12 },
  tabs: { flexDirection: 'row', gap: 8 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', borderWidth: 1 },
});
