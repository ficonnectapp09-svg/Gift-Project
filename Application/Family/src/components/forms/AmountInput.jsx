import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import FormInput from './FormInput';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const QUICK_AMOUNTS = [501, 1001, 2001, 5001];

const AmountInput = ({
  label = 'Amount (₹)',
  value,
  onChangeText,
  error,
  presets = QUICK_AMOUNTS,
}) => {
  const { theme } = useTheme();

  return (
    <View>
      <View style={styles.chipRow}>
        {presets.map((amt) => {
          const active = String(value) === String(amt);
          return (
            <TouchableOpacity
              key={amt}
              onPress={() => onChangeText(String(amt))}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.colors.primary : theme.colors.surfaceAlt,
                  borderColor: active ? theme.colors.primary : theme.colors.border,
                },
              ]}>
              <Text
                style={[
                  TYPOGRAPHY.captionMedium,
                  { color: active ? theme.colors.white : theme.colors.text },
                ]}>
                ₹{amt.toLocaleString('en-IN')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <FormInput
        label={label}
        value={value}
        onChangeText={onChangeText}
        keyboardType="numeric"
        placeholder="Enter amount in ₹"
        error={error}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
});

export default AmountInput;
