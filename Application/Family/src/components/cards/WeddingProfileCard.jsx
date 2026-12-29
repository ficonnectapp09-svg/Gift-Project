import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, Heart, MapPin } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import StatusBadge from '../common/StatusBadge';
import { formatDate } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const WeddingProfileCard = ({ wedding = {}, onPress }) => {
  const { theme } = useTheme();
  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      onPress={onPress}
      activeOpacity={0.9}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.goldBorder,
        },
        theme.shadows.md,
      ]}>
      <View style={styles.topRow}>
        <View style={styles.coupleRow}>
          <Text numberOfLines={1} style={[TYPOGRAPHY.h2, { color: theme.colors.text }]}>
            {wedding.brideName || 'Bride'}
          </Text>
          <Heart
            size={16}
            color={theme.colors.primary}
            fill={theme.colors.primary}
            style={styles.heart}
          />
          <Text numberOfLines={1} style={[TYPOGRAPHY.h2, { color: theme.colors.text }]}>
            {wedding.groomName || 'Groom'}
          </Text>
        </View>
        <StatusBadge status={wedding.status || 'upcoming'} />
      </View>

      <Text style={[TYPOGRAPHY.caption, styles.subLabel, { color: theme.colors.textSecondary }]}>
        {wedding.weddingCode ? `Wedding #${wedding.weddingCode}` : 'Wedding'}
      </Text>

      <View style={[styles.divider, { backgroundColor: theme.colors.divider }]} />

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Calendar size={14} color={theme.colors.primary} />
          <Text style={[TYPOGRAPHY.captionMedium, styles.metaText, { color: theme.colors.text }]}>
            {formatDate(wedding.weddingDate)}
          </Text>
          {wedding.daysRemaining !== undefined && (
            <View style={[styles.countdownPill, { backgroundColor: theme.colors.secondaryLight }]}>
              <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.accent }]}>
                {wedding.daysRemaining} Days Left
              </Text>
            </View>
          )}
        </View>
        {Boolean(wedding.venue) && (
          <View style={styles.metaItem}>
            <MapPin size={14} color={theme.colors.primary} />
            <Text numberOfLines={1} style={[TYPOGRAPHY.caption, styles.metaText, { color: theme.colors.textSecondary }]}>
              {wedding.venue}
            </Text>
          </View>
        )}
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1.2,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  coupleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    flexWrap: 'wrap',
  },
  heart: {
    marginHorizontal: 6,
  },
  subLabel: {
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: SPACING.sm + 2,
  },
  metaRow: {
    gap: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaText: {
    marginLeft: 6,
  },
  countdownPill: {
    marginLeft: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
});

export default WeddingProfileCard;
