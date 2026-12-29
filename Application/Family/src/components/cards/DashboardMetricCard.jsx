import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const DashboardMetricCard = ({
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
      <View style={styles.row}>
        {IconComponent && (
          <View style={[styles.iconBox, { backgroundColor: `${color}18` }]}>
            <IconComponent size={20} color={color} />
          </View>
        )}
        <View style={styles.textCol}>
          <Text numberOfLines={1} style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
            {label}
          </Text>
          <Text numberOfLines={1} style={[TYPOGRAPHY.h3, styles.value, { color: theme.colors.text }]}>
            {value !== null && value !== undefined && value !== '' ? String(value) : '0'}
          </Text>
          {Boolean(subtitle) && (
            <Text numberOfLines={1} style={[TYPOGRAPHY.caption, { color: theme.colors.textMuted }]}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '48.5%',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  textCol: {
    flex: 1,
  },
  value: {
    marginTop: 1,
  },
});

export default DashboardMetricCard;
