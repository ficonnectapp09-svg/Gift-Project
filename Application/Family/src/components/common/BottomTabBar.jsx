import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QrCode } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING } from '../../theme/theme';

/**
 * Custom bottom tab bar matching the reference design:
 * - Rich Burgundy (Bride) or Emerald (Groom) bar background
 * - Gold active icon & label highlights
 * - Optional raised center gold-bordered circular QR Scan button for Collectors
 */
const BottomTabBar = ({ state, descriptors, navigation, centerScanRouteName }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.colors.tabBar,
          paddingBottom: bottomPad,
          borderTopColor: theme.colors.goldBorder,
        },
        theme.shadows.lg,
      ]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;

        const isFocused = state.index === index;
        const isCenterScan = Boolean(centerScanRouteName && route.name === centerScanRouteName);

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        if (isCenterScan) {
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel={String(label)}
              activeOpacity={0.85}
              onPress={onPress}
              style={styles.centerSlot}>
              <View
                style={[
                  styles.centerCircle,
                  {
                    backgroundColor: theme.colors.primary,
                    borderColor: theme.colors.secondary,
                  },
                  theme.shadows.lg,
                ]}>
                <QrCode size={26} color={theme.colors.white} />
              </View>
            </TouchableOpacity>
          );
        }

        const color = isFocused ? theme.colors.tabBarActive : theme.colors.tabBarInactive;
        const iconElement = options.tabBarIcon
          ? options.tabBarIcon({ focused: isFocused, color, size: 20 })
          : null;

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            activeOpacity={0.8}
            onPress={onPress}
            style={styles.tabBtn}>
            {iconElement}
            <Text numberOfLines={1} style={[styles.label, { color }]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: SPACING.sm,
    paddingHorizontal: SPACING.xs,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
  },
  centerCircle: {
    width: 58,
    height: 58,
    borderRadius: RADIUS.full,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default BottomTabBar;
