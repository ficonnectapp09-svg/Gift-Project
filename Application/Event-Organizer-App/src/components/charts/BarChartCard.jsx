import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

/**
 * Responsive SVG bar chart for backend-supplied financial series.
 * Renders an empty state if no series data is returned by the API.
 */
const BarChartCard = ({ title, subtitle, data = [] }) => {
  const { theme } = useTheme();
  const chartHeight = 148;
  const barAreaHeight = 104;

  const validItems = Array.isArray(data)
    ? data.map((item) => ({
        label: String(item.label || item.month || item.period || ''),
        value: Number(item.value ?? item.amount ?? 0),
      }))
    : [];

  const maxValue = Math.max(...validItems.map((d) => d.value), 1);
  const svgWidth = Math.max(validItems.length * 48, 260);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
        theme.shadows.sm,
      ]}>
      <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>{title}</Text>
      {Boolean(subtitle) && (
        <Text style={[TYPOGRAPHY.caption, styles.subtitle, { color: theme.colors.textSecondary }]}>
          {subtitle}
        </Text>
      )}

      {validItems.length === 0 ? (
        <View style={[styles.emptyWrap, { backgroundColor: theme.colors.surfaceAlt }]}>
          <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textMuted }]}>
            No chart data available yet.
          </Text>
        </View>
      ) : (
        <View style={styles.chartWrap}>
          <Svg width="100%" height={chartHeight} viewBox={`0 0 ${svgWidth} ${chartHeight}`}>
            {[0.25, 0.5, 0.75, 1].map((ratio) => {
              const gridY = barAreaHeight * (1 - ratio) + 12;
              return (
                <Line
                  key={ratio}
                  x1={0}
                  y1={gridY}
                  x2={svgWidth}
                  y2={gridY}
                  stroke={theme.colors.divider}
                  strokeWidth={1}
                  strokeDasharray="4,4"
                />
              );
            })}
            {validItems.map((item, idx) => {
              const barWidth = 24;
              const gap = 48;
              const x = idx * gap + 12;
              const barHeight = Math.max(6, (item.value / maxValue) * barAreaHeight);
              const y = barAreaHeight - barHeight + 12;
              const isLatest = idx === validItems.length - 1;

              return (
                <React.Fragment key={`${item.label}-${idx}`}>
                  <Rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx={7}
                    fill={isLatest ? theme.colors.primary : theme.colors.secondary}
                    opacity={isLatest ? 1 : 0.85}
                  />
                  <SvgText
                    x={x + barWidth / 2}
                    y={chartHeight - 6}
                    fontSize="10"
                    fontWeight="600"
                    fill={theme.colors.textSecondary}
                    textAnchor="middle">
                    {item.label.slice(0, 5)}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  subtitle: {
    marginTop: 2,
  },
  chartWrap: {
    marginTop: SPACING.md,
  },
  emptyWrap: {
    height: 100,
    borderRadius: RADIUS.md,
    marginTop: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default BarChartCard;
