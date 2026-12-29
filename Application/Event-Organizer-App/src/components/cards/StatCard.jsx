import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const StatCard = ({
  label,
  value,
  subtitle,
  icon: IconComponent,
  accentColor,
  onPress,
  style,
}) => {
  const { theme } = useTheme();
  const color = accentColor || theme.colors.primary;
  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      onPress={onPress}
      activeOpacity={0.82}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
        theme.shadows.sm,
        style,
      ]}>
      <View style={styles.topRow}>
        <Text numberOfLines={1} style={[TYPOGRAPHY.captionMedium, styles.label, { color: theme.colors.textSecondary }]}>
          {label}
        </Text>
        {IconComponent && (
          <View style={[styles.iconBox, { backgroundColor: `${color}1A` }]}>
            <IconComponent size={16} color={color} />
          </View>
        )}
      </View>
      <View style={styles.valueRow}>
        <Text numberOfLines={1} style={[TYPOGRAPHY.h2, styles.valueText, { color: theme.colors.text }]}>
          {value !== null && value !== undefined && value !== '' ? String(value) : '—'}
        </Text>
        {Boolean(onPress) && <ChevronRight size={16} color={theme.colors.textMuted} />}
      </View>
      {Boolean(subtitle) && (
        <Text numberOfLines={1} style={[TYPOGRAPHY.caption, styles.subtitle, { color: theme.colors.textMuted }]}>
          {subtitle}
        </Text>
      )}
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md + 2,
    minWidth: '47%',
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    flex: 1,
    marginRight: SPACING.xs,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
  },
  valueText: {
    flex: 1,
  },
  subtitle: {
    marginTop: 2,
  },
});

export default StatCard;
