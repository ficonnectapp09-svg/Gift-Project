import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Coins } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const CollectionSummaryCard = ({
  title = "Today's Collection",
  amount = 0,
  transactionsCount,
  cashAmount,
  digitalAmount,
  showBreakdown = true,
}) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.goldBorder,
        },
        theme.shadows.md,
      ]}>
      <View style={styles.topRow}>
        <View style={[styles.coinBox, { backgroundColor: theme.colors.secondaryLight }]}>
          <Coins size={22} color={theme.colors.secondary} />
        </View>
        <View style={styles.amountCol}>
          <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.textSecondary }]}>
            {title}
          </Text>
          <Text style={[TYPOGRAPHY.h1, { color: theme.colors.text }]}>
            {formatCurrency(amount)}
          </Text>
        </View>
      </View>

      {showBreakdown && (
        <View style={[styles.breakdownRow, { borderTopColor: theme.colors.divider }]}>
          <View style={styles.statCol}>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
              Transactions
            </Text>
            <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>
              {formatNumber(transactionsCount)}
            </Text>
          </View>
          <View style={[styles.vDivider, { backgroundColor: theme.colors.divider }]} />
          <View style={styles.statCol}>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>Cash</Text>
            <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>
              {formatCurrency(cashAmount)}
            </Text>
          </View>
          <View style={[styles.vDivider, { backgroundColor: theme.colors.divider }]} />
          <View style={styles.statCol}>
            <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>Digital</Text>
            <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>
              {formatCurrency(digitalAmount)}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1.2,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  coinBox: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  amountCol: {
    flex: 1,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  vDivider: {
    width: 1,
    height: 28,
  },
});

export default CollectionSummaryCard;
