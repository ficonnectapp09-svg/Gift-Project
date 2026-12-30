import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, CheckCircle2, Coins, Download, Gift, HeartHandshake, Lock, Plane, Receipt, X, XCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RazorpayCheckout from 'react-native-razorpay';
import Svg, { Line } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';
import {
  AmountInput,
  AppHeader,
  FormInput,
  GiftCategoryCard,
  GiftPlanCard,
  KeyboardAwareScreen,
  PaymentSummary,
  PrimaryButton,
  SecondaryButton,
} from '../components/ui';

export function SendGiftScreen({ route, navigation }) {
  const { slug, data } = route.params || {};
  const { user } = useAuth();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  const [kind, setKind] = useState('money_moi');
  const [metalType, setMetalType] = useState('gold');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [amount, setAmount] = useState('5000');
  const [contributorName, setContributorName] = useState(user?.name || '');
  const [contributorPhone, setContributorPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [validationMsg, setValidationMsg] = useState('');

  useEffect(() => {
    if (user) {
      setContributorName((p) => p || user.name || '');
      setContributorPhone((p) => p || user.phone || '');
    }
  }, [user]);

  const giftPlans = data?.giftPlans || [];
  const travelPlans = data?.travelPlans || [];
  const numericAmount = Number(amount);
  const cleanPhone = contributorPhone.replace(/\D/g, '');
  const needsPlan =
    (kind === 'product_gift' && giftPlans.length > 0 && !selectedPlanId) ||
    (kind === 'travel_gift' && travelPlans.length > 0 && !selectedPlanId);

  const getValidationError = () => {
    if (user?.isDemo) return 'Demo accounts cannot initiate live payments. Sign in with a real account to pay.';
    if (needsPlan) return 'Please select a gift or travel plan below.';
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return 'Please enter a valid positive INR amount.';
    if (contributorName.trim().length < 2) return 'Please enter your full name (at least 2 characters).';
    if (cleanPhone.length < 7 || cleanPhone.length > 15) return 'Please enter a valid mobile number (7–15 digits).';
    return null;
  };

  const handleProceed = () => {
    const err = getValidationError();
    if (err) {
      setValidationMsg(err);
      return;
    }
    setValidationMsg('');
    navigation.navigate('ReviewAndPay', {
      slug,
      data,
      checkout: {
        contributionType: kind,
        metalType: kind === 'gold_gift' ? metalType : undefined,
        targetRecordId: selectedPlanId || undefined,
        amount: numericAmount,
        contributorName: contributorName.trim(),
        contributorPhone: contributorPhone.trim(),
        notes: notes.trim() || undefined,
      },
    });
  };

  const categories = [
    { id: 'money_moi', label: 'Money Moi', Icon: HeartHandshake },
    { id: 'product_gift', label: 'Product Gift', Icon: Gift },
    { id: 'gold_gift', label: 'Gold Gift', Icon: Coins },
    { id: 'travel_gift', label: 'Travel Gift', Icon: Plane },
  ];

  return (
    <KeyboardAwareScreen title="Send a Gift / Pay Moi" headerVariant="light" onBack={() => navigation.goBack()} contentContainerStyle={styles.container}>
        {user?.isDemo && (
          <View style={{ backgroundColor: theme.colors.warningBg, padding: 12, borderRadius: 12 }}>
            <Text style={{ color: theme.colors.warningText, fontSize: 12, fontWeight: '700' }}>
              Demo Login active: live payments are disabled in Demo mode.
            </Text>
          </View>
        )}

        <View style={styles.catGrid}>
          {categories.map((c) => {
            const selected = kind === c.id;
            return (
              <GiftCategoryCard
                key={c.id}
                label={c.label}
                selected={selected}
                icon={<c.Icon color={selected ? '#E8C981' : theme.colors.primary} size={24} />}
                onPress={() => {
                  setKind(c.id);
                  setSelectedPlanId('');
                }}
              />
            );
          })}
        </View>

        {kind === 'product_gift' && giftPlans.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '700' }}>Select Gift Plan</Text>
            {giftPlans.map((g) => {
              const rem = Math.max(0, (g.targetAmount || 0) - (g.confirmedAmount || 0));
              return (
                <GiftPlanCard
                  key={g._id}
                  title={g.productId?.name || g.registryCode}
                  target={g.targetAmount}
                  remaining={rem}
                  selected={selectedPlanId === g._id}
                  onPress={() => {
                    setSelectedPlanId(g._id);
                    if (rem > 0) setAmount(String(rem));
                  }}
                />
              );
            })}
          </View>
        )}

        {kind === 'travel_gift' && travelPlans.length > 0 && (
          <View style={{ gap: 8 }}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '700' }}>Select Travel Goal</Text>
            {travelPlans.map((tp) => {
              const rem = Math.max(0, (tp.targetAmount || 0) - (tp.confirmedEligibleAmount || 0));
              return (
                <GiftPlanCard
                  key={tp._id}
                  title={tp.title}
                  subtitle={tp.destination}
                  target={tp.targetAmount}
                  remaining={rem}
                  selected={selectedPlanId === tp._id}
                  onPress={() => {
                    setSelectedPlanId(tp._id);
                    if (rem > 0) setAmount(String(rem));
                  }}
                />
              );
            })}
          </View>
        )}

        <AmountInput value={amount} onChangeText={setAmount} />

        <View style={styles.chipRow}>
          {[1000, 2000, 5000, 10000].map((qa) => {
            const active = amount === String(qa);
            return (
              <TouchableOpacity
                key={qa}
                onPress={() => setAmount(String(qa))}
                style={[
                  styles.amountChip,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? '#fff' : theme.colors.text, fontSize: 12, fontWeight: '700' }}>
                  ₹{qa.toLocaleString('en-IN')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <FormInput label="Your Full Name *" value={contributorName} onChangeText={setContributorName} placeholder="Full Name" />
        <FormInput label="Mobile Number *" value={contributorPhone} onChangeText={setContributorPhone} placeholder="10-digit Mobile" keyboardType="phone-pad" />
        <FormInput label="Your Message (Optional)" value={notes} onChangeText={setNotes} placeholder="Best wishes for your happy journey!" />

        {!!validationMsg && (
          <View style={{ backgroundColor: theme.colors.dangerBg, padding: 12, borderRadius: 12 }}>
            <Text style={{ color: theme.colors.danger, fontSize: 12, fontWeight: '600' }}>{validationMsg}</Text>
          </View>
        )}

        <PrimaryButton title="Proceed to Pay  >" onPress={handleProceed} />
    </KeyboardAwareScreen>
  );
}

export function ReviewAndPayScreen({ route, navigation }) {
  const { slug, data, checkout } = route.params || {};
  const { user } = useAuth();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [payMethod, setPayMethod] = useState('razorpay');

  const event = data?.event;
  const eventTitle =
    event?.eventStructure === 'dual'
      ? `${event?.brideName} & ${event?.groomName}`
      : event?.honoreeName || event?.eventName || 'Celebration';

  const onPay = async () => {
    setBusy(true);
    setError('');
    try {
      const orderRes = await userApi.contributePublic(slug, {
        ...checkout,
        idempotencyKey: `MOB-${slug}-${Date.now()}`,
      });

      if (orderRes?.gatewayConfigured && orderRes?.providerKeyId) {
        const paymentData = await RazorpayCheckout.open({
          key: orderRes.providerKeyId,
          amount: String(orderRes.amountInPaise),
          currency: orderRes.currency || 'INR',
          name: 'Gift Project',
          description: `${checkout.contributionType} — ${slug}`,
          order_id: orderRes.providerOrderId,
          prefill: {
            name: checkout.contributorName,
            contact: checkout.contributorPhone,
            email: user?.email || '',
          },
        });
        await userApi.verifyPayment(slug, {
          providerOrderId: paymentData.razorpay_order_id,
          providerPaymentId: paymentData.razorpay_payment_id,
          providerSignature: paymentData.razorpay_signature,
        });
        navigation.replace('PaymentResult', {
          status: 'success',
          transactionId: orderRes.transactionId,
          amount: checkout.amount,
          eventTitle,
          familyName: data?.invitingFamily?.familyHeadName || data?.qr?.familySide,
        });
      } else {
        navigation.replace('PaymentResult', {
          status: 'pending',
          transactionId: orderRes.transactionId,
          amount: checkout.amount,
          eventTitle,
          familyName: data?.invitingFamily?.familyHeadName || data?.qr?.familySide,
        });
      }
    } catch (err) {
      setError(err?.description || err?.response?.data?.message || 'Payment failed or cancelled');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <AppHeader title="Review & Pay" variant="light" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Math.max(24, insets.bottom + 16) }]}>
        <View style={[styles.eventCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Image
            source={event?.eventPhotos?.[0] ? { uri: event.eventPhotos[0] } : require('../assets/logo.png')}
            style={styles.eventThumb}
          />
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '800' }}>{eventTitle}</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {data?.invitingFamily?.familyHeadName || 'Host Family'}
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {event?.weddingDate ? new Date(event.weddingDate).toLocaleDateString('en-IN') : ''} • {event?.weddingTime}
            </Text>
          </View>
        </View>

        <PaymentSummary
          rows={[
            { label: 'Gift Type', value: checkout.contributionType.replace('_', ' ').toUpperCase() },
            { label: 'Gift Amount', value: `₹${Number(checkout.amount).toLocaleString('en-IN')}` },
            { label: 'Platform Charges', value: '₹0' },
          ]}
          totalValue={`₹${Number(checkout.amount).toLocaleString('en-IN')}`}
        />

        <View style={{ gap: 8 }}>
          <Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: '700' }}>Pay Using</Text>
          {[
            { id: 'razorpay', label: 'Razorpay (UPI, Card, Net Banking)' },
            { id: 'upi', label: 'UPI (Google Pay, PhonePe, Paytm)' },
            { id: 'card', label: 'Card / Net Banking' },
          ].map((m) => {
            const active = payMethod === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                onPress={() => setPayMethod(m.id)}
                style={[
                  styles.payMethodRow,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: '600', flex: 1 }}>{m.label}</Text>
                <View style={[styles.radioOuter, { borderColor: active ? theme.colors.primary : theme.colors.border }]}>
                  {active && <View style={[styles.radioInner, { backgroundColor: theme.colors.primary }]} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {!!error && (
          <View style={{ backgroundColor: theme.colors.dangerBg, padding: 12, borderRadius: 12 }}>
            <Text style={{ color: theme.colors.danger, fontSize: 12, fontWeight: '600' }}>{error}</Text>
          </View>
        )}

        <PrimaryButton
          title={`Pay ₹${Number(checkout.amount).toLocaleString('en-IN')}`}
          icon={<Lock color="#FFFFFF" size={17} />}
          loading={busy}
          onPress={onPay}
        />
      </ScrollView>
    </View>
  );
}

export function PaymentResultScreen({ route, navigation }) {
  const { status = 'success', transactionId, amount, eventTitle, familyName } = route.params || {};
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const scaleAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
  }, [scaleAnim]);

  const isSuccess = status === 'success';

  return (
    <View
      style={[
        styles.resultRoot,
        {
          backgroundColor: theme.colors.background,
          paddingTop: Math.max(20, insets.top + 12),
          paddingBottom: Math.max(24, insets.bottom + 16),
        },
      ]}
    >
      <TouchableOpacity
        onPress={() => navigation.navigate('Tabs', { screen: 'Home' })}
        style={styles.closeBtn}
        accessibilityLabel="Close"
      >
        <X color={theme.colors.text} size={22} />
      </TouchableOpacity>

      <Animated.View style={[styles.confettiWrap, { transform: [{ scale: scaleAnim }] }]}>
        {isSuccess ? (
          <>
            <Svg width={132} height={132} viewBox="0 0 132 132" style={StyleSheet.absoluteFill}>
              <Line x1="66" y1="6" x2="66" y2="18" stroke="#D4AF37" strokeWidth="3" strokeLinecap="round" />
              <Line x1="22" y1="24" x2="31" y2="33" stroke="#16803C" strokeWidth="3" strokeLinecap="round" />
              <Line x1="110" y1="24" x2="101" y2="33" stroke="#780B2C" strokeWidth="3" strokeLinecap="round" />
              <Line x1="10" y1="66" x2="22" y2="66" stroke="#D4AF37" strokeWidth="3" strokeLinecap="round" />
              <Line x1="110" y1="66" x2="122" y2="66" stroke="#16803C" strokeWidth="3" strokeLinecap="round" />
              <Line x1="26" y1="108" x2="35" y2="99" stroke="#780B2C" strokeWidth="3" strokeLinecap="round" />
              <Line x1="106" y1="108" x2="97" y2="99" stroke="#D4AF37" strokeWidth="3" strokeLinecap="round" />
            </Svg>
            <View style={[styles.successBadge, { backgroundColor: theme.colors.success }]}>
              <Check color="#FFFFFF" size={44} strokeWidth={3} />
            </View>
          </>
        ) : (
          <XCircle color={status === 'pending' ? theme.colors.secondary : theme.colors.danger} size={86} />
        )}
      </Animated.View>

      <Text style={[styles.resultTitle, { color: isSuccess ? theme.colors.success : theme.colors.text }]}>
        {isSuccess ? 'Gift Sent Successfully!' : status === 'pending' ? 'Order Pending Gateway' : 'Payment Failed'}
      </Text>
      <Text style={{ color: theme.colors.textSecondary, fontSize: 13, textAlign: 'center' }}>
        {isSuccess
          ? `Your contribution has been updated for ${eventTitle}.`
          : 'Your order is saved as pending until payment gateway verification completes.'}
      </Text>

      <View style={{ width: '100%' }}>
        <PaymentSummary
          rows={[
            { label: 'Gift Amount', value: `₹${Number(amount || 0).toLocaleString('en-IN')}` },
            { label: 'Recipient Family', value: familyName || 'Host Family' },
            { label: 'Transaction ID', value: transactionId || '—' },
            { label: 'Date & Time', value: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) },
          ]}
          totalLabel="Status"
          totalValue={status.toUpperCase()}
        />
      </View>

      <View style={{ width: '100%', gap: 10 }}>
        <PrimaryButton
          title="Download Receipt"
          icon={<Download color="#FFFFFF" size={18} />}
          onPress={() =>
            Share.share({
              message: `Gift Project Receipt\nEvent: ${eventTitle}\nAmount: ₹${amount}\nRef: ${transactionId}\nStatus: ${status}`,
            })
          }
        />
        <SecondaryButton
          title="View in Gift History"
          icon={<Receipt color={theme.colors.primary} size={18} />}
          onPress={() => navigation.navigate('Tabs', { screen: 'History' })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  chipRow: { flexDirection: 'row', gap: 8 },
  amountChip: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  eventCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1 },
  eventThumb: { width: 64, height: 64, borderRadius: 12 },
  resultRoot: { flex: 1, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', gap: 14, position: 'relative' },
  resultTitle: { fontSize: 23, fontWeight: '800', textAlign: 'center' },
  closeBtn: { position: 'absolute', top: 44, right: 18, padding: 8 },
  confettiWrap: { width: 132, height: 132, alignItems: 'center', justifyContent: 'center' },
  successBadge: { width: 82, height: 82, borderRadius: 41, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  payMethodRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 14 },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 10, height: 10, borderRadius: 5 },
});
