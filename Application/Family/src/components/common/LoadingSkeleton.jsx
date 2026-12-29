import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING } from '../../theme/theme';

const SkeletonBlock = ({ width = '100%', height = 16, borderRadius = RADIUS.md, style }) => {
  const { theme } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: theme.colors.surfaceAlt,
          opacity,
        },
        style,
      ]}
    />
  );
};

const LoadingSkeleton = ({ cards = 3 }) => {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.hero,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}>
        <SkeletonBlock width="45%" height={14} />
        <SkeletonBlock width="75%" height={24} style={styles.mtSm} />
        <SkeletonBlock width="60%" height={14} style={styles.mtSm} />
      </View>

      <View style={styles.grid}>
        <SkeletonBlock width="48%" height={86} borderRadius={RADIUS.lg} />
        <SkeletonBlock width="48%" height={86} borderRadius={RADIUS.lg} />
      </View>

      {Array.from({ length: cards }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.card,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}>
          <SkeletonBlock width="62%" height={16} />
          <SkeletonBlock width="40%" height={12} style={styles.mtSm} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  hero: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
  },
  mtSm: {
    marginTop: SPACING.sm,
  },
});

export default LoadingSkeleton;
