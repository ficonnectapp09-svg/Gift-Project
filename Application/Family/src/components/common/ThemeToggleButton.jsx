import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Moon, Sun } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const ThemeToggleButton = ({ compact = true, style }) => {
  const { theme, isDark, toggleTheme } = useTheme();
  const Icon = isDark ? Sun : Moon;
  const label = isDark ? 'Light' : 'Dark';

  return (
    <TouchableOpacity
      onPress={toggleTheme}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      style={[
        compact ? styles.iconBtn : styles.pillBtn,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
        theme.shadows.sm,
        style,
      ]}>
      <View style={styles.inner}>
        <Icon size={18} color={isDark ? theme.colors.secondary : theme.colors.primary} />
        {!compact && (
          <Text style={[TYPOGRAPHY.captionMedium, styles.label, { color: theme.colors.text }]}>
            {label}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillBtn: {
    height: 36,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    marginLeft: SPACING.xs + 2,
  },
});

export default ThemeToggleButton;
