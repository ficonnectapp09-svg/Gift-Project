import React from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { Share2 } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { RADIUS, SPACING } from '../../theme/theme';

const CollectionDetailsScreen = ({ route }) => {
  const { theme } = useTheme();
  const tx = route?.params?.transaction || {};

  const handleShare = async () => {
    try {
      await Share.share({
        title: 'Moi Transaction Receipt',
        message: `Guest: ${tx.guestName || tx.contributorName}\nAmount: ${formatCurrency(tx.amount)}\nMethod: ${tx.paymentMethod}\nID: ${tx.transactionId || tx.id}`,
      });
    } catch {
      // Ignore
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Transaction Details" subtitle="Verified Moi record" showBack />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Transaction ID" value={tx.transactionId || tx.id || tx._id} />
        <DetailRow label="Guest Name" value={tx.guestName || tx.contributorName} />
        <DetailRow label="Amount" value={formatCurrency(tx.amount)} />
        <DetailRow label="Payment Method" value={tx.paymentMethod || 'Cash'} />
        <DetailRow label="Card Code" value={tx.cardCode || '—'} />
        <DetailRow label="Date & Time" value={formatDateTime(tx.createdAt || tx.collectionDate)} />
        <DetailRow
          label="Status"
          rightElement={<StatusBadge status={tx.status || tx.transactionStatus || 'successful'} />}
          isLast
        />
      </View>

      <PrimaryButton
        title="Share Receipt"
        variant="outline"
        icon={<Share2 size={16} color={theme.colors.text} />}
        onPress={handleShare}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
});

export default CollectionDetailsScreen;
