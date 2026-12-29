import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, TYPOGRAPHY } from '../../theme/theme';

const SectionHeader = ({ title, actionLabel, onAction }) => {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>{title}</Text>
      {Boolean(actionLabel && onAction) && (
        <TouchableOpacity onPress={onAction} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
          <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.primary }]}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
});

export default SectionHeader;
