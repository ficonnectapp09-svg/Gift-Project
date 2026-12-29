import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, TYPOGRAPHY } from '../../theme/theme';

const DetailRow = ({ label, value, rightElement, isLast = false }) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.row,
        !isLast && styles.rowBorder,
        !isLast && { borderBottomColor: theme.colors.divider },
      ]}>
      <Text style={[TYPOGRAPHY.caption, styles.label, { color: theme.colors.textSecondary }]}>
        {label}
      </Text>
      {rightElement || (
        <Text style={[TYPOGRAPHY.bodyMedium, styles.value, { color: theme.colors.text }]}>
          {value !== null && value !== undefined && value !== '' ? String(value) : '—'}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
  },
  label: {
    flex: 1,
  },
  value: {
    flex: 1.4,
    textAlign: 'right',
  },
});

export default DetailRow;
