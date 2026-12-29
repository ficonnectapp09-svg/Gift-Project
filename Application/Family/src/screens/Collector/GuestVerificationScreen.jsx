import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, ShieldCheck } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { COLLECTOR_ROUTES } from '../../constants/routes';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const GuestVerificationScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const verifiedCard = route?.params?.verifiedCard || {};
  const qrToken = route?.params?.qrToken || verifiedCard?.qrToken;

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Guest Verification" subtitle="Backend-verified Moi card" showBack />

      <View
        style={[
          styles.verifiedBanner,
          { backgroundColor: theme.colors.successBg, borderColor: theme.colors.success },
        ]}>
        <CheckCircle2 size={24} color={theme.colors.success} />
        <View style={styles.bannerText}>
          <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.success }]}>
            Card Verified & Authorized
          </Text>
          <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
            Ready to record Moi collection for this guest
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Guest Name" value={verifiedCard.guestName || 'Wedding Guest'} />
        <DetailRow
          label="Card Serial / ID"
          value={verifiedCard.serialNumber || verifiedCard.cardCode || qrToken}
        />
        <DetailRow
          label="Family Side"
          value={verifiedCard.familySide ? String(verifiedCard.familySide).toUpperCase() : 'Authorized'}
        />
        <DetailRow
          label="Validation Status"
          rightElement={<StatusBadge status="active" label="Verified" />}
          isLast
        />
      </View>

      <PrimaryButton
        title="Proceed to Add Moi"
        icon={<ShieldCheck size={18} color={theme.colors.white} />}
        onPress={() =>
          navigation.navigate(COLLECTOR_ROUTES.COLLECTION_ENTRY, {
            verifiedCard,
            qrToken,
          })
        }
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  verifiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  bannerText: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
  },
});

export default GuestVerificationScreen;
