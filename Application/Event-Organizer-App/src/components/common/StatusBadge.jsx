import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { getStatusVariant } from '../../constants/statuses';
import { formatStatusLabel } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const StatusBadge = ({ status, label }) => {
  const { theme } = useTheme();
  const variant = getStatusVariant(status);

  const palette = {
    success: { bg: theme.colors.successBg, fg: theme.colors.success },
    warning: { bg: theme.colors.warningBg, fg: theme.colors.warning },
    danger: { bg: theme.colors.dangerBg, fg: theme.colors.danger },
    info: { bg: theme.colors.infoBg, fg: theme.colors.info },
    neutral: { bg: theme.colors.neutralBg, fg: theme.colors.neutral },
  }[variant];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text numberOfLines={1} style={[TYPOGRAPHY.captionMedium, { color: palette.fg }]}>
        {label || formatStatusLabel(status)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
});

export default StatusBadge;
