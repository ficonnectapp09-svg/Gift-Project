import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Inbox } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';
import PrimaryButton from '../buttons/PrimaryButton';

const EmptyState = ({
  icon: IconComponent = Inbox,
  title = 'No records found',
  description = 'There are no items to display right now.',
  actionLabel,
  onAction,
}) => {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: theme.colors.surfaceAlt }]}>
        <IconComponent size={28} color={theme.colors.textMuted} />
      </View>
      <Text style={[TYPOGRAPHY.h3, styles.title, { color: theme.colors.text }]}>{title}</Text>
      <Text style={[TYPOGRAPHY.body, styles.description, { color: theme.colors.textSecondary }]}>
        {description}
      </Text>
      {Boolean(actionLabel && onAction) && (
        <PrimaryButton
          title={actionLabel}
          onPress={onAction}
          variant="outline"
          style={styles.button}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.xxxl,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  description: {
    textAlign: 'center',
  },
  button: {
    marginTop: SPACING.lg,
    minWidth: 160,
  },
});

export default EmptyState;
