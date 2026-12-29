import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import PrimaryButton from '../buttons/PrimaryButton';

const ErrorState = ({ message = 'Unable to load data.', onRetry, compact = false }) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.container,
        compact && styles.compact,
        {
          backgroundColor: theme.colors.dangerBg,
          borderColor: theme.colors.danger,
        },
      ]}>
      <AlertCircle size={compact ? 20 : 28} color={theme.colors.danger} />
      <Text
        style={[
          compact ? TYPOGRAPHY.bodyMedium : TYPOGRAPHY.body,
          styles.message,
          { color: theme.colors.danger },
        ]}>
        {message}
      </Text>
      {Boolean(onRetry) && (
        <PrimaryButton
          title="Try Again"
          onPress={onRetry}
          variant="outline"
          size="sm"
          style={styles.retryBtn}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  compact: {
    padding: SPACING.md,
  },
  message: {
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  retryBtn: {
    marginTop: SPACING.md,
    minWidth: 130,
  },
});

export default ErrorState;
