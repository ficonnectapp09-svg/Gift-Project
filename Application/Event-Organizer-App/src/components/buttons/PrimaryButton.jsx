import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const PrimaryButton = ({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  size = 'md',
  icon = null,
  style,
}) => {
  const { theme } = useTheme();
  const isDisabled = disabled || loading;

  const variantStyles = {
    primary: {
      bg: theme.colors.primary,
      border: theme.colors.primary,
      text: theme.colors.white,
      shadow: theme.shadows.md,
    },
    secondary: {
      bg: theme.colors.primaryLight,
      border: theme.colors.primaryLight,
      text: theme.colors.primary,
      shadow: null,
    },
    outline: {
      bg: theme.colors.surface,
      border: theme.colors.border,
      text: theme.colors.text,
      shadow: theme.shadows.sm,
    },
    danger: {
      bg: theme.colors.danger,
      border: theme.colors.danger,
      text: theme.colors.white,
      shadow: theme.shadows.sm,
    },
  }[variant] || {
    bg: theme.colors.primary,
    border: theme.colors.primary,
    text: theme.colors.white,
    shadow: theme.shadows.md,
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
      accessibilityRole="button"
      style={[
        styles.button,
        size === 'sm' && styles.buttonSm,
        {
          backgroundColor: variantStyles.bg,
          borderColor: variantStyles.border,
        },
        !isDisabled && variantStyles.shadow,
        isDisabled && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={variantStyles.text} />
      ) : (
        <View style={styles.content}>
          {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
          <Text
            numberOfLines={1}
            style={[
              size === 'sm' ? TYPOGRAPHY.bodyMedium : TYPOGRAPHY.subtitle,
              { color: variantStyles.text },
            ]}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  buttonSm: {
    height: 40,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  disabled: {
    opacity: 0.55,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    marginRight: SPACING.sm,
  },
});

export default PrimaryButton;
