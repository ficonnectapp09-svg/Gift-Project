import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, TYPOGRAPHY } from '../../styles/theme';

const DetailRow = ({ label, value, rightElement, isLast = false }) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.row,
        !isLast && { borderBottomWidth: 1, borderBottomColor: theme.colors.divider },
      ]}>
      <Text style={[TYPOGRAPHY.caption, styles.label, { color: theme.colors.textSecondary }]}>
        {label}
      </Text>
      <View style={styles.valueWrap}>
        {rightElement || (
          <Text style={[TYPOGRAPHY.bodyMedium, styles.value, { color: theme.colors.text }]}>
            {value !== null && value !== undefined && value !== '' ? String(value) : '—'}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm + 2,
  },
  label: {
    flex: 1,
    marginRight: SPACING.md,
  },
  valueWrap: {
    flex: 1.4,
    alignItems: 'flex-end',
  },
  value: {
    textAlign: 'right',
  },
});

export default DetailRow;
