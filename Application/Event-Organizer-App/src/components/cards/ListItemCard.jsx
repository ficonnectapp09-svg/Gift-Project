import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';
import StatusBadge from '../common/StatusBadge';

const ListItemCard = ({
  title,
  subtitle,
  metaLeft,
  metaRight,
  status,
  onPress,
  leftIcon: LeftIcon,
  showChevron = true,
}) => {
  const { theme } = useTheme();
  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      onPress={onPress}
      activeOpacity={0.78}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
        theme.shadows.sm,
      ]}>
      <View style={styles.mainRow}>
        {LeftIcon && (
          <View style={[styles.iconWrap, { backgroundColor: theme.colors.primarySoft }]}>
            <LeftIcon size={18} color={theme.colors.primary} />
          </View>
        )}
        <View style={styles.textWrap}>
          <View style={styles.titleRow}>
            <Text numberOfLines={1} style={[TYPOGRAPHY.subtitle, styles.title, { color: theme.colors.text }]}>
              {title}
            </Text>
            {Boolean(status) && <StatusBadge status={status} />}
          </View>
          {Boolean(subtitle) && (
            <Text numberOfLines={2} style={[TYPOGRAPHY.body, styles.subtitle, { color: theme.colors.textSecondary }]}>
              {subtitle}
            </Text>
          )}
          {(Boolean(metaLeft) || Boolean(metaRight)) && (
            <View style={styles.metaRow}>
              <Text numberOfLines={1} style={[TYPOGRAPHY.caption, { color: theme.colors.textMuted }]}>
                {metaLeft || ''}
              </Text>
              <Text numberOfLines={1} style={[TYPOGRAPHY.captionMedium, { color: theme.colors.text }]}>
                {metaRight || ''}
              </Text>
            </View>
          )}
        </View>
        {Boolean(onPress && showChevron) && (
          <ChevronRight size={18} color={theme.colors.textMuted} style={styles.chevron} />
        )}
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md + 2,
    marginBottom: SPACING.sm + 2,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  textWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    flex: 1,
  },
  subtitle: {
    marginTop: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs + 3,
  },
  chevron: {
    marginLeft: SPACING.sm,
  },
});

export default ListItemCard;
