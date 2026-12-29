import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, CreditCard, Wallet } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import DetailRow from '../../components/common/DetailRow';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useNetwork } from '../../context/NetworkContext';
import { collectorService } from '../../services/collectorService';
import { COLLECTOR_ROUTES } from '../../constants/routes';
import { extractApiError } from '../../utils/errorHandler';
import { validatePositiveAmount } from '../../utils/validators';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const QUICK_AMOUNTS = [501, 1001, 2001, 5001];
const PAYMENT_METHODS = [
  { label: 'Cash', value: 'cash', icon: Wallet },
  { label: 'UPI / Digital', value: 'upi', icon: CreditCard },
];

const CollectionEntryScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const { isConnected } = useNetwork();
  const verifiedCard = route?.params?.verifiedCard || {};
  const qrToken = route?.params?.qrToken || verifiedCard?.qrToken;

  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  // Unique idempotency key per entry session to prevent duplicate transactions
  const idempotencyKey = useMemo(
    () => `moi-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    [],
  );

  const handleSubmit = async () => {
    const amountErr = validatePositiveAmount(amount, 'Collection amount');
    if (amountErr) {
      setApiError(amountErr);
      return;
    }
    if (paymentMethod !== 'cash' && !reference.trim()) {
      setApiError('Transaction reference is required for digital payments.');
      return;
    }
    if (!isConnected) {
      Alert.alert(
        'Offline',
        'Final Moi submission is disabled while offline to prevent duplicate financial records.',
      );
      return;
    }

    setSubmitting(true);
    setApiError(null);
    try {
      const result = await collectorService.submitCollection(
        {
          qrToken,
          cardId: verifiedCard.cardId || verifiedCard.id || verifiedCard._id,
          guestId: verifiedCard.guestId,
          amount: Number(amount),
          paymentMethod,
          transactionReference: reference.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        idempotencyKey,
      );
      navigation.replace(COLLECTOR_ROUTES.COLLECTION_CONFIRMATION, {
        transaction: result,
        guestName: verifiedCard.guestName,
      });
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Record Moi Collection" subtitle="Verified guest & card" showBack />

      {Boolean(apiError) && <ErrorState compact message={apiError} />}

      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Guest Name" value={verifiedCard.guestName || 'Verified Guest'} />
        <DetailRow label="Card ID / Serial" value={verifiedCard.serialNumber || verifiedCard.cardCode || qrToken} />
        <DetailRow label="Family Side" value={verifiedCard.familySide || 'Authorized'} isLast />
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <Text style={[TYPOGRAPHY.captionMedium, styles.label, { color: theme.colors.text }]}>
          Quick Amount (₹)
        </Text>
        <View style={styles.quickRow}>
          {QUICK_AMOUNTS.map((val) => (
            <TouchableOpacity
              key={val}
              onPress={() => setAmount(String(val))}
              style={[
                styles.quickChip,
                {
                  backgroundColor:
                    amount === String(val) ? theme.colors.primary : theme.colors.surfaceAlt,
                  borderColor:
                    amount === String(val) ? theme.colors.primary : theme.colors.border,
                },
              ]}>
              <Text
                style={[
                  TYPOGRAPHY.captionMedium,
                  { color: amount === String(val) ? theme.colors.white : theme.colors.text },
                ]}>
                ₹{val}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <FormInput
          label="Collection Amount (₹) *"
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="Enter amount"
        />

        <Text style={[TYPOGRAPHY.captionMedium, styles.label, { color: theme.colors.text }]}>
          Payment Method
        </Text>
        <View style={styles.methodRow}>
          {PAYMENT_METHODS.map((m) => {
            const Icon = m.icon;
            const active = paymentMethod === m.value;
            return (
              <TouchableOpacity
                key={m.value}
                onPress={() => setPaymentMethod(m.value)}
                style={[
                  styles.methodBtn,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.surfaceAlt,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}>
                <Icon size={16} color={active ? theme.colors.white : theme.colors.text} />
                <Text
                  style={[
                    TYPOGRAPHY.captionMedium,
                    styles.methodText,
                    { color: active ? theme.colors.white : theme.colors.text },
                  ]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {paymentMethod !== 'cash' && (
          <FormInput
            label="UPI / Transaction Reference *"
            value={reference}
            onChangeText={setReference}
            placeholder="Enter UPI / bank reference ID"
            autoCapitalize="none"
          />
        )}

        <FormInput
          label="Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Any remarks"
        />

        <PrimaryButton
          title="Confirm & Submit Moi"
          icon={<CheckCircle2 size={18} color={theme.colors.white} />}
          onPress={handleSubmit}
          loading={submitting}
          disabled={!isConnected}
        />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  label: {
    marginBottom: SPACING.sm,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  quickChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  methodRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  methodBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  methodText: {
    marginLeft: 6,
  },
});

export default CollectionEntryScreen;
