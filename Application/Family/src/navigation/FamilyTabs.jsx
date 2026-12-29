import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Gift, Home, Menu, QrCode, Users } from 'lucide-react-native';
import BottomTabBar from '../components/common/BottomTabBar';
import { FAMILY_ROUTES, FAMILY_TAB_ROUTES } from '../constants/routes';

import FamilyDashboardScreen from '../screens/Family/FamilyDashboardScreen';
import WeddingProfileScreen from '../screens/Family/WeddingProfileScreen';
import GuestsListScreen from '../screens/Family/GuestsListScreen';
import GuestFormScreen from '../screens/Family/GuestFormScreen';
import GuestDetailsScreen from '../screens/Family/GuestDetailsScreen';
import MoiHubScreen from '../screens/Family/MoiHubScreen';
import MoiCardsScreen from '../screens/Family/MoiCardsScreen';
import GenerateMoiCardsScreen from '../screens/Family/GenerateMoiCardsScreen';
import MoiCollectionsScreen from '../screens/Family/MoiCollectionsScreen';
import CollectorsListScreen from '../screens/Family/CollectorsListScreen';
import CollectorFormScreen from '../screens/Family/CollectorFormScreen';
import GiftsHubScreen from '../screens/Family/GiftsHubScreen';
import GiftFormScreen from '../screens/Family/GiftFormScreen';
import EventsScheduleScreen from '../screens/Family/EventsScheduleScreen';
import InvitationsRsvpAttendanceScreen from '../screens/Family/InvitationsRsvpAttendanceScreen';
import ContactImportScreen from '../screens/Family/ContactImportScreen';
import FamilyReportsScreen from '../screens/Family/FamilyReportsScreen';
import FamilyMoreScreen from '../screens/Family/FamilyMoreScreen';
import FamilyProfileScreen from '../screens/Family/FamilyProfileScreen';
import HelpSupportScreen from '../screens/Family/HelpSupportScreen';
import NotificationsScreen from '../screens/Shared/NotificationsScreen';
import SettingsScreen from '../screens/Shared/SettingsScreen';
import ChangePasswordScreen from '../screens/Shared/ChangePasswordScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const makeTabIcon = (IconComponent) => ({ color, focused }) => (
  <IconComponent size={20} color={color} strokeWidth={focused ? 2.3 : 1.9} />
);

const HOME_ICON = makeTabIcon(Home);
const GUESTS_ICON = makeTabIcon(Users);
const MOI_ICON = makeTabIcon(QrCode);
const GIFTS_ICON = makeTabIcon(Gift);
const MORE_ICON = makeTabIcon(Menu);

const FamilySettingsScreen = (props) => (
  <SettingsScreen {...props} changePasswordRoute={FAMILY_ROUTES.CHANGE_PASSWORD} />
);

const HomeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={FAMILY_ROUTES.DASHBOARD} component={FamilyDashboardScreen} />
    <Stack.Screen name={FAMILY_ROUTES.NOTIFICATIONS} component={NotificationsScreen} />
    <Stack.Screen name={FAMILY_ROUTES.WEDDING_PROFILE} component={WeddingProfileScreen} />
    <Stack.Screen name={FAMILY_ROUTES.CONTACT_IMPORT} component={ContactImportScreen} />
    <Stack.Screen name={FAMILY_ROUTES.INVITATIONS} component={InvitationsRsvpAttendanceScreen} />
  </Stack.Navigator>
);

const GuestsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={FAMILY_ROUTES.GUESTS_LIST} component={GuestsListScreen} />
    <Stack.Screen name={FAMILY_ROUTES.GUEST_FORM} component={GuestFormScreen} />
    <Stack.Screen name={FAMILY_ROUTES.GUEST_DETAILS} component={GuestDetailsScreen} />
  </Stack.Navigator>
);

const MoiStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={FAMILY_ROUTES.MOI_HUB} component={MoiHubScreen} />
    <Stack.Screen name={FAMILY_ROUTES.MOI_CARDS} component={MoiCardsScreen} />
    <Stack.Screen name={FAMILY_ROUTES.GENERATE_MOI_CARDS} component={GenerateMoiCardsScreen} />
    <Stack.Screen name={FAMILY_ROUTES.MOI_COLLECTIONS} component={MoiCollectionsScreen} />
    <Stack.Screen name={FAMILY_ROUTES.COLLECTORS_LIST} component={CollectorsListScreen} />
    <Stack.Screen name={FAMILY_ROUTES.COLLECTOR_FORM} component={CollectorFormScreen} />
  </Stack.Navigator>
);

const GiftsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={FAMILY_ROUTES.GIFTS_HUB} component={GiftsHubScreen} />
    <Stack.Screen name={FAMILY_ROUTES.GIFT_FORM} component={GiftFormScreen} />
  </Stack.Navigator>
);

const MoreStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={FAMILY_ROUTES.DASHBOARD} component={FamilyMoreScreen} />
    <Stack.Screen name={FAMILY_ROUTES.WEDDING_PROFILE} component={WeddingProfileScreen} />
    <Stack.Screen name={FAMILY_ROUTES.COLLECTORS_LIST} component={CollectorsListScreen} />
    <Stack.Screen name={FAMILY_ROUTES.COLLECTOR_FORM} component={CollectorFormScreen} />
    <Stack.Screen name={FAMILY_ROUTES.EVENTS} component={EventsScheduleScreen} />
    <Stack.Screen name={FAMILY_ROUTES.INVITATIONS} component={InvitationsRsvpAttendanceScreen} />
    <Stack.Screen name={FAMILY_ROUTES.CONTACT_IMPORT} component={ContactImportScreen} />
    <Stack.Screen name={FAMILY_ROUTES.REPORTS} component={FamilyReportsScreen} />
    <Stack.Screen name={FAMILY_ROUTES.NOTIFICATIONS} component={NotificationsScreen} />
    <Stack.Screen name={FAMILY_ROUTES.PROFILE} component={FamilyProfileScreen} />
    <Stack.Screen name={FAMILY_ROUTES.SUPPORT} component={HelpSupportScreen} />
    <Stack.Screen name={FAMILY_ROUTES.SETTINGS} component={FamilySettingsScreen} />
    <Stack.Screen name={FAMILY_ROUTES.CHANGE_PASSWORD} component={ChangePasswordScreen} />
  </Stack.Navigator>
);

const renderFamilyTabBar = (props) => <BottomTabBar {...props} />;

const FamilyTabs = () => (
  <Tab.Navigator tabBar={renderFamilyTabBar} screenOptions={{ headerShown: false }}>
    <Tab.Screen
      name={FAMILY_TAB_ROUTES.HOME_TAB}
      component={HomeStack}
      options={{ title: 'Home', tabBarIcon: HOME_ICON }}
    />
    <Tab.Screen
      name={FAMILY_TAB_ROUTES.GUESTS_TAB}
      component={GuestsStack}
      options={{ title: 'Guests', tabBarIcon: GUESTS_ICON }}
    />
    <Tab.Screen
      name={FAMILY_TAB_ROUTES.MOI_TAB}
      component={MoiStack}
      options={{ title: 'Moi', tabBarIcon: MOI_ICON }}
    />
    <Tab.Screen
      name={FAMILY_TAB_ROUTES.GIFTS_TAB}
      component={GiftsStack}
      options={{ title: 'Gifts', tabBarIcon: GIFTS_ICON }}
    />
    <Tab.Screen
      name={FAMILY_TAB_ROUTES.MORE_TAB}
      component={MoreStack}
      options={{ title: 'More', tabBarIcon: MORE_ICON }}
    />
  </Tab.Navigator>
);

export const BrideFamilyNavigator = () => <FamilyTabs />;
export const GroomFamilyNavigator = () => <FamilyTabs />;

export default FamilyTabs;
