import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  NativeModules,
  PermissionsAndroid,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, CheckSquare, Search, Square, Users } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { familyService } from '../../services/familyService';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const { GiftContactsModule } = NativeModules;

const ContactImportScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [permState, setPermState] = useState('idle'); // idle | granted | denied | never_ask_again
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [chosenPhone, setChosenPhone] = useState({});
  const [chosenEmail, setChosenEmail] = useState({});
  const [step, setStep] = useState('pick'); // pick | review
  const [submitting, setSubmitting] = useState(false);

  const loadDeviceContacts = async () => {
    if (Platform.OS !== 'android' || !GiftContactsModule?.getAllContacts) {
      Alert.alert('Contacts Unavailable', 'Device contact reading is available on Android with contact permission.');
      return;
    }
    setLoading(true);
    try {
      const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CONTACTS, {
        title: 'Import Invitation Recipients',
        message: 'Gift Project needs access to your contacts so you can choose which family & friends to invite. Nothing is uploaded without your confirmation.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      });
      if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
        setPermState('never_ask_again');
        return;
      }
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        setPermState('denied');
        return;
      }
      setPermState('granted');
      const list = await GiftContactsModule.getAllContacts();
      const sorted = Array.isArray(list) ? list : [];
      setContacts(sorted);
      const initPhones = {};
      const initEmails = {};
      for (const c of sorted) {
        if (c.phones?.[0]) initPhones[c.id] = c.phones[0];
        if (c.emails?.[0]) initEmails[c.id] = c.emails[0];
      }
      setChosenPhone(initPhones);
      setChosenEmail(initEmails);
    } catch (e) {
      Alert.alert('Contact Read Error', e?.message || 'Unable to read contacts');
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        (c.displayName || '').toLowerCase().includes(q) ||
        (c.phones || []).some((p) => p.toLowerCase().includes(q)) ||
        (c.emails || []).some((em) => em.toLowerCase().includes(q)),
    );
  }, [contacts, search]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filtered.forEach((c) => next.add(c.id));
      return next;
    });
  };

  const deselectAll = () => setSelectedIds(new Set());

  const selectedContacts = useMemo(
    () => contacts.filter((c) => selectedIds.has(c.id)),
    [contacts, selectedIds],
  );

  const confirmUpload = async () => {
    const payload = selectedContacts
      .map((c) => ({
        displayName: c.displayName,
        phone: chosenPhone[c.id] || c.phones?.[0] || undefined,
        email: chosenEmail[c.id] || c.emails?.[0] || undefined,
        preferredChannel: chosenPhone[c.id] || c.phones?.[0] ? 'whatsapp' : 'email',
      }))
      .filter((c) => c.displayName && (c.phone || c.email));

    if (payload.length === 0) {
      Alert.alert('No Valid Contacts', 'Selected contacts must have at least a phone number or email.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await familyService.importRecipients(payload);
      Alert.alert(
        'Contacts Synchronized',
        `Imported ${res.imported} recipient(s)${res.duplicatesSkipped ? `, ${res.duplicatesSkipped} duplicate(s) skipped` : ''}.`,
      );
      navigation.goBack();
    } catch (err) {
      Alert.alert('Sync Failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader
        title={step === 'review' ? 'Review Selected Contacts' : 'Import from Contacts'}
        subtitle={permState === 'granted' ? `${selectedIds.size} selected` : 'Select recipients to invite'}
        showBack
      />

      {permState === 'idle' && (
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Users size={28} color={theme.colors.primary} />
          <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>Choose Recipients from Your Contacts</Text>
          <Text style={[TYPOGRAPHY.body, { color: theme.colors.textSecondary }]}>
            Only the contacts you explicitly select and confirm will be synced to your event&apos;s recipient list. Your address book is never uploaded automatically.
          </Text>
          <PrimaryButton title="Allow & Load Contacts" onPress={loadDeviceContacts} loading={loading} />
        </View>
      )}

      {(permState === 'denied' || permState === 'never_ask_again') && (
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[TYPOGRAPHY.h3, { color: theme.colors.danger }]}>Contact Permission Required</Text>
          <Text style={[TYPOGRAPHY.body, { color: theme.colors.textSecondary }]}>
            {permState === 'never_ask_again'
              ? 'Contact access was permanently denied. Open App Settings to allow Contacts permission.'
              : 'Please allow Contacts permission to select recipients from your device.'}
          </Text>
          <PrimaryButton
            title={permState === 'never_ask_again' ? 'Open App Settings' : 'Try Again'}
            onPress={() => (permState === 'never_ask_again' ? Linking.openSettings() : loadDeviceContacts())}
          />
        </View>
      )}

      {permState === 'granted' && loading && <ActivityIndicator color={theme.colors.primary} size="large" />}

      {permState === 'granted' && !loading && step === 'pick' && (
        <>
          <View style={[styles.searchBox, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Search size={16} color={theme.colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search contacts by name or phone..."
              placeholderTextColor={theme.colors.textMuted}
              style={[styles.searchInput, { color: theme.colors.text }]}
            />
          </View>

          <View style={styles.bulkBar}>
            <TouchableOpacity onPress={selectAllVisible} style={[styles.smallBtn, { borderColor: theme.colors.border }]}>
              <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 12 }}>Select All ({filtered.length})</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={deselectAll} style={[styles.smallBtn, { borderColor: theme.colors.border }]}>
              <Text style={{ color: theme.colors.textMuted, fontWeight: '700', fontSize: 12 }}>Deselect All</Text>
            </TouchableOpacity>
            <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 12 }}>{selectedIds.size} selected</Text>
          </View>

          {filtered.map((c) => {
            const isSel = selectedIds.has(c.id);
            return (
              <View
                key={c.id}
                style={[styles.contactCard, { backgroundColor: theme.colors.surface, borderColor: isSel ? theme.colors.primary : theme.colors.border }]}
              >
                <TouchableOpacity onPress={() => toggleSelect(c.id)} style={styles.contactRow}>
                  {isSel ? <CheckSquare size={20} color={theme.colors.primary} /> : <Square size={20} color={theme.colors.textMuted} />}
                  <View style={{ flex: 1 }}>
                    <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>{c.displayName}</Text>
                    <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
                      {chosenPhone[c.id] || c.phones?.[0] || 'No phone'}
                      {chosenEmail[c.id] || c.emails?.[0] ? ` • ${chosenEmail[c.id] || c.emails?.[0]}` : ''}
                    </Text>
                  </View>
                </TouchableOpacity>

                {isSel && (c.phones?.length > 1 || c.emails?.length > 1) && (
                  <View style={styles.multiWrap}>
                    {c.phones?.length > 1 &&
                      c.phones.map((ph) => (
                        <TouchableOpacity
                          key={ph}
                          onPress={() => setChosenPhone((p) => ({ ...p, [c.id]: ph }))}
                          style={[
                            styles.pill,
                            { borderColor: chosenPhone[c.id] === ph ? theme.colors.primary : theme.colors.border },
                          ]}
                        >
                          <Text style={{ fontSize: 11, color: theme.colors.text }}>{ph}</Text>
                        </TouchableOpacity>
                      ))}
                    {c.emails?.length > 1 &&
                      c.emails.map((em) => (
                        <TouchableOpacity
                          key={em}
                          onPress={() => setChosenEmail((p) => ({ ...p, [c.id]: em }))}
                          style={[
                            styles.pill,
                            { borderColor: chosenEmail[c.id] === em ? theme.colors.primary : theme.colors.border },
                          ]}
                        >
                          <Text style={{ fontSize: 11, color: theme.colors.text }}>{em}</Text>
                        </TouchableOpacity>
                      ))}
                  </View>
                )}
              </View>
            );
          })}

          {selectedIds.size > 0 && (
            <PrimaryButton title={`Review ${selectedIds.size} Selected Contacts`} onPress={() => setStep('review')} />
          )}
        </>
      )}

      {permState === 'granted' && step === 'review' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>Confirm {selectedContacts.length} Recipients</Text>
            {selectedContacts.map((c) => (
              <View key={c.id} style={styles.reviewRow}>
                <Check size={16} color={theme.colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 13 }}>{c.displayName}</Text>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                    {chosenPhone[c.id] || c.phones?.[0] || 'No phone'} • {chosenEmail[c.id] || c.emails?.[0] || 'No email'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
          <PrimaryButton title="Confirm & Sync Selected Contacts" onPress={confirmUpload} loading={submitting} />
          <TouchableOpacity onPress={() => setStep('pick')} style={{ alignItems: 'center', paddingVertical: 10 }}>
            <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 13 }}>Back to Selection</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg, gap: 10 },
  searchBox: { flexDirection: 'row', alignItems: 'center', borderRadius: RADIUS.md, borderWidth: 1, paddingHorizontal: 12, height: 46, gap: 8 },
  searchInput: { flex: 1, fontSize: 14 },
  bulkBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  smallBtn: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 10, paddingVertical: 6 },
  contactCard: { borderRadius: RADIUS.md, borderWidth: 1, padding: 12, gap: 8 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  multiWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingLeft: 30 },
  pill: { borderWidth: 1, borderRadius: RADIUS.full, paddingHorizontal: 10, paddingVertical: 4 },
  reviewRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
});

export default ContactImportScreen;
