import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useTheme } from '../../context/ThemeContext';
import StatusBadge from '../common/StatusBadge';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const MoiCardPreview = ({ card = {}, weddingTitle = 'Wedding Moi Card' }) => {
  const { theme } = useTheme();
  const cardBg = card.designColor || card.cardColorHex || theme.colors.heroBg;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: cardBg, borderColor: theme.colors.goldBorder },
        theme.shadows.lg,
      ]}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[TYPOGRAPHY.overline, { color: theme.colors.heroTextMuted }]}>
            {card.cardType || card.templateName || 'DIGITAL QR MOI CARD'}
          </Text>
          <Text numberOfLines={1} style={[TYPOGRAPHY.h3, { color: theme.colors.white }]}>
            {weddingTitle}
          </Text>
        </View>
        <StatusBadge status={card.status || 'active'} />
      </View>

      <View style={styles.qrCenter}>
        <View style={styles.qrBox}>
          <QRCode value={String(card.qrToken || card.qrTokenId || card.id || 'MOI')} size={148} />
        </View>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.footerCol}>
          <Text style={[TYPOGRAPHY.caption, { color: theme.colors.heroTextMuted }]}>Serial No.</Text>
          <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.white }]}>
            {card.serialNumber || card.cardCode || '—'}
          </Text>
        </View>
        <View style={styles.footerColRight}>
          <Text style={[TYPOGRAPHY.caption, { color: theme.colors.heroTextMuted }]}>Guest</Text>
          <Text numberOfLines={1} style={[TYPOGRAPHY.subtitle, { color: theme.colors.white }]}>
            {card.assignedGuestName || card.guestName || 'Unassigned'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    padding: SPACING.xl,
    marginBottom: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  headerText: {
    flex: 1,
  },
  qrCenter: {
    alignItems: 'center',
    marginVertical: SPACING.lg,
  },
  qrBox: {
    backgroundColor: '#FFFFFF',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  footerCol: {
    flex: 1,
  },
  footerColRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
});

export default MoiCardPreview;
