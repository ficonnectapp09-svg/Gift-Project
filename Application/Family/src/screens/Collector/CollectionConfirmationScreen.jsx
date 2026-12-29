import React from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Share2 } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import DetailRow from '../../components/common/DetailRow';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { COLLECTOR_TAB_ROUTES } from '../../constants/routes';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const CollectionConfirmationScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const tx = route?.params?.transaction || {};
  const guestName = tx.guestName || route?.params?.guestName || 'Guest';

  const handleShareReceipt = async () => {
    try {
      await Share.share({
        title: 'Moi Collection Receipt',
        message: `Moi Receipt\nGuest: ${guestName}\nAmount: ${formatCurrency(tx.amount)}\nMethod: ${tx.paymentMethod || 'Cash'}\nTransaction ID: ${tx.transactionId || tx.id || '—'}\nDate: ${formatDateTime(tx.createdAt)}`,
      });
    } catch {
      // Ignore cancel
    }
  };

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.container}>
      <View style={[styles.successIcon, { backgroundColor: theme.colors.successBg }]}>
        <CheckCircle2 size={44} color={theme.colors.success} />
      </View>
      <Text style={[TYPOGRAPHY.h1, styles.title, { color: theme.colors.text }]}>
        {formatCurrency(tx.amount)}
      </Text>
      <Text style={[TYPOGRAPHY.subtitle, styles.subtitle, { color: theme.colors.success }]}>
        Moi Collection Confirmed
      </Text>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.md,
        ]}>
        <DetailRow label="Guest Name" value={guestName} />
        <DetailRow label="Payment Method" value={tx.paymentMethod || 'Cash'} />
        <DetailRow label="Transaction ID" value={tx.transactionId || tx.id || tx._id} />
        <DetailRow label="Collector" value={tx.collectorName} />
        <DetailRow label="Date & Time" value={formatDateTime(tx.createdAt)} />
        <DetailRow label="Status" value={tx.status || 'Confirmed'} isLast />
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          title="Share Receipt"
          variant="outline"
          icon={<Share2 size={16} color={theme.colors.text} />}
          onPress={handleShareReceipt}
        />
        <PrimaryButton
          title="Scan Next Card"
          onPress={() => navigation.navigate(COLLECTOR_TAB_ROUTES.SCAN_TAB)}
        />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
  },
  successIcon: {
    width: 84,
    height: 84,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: {
    textAlign: 'center',
    marginTop: SPACING.lg,
  },
  subtitle: {
    textAlign: 'center',
    marginTop: SPACING.xs,
    marginBottom: SPACING.xl,
  },
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  actions: {
    gap: SPACING.sm,
  },
});

export default CollectionConfirmationScreen;
