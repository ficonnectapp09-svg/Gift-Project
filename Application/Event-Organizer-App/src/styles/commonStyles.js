import { StyleSheet } from 'react-native';
import { RADIUS, SPACING } from './theme';

export const createCommonStyles = (theme) =>
  StyleSheet.create({
    flex1: {
      flex: 1,
    },
    screenContainer: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scrollContent: {
      padding: SPACING.lg,
      paddingBottom: SPACING.xxxl,
    },
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: RADIUS.lg,
      padding: SPACING.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginBottom: SPACING.md,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    rowBetween: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: SPACING.md,
      marginBottom: SPACING.sm,
    },
    divider: {
      height: 1,
      backgroundColor: theme.colors.divider,
      marginVertical: SPACING.md,
    },
  });
