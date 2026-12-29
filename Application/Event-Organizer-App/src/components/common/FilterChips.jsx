import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const FilterChips = ({ options = [], selected, onSelect }) => {
  const { theme } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.container}>
      {options.map((option) => {
        const value = typeof option === 'string' ? option : option.value;
        const label = typeof option === 'string' ? option : option.label;
        const isActive = selected === value;

        return (
          <TouchableOpacity
            key={value}
            activeOpacity={0.8}
            onPress={() => onSelect(value)}
            style={[
              styles.chip,
              {
                backgroundColor: isActive ? theme.colors.primary : theme.colors.surface,
                borderColor: isActive ? theme.colors.primary : theme.colors.border,
              },
              isActive ? theme.shadows.sm : null,
            ]}>
            <Text
              numberOfLines={1}
              style={[
                TYPOGRAPHY.captionMedium,
                { color: isActive ? theme.colors.white : theme.colors.textSecondary },
              ]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  container: {
    alignItems: 'center',
    paddingBottom: SPACING.md,
  },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.xs + 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    marginRight: SPACING.sm,
  },
});

export default FilterChips;
