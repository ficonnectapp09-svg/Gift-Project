import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PROFILE_ROUTES } from '../constants/routes';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import EditProfileScreen from '../screens/Profile/EditProfileScreen';
import SettingsScreen from '../screens/Settings/SettingsScreen';
import ChangePasswordScreen from '../screens/Settings/ChangePasswordScreen';
import LegalInfoScreen from '../screens/Settings/LegalInfoScreen';
import NotificationsScreen from '../screens/Notifications/NotificationsScreen';
import SupportListScreen from '../screens/Support/SupportListScreen';
import CreateTicketScreen from '../screens/Support/CreateTicketScreen';
import TicketDetailsScreen from '../screens/Support/TicketDetailsScreen';

const Stack = createNativeStackNavigator();

const ProfileStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={PROFILE_ROUTES.PROFILE} component={ProfileScreen} />
    <Stack.Screen name={PROFILE_ROUTES.EDIT_PROFILE} component={EditProfileScreen} />
    <Stack.Screen name={PROFILE_ROUTES.SETTINGS} component={SettingsScreen} />
    <Stack.Screen name={PROFILE_ROUTES.CHANGE_PASSWORD} component={ChangePasswordScreen} />
    <Stack.Screen name={PROFILE_ROUTES.PRIVACY_POLICY} component={LegalInfoScreen} />
    <Stack.Screen name={PROFILE_ROUTES.TERMS_CONDITIONS} component={LegalInfoScreen} />
    <Stack.Screen name={PROFILE_ROUTES.NOTIFICATIONS} component={NotificationsScreen} />
    <Stack.Screen name={PROFILE_ROUTES.SUPPORT_LIST} component={SupportListScreen} />
    <Stack.Screen name={PROFILE_ROUTES.CREATE_TICKET} component={CreateTicketScreen} />
    <Stack.Screen name={PROFILE_ROUTES.TICKET_DETAILS} component={TicketDetailsScreen} />
  </Stack.Navigator>
);

export default ProfileStack;
