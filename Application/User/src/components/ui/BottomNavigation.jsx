import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CalendarHeart, History, Home, QrCode, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';

const ICONS = {
  Home,
  Events: CalendarHeart,
  Scan: QrCode,
  History,
  Profile: User,
};

export default function BottomNavigation({ state, descriptors, navigation }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.colors.tabBar,
          paddingBottom: Math.max(insets.bottom, 10),
          borderTopColor: theme.colors.border,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const { options } = descriptors[route.key];
        const label = options.title || route.name;
        const Icon = ICONS[route.name] || Home;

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

        if (route.name === 'Scan') {
          return (
            <View key={route.key} style={styles.scanSlot}>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel="Scan QR"
                style={[
                  styles.scanCircle,
                  {
                    backgroundColor: theme.colors.primaryDark,
                    borderColor: theme.colors.secondary,
                  },
                ]}
              >
                <QrCode color={theme.colors.secondary} size={26} />
              </TouchableOpacity>
            </View>
          );
        }

        const color = isFocused ? theme.colors.tabBarActive : theme.colors.tabBarInactive;
        return (
          <TouchableOpacity
            key={route.key}
            activeOpacity={0.8}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={styles.tabItem}
          >
            <Icon color={color} size={21} />
            <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
    borderTopWidth: 1,
    overflow: 'visible',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 50,
  },
  tabLabel: { fontSize: 11, fontWeight: '600' },
  scanSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  scanCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateY: -16 }],
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
});
