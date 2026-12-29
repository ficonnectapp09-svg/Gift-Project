import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BarChart3, Clock, Home, QrCode, User } from 'lucide-react-native';
import BottomTabBar from '../components/common/BottomTabBar';
import { COLLECTOR_ROUTES, COLLECTOR_TAB_ROUTES } from '../constants/routes';

import CollectorDashboardScreen from '../screens/Collector/CollectorDashboardScreen';
import QRScannerScreen from '../screens/Collector/QRScannerScreen';
import GuestVerificationScreen from '../screens/Collector/GuestVerificationScreen';
import CollectionEntryScreen from '../screens/Collector/CollectionEntryScreen';
import CollectionConfirmationScreen from '../screens/Collector/CollectionConfirmationScreen';
import CollectorHistoryScreen from '../screens/Collector/CollectorHistoryScreen';
import CollectionDetailsScreen from '../screens/Collector/CollectionDetailsScreen';
import CollectorReportsScreen from '../screens/Collector/CollectorReportsScreen';
import CollectorProfileScreen from '../screens/Collector/CollectorProfileScreen';
import NotificationsScreen from '../screens/Shared/NotificationsScreen';
import SettingsScreen from '../screens/Shared/SettingsScreen';
import ChangePasswordScreen from '../screens/Shared/ChangePasswordScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const makeTabIcon = (IconComponent) => ({ color, focused }) => (
  <IconComponent size={20} color={color} strokeWidth={focused ? 2.3 : 1.9} />
);

const HOME_ICON = makeTabIcon(Home);
const SCAN_ICON = makeTabIcon(QrCode);
const HISTORY_ICON = makeTabIcon(Clock);
const REPORTS_ICON = makeTabIcon(BarChart3);
const PROFILE_ICON = makeTabIcon(User);

const CollectorSettingsScreen = (props) => (
  <SettingsScreen {...props} changePasswordRoute={COLLECTOR_ROUTES.CHANGE_PASSWORD} />
);

const HomeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={COLLECTOR_ROUTES.DASHBOARD} component={CollectorDashboardScreen} />
    <Stack.Screen name={COLLECTOR_ROUTES.NOTIFICATIONS} component={NotificationsScreen} />
  </Stack.Navigator>
);

const ScanStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={COLLECTOR_ROUTES.QR_SCANNER} component={QRScannerScreen} />
    <Stack.Screen name={COLLECTOR_ROUTES.GUEST_VERIFICATION} component={GuestVerificationScreen} />
    <Stack.Screen name={COLLECTOR_ROUTES.COLLECTION_ENTRY} component={CollectionEntryScreen} />
    <Stack.Screen
      name={COLLECTOR_ROUTES.COLLECTION_CONFIRMATION}
      component={CollectionConfirmationScreen}
    />
  </Stack.Navigator>
);

const HistoryStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={COLLECTOR_ROUTES.COLLECTION_HISTORY} component={CollectorHistoryScreen} />
    <Stack.Screen name={COLLECTOR_ROUTES.COLLECTION_DETAILS} component={CollectionDetailsScreen} />
  </Stack.Navigator>
);

const ProfileStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={COLLECTOR_ROUTES.PROFILE} component={CollectorProfileScreen} />
    <Stack.Screen name={COLLECTOR_ROUTES.SETTINGS} component={CollectorSettingsScreen} />
    <Stack.Screen name={COLLECTOR_ROUTES.CHANGE_PASSWORD} component={ChangePasswordScreen} />
  </Stack.Navigator>
);

const renderCollectorTabBar = (props) => (
  <BottomTabBar {...props} centerScanRouteName={COLLECTOR_TAB_ROUTES.SCAN_TAB} />
);

const CollectorTabs = () => (
  <Tab.Navigator tabBar={renderCollectorTabBar} screenOptions={{ headerShown: false }}>
    <Tab.Screen
      name={COLLECTOR_TAB_ROUTES.HOME_TAB}
      component={HomeStack}
      options={{ title: 'Home', tabBarIcon: HOME_ICON }}
    />
    <Tab.Screen
      name={COLLECTOR_TAB_ROUTES.HISTORY_TAB}
      component={HistoryStack}
      options={{ title: 'History', tabBarIcon: HISTORY_ICON }}
    />
    <Tab.Screen
      name={COLLECTOR_TAB_ROUTES.SCAN_TAB}
      component={ScanStack}
      options={{ title: 'Scan', tabBarIcon: SCAN_ICON }}
    />
    <Tab.Screen
      name={COLLECTOR_TAB_ROUTES.REPORTS_TAB}
      component={CollectorReportsScreen}
      options={{ title: 'Reports', tabBarIcon: REPORTS_ICON }}
    />
    <Tab.Screen
      name={COLLECTOR_TAB_ROUTES.PROFILE_TAB}
      component={ProfileStack}
      options={{ title: 'Profile', tabBarIcon: PROFILE_ICON }}
    />
  </Tab.Navigator>
);

export const BrideCollectorNavigator = () => <CollectorTabs />;
export const GroomCollectorNavigator = () => <CollectorTabs />;

export default CollectorTabs;
