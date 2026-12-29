import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarHeart, Home, Share2, User, Wallet } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { TAB_ROUTES } from '../constants/routes';
import { RADIUS } from '../styles/theme';
import DashboardStack from './DashboardStack';
import ReferralStack from './ReferralStack';
import WeddingStack from './WeddingStack';
import EarningsStack from './EarningsStack';
import ProfileStack from './ProfileStack';

const Tab = createBottomTabNavigator();

const TabIcon = ({ IconComponent, color, focused }) => {
  const { theme } = useTheme();
  return (
    <View style={[styles.iconPill, focused && { backgroundColor: theme.colors.primarySoft }]}>
      <IconComponent size={20} color={color} strokeWidth={focused ? 2.3 : 1.9} />
    </View>
  );
};

const makeTabIcon = (IconComponent) => ({ color, focused }) => (
  <TabIcon IconComponent={IconComponent} color={color} focused={focused} />
);

const HOME_ICON = makeTabIcon(Home);
const REFERRALS_ICON = makeTabIcon(Share2);
const WEDDINGS_ICON = makeTabIcon(CalendarHeart);
const EARNINGS_ICON = makeTabIcon(Wallet);
const PROFILE_ICON = makeTabIcon(User);

const MainTabs = () => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.tabBar,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          height: 58 + bottomPadding,
          paddingBottom: bottomPadding,
          paddingTop: 6,
          ...theme.shadows.md,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}>
      <Tab.Screen
        name={TAB_ROUTES.HOME_TAB}
        component={DashboardStack}
        options={{
          title: 'Home',
          tabBarIcon: HOME_ICON,
        }}
      />
      <Tab.Screen
        name={TAB_ROUTES.REFERRALS_TAB}
        component={ReferralStack}
        options={{
          title: 'Referrals',
          tabBarIcon: REFERRALS_ICON,
        }}
      />
      <Tab.Screen
        name={TAB_ROUTES.WEDDINGS_TAB}
        component={WeddingStack}
        options={{
          title: 'Weddings',
          tabBarIcon: WEDDINGS_ICON,
        }}
      />
      <Tab.Screen
        name={TAB_ROUTES.EARNINGS_TAB}
        component={EarningsStack}
        options={{
          title: 'Earnings',
          tabBarIcon: EARNINGS_ICON,
        }}
      />
      <Tab.Screen
        name={TAB_ROUTES.PROFILE_TAB}
        component={ProfileStack}
        options={{
          title: 'Profile',
          tabBarIcon: PROFILE_ICON,
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconPill: {
    width: 44,
    height: 30,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default MainTabs;
