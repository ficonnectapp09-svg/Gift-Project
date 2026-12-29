import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DASHBOARD_ROUTES } from '../constants/routes';
import DashboardScreen from '../screens/Dashboard/DashboardScreen';
import FamiliesScreen from '../screens/Families/FamiliesScreen';
import FamilyDetailsScreen from '../screens/Families/FamilyDetailsScreen';
import NotificationsScreen from '../screens/Notifications/NotificationsScreen';
import SupportListScreen from '../screens/Support/SupportListScreen';
import CreateTicketScreen from '../screens/Support/CreateTicketScreen';
import TicketDetailsScreen from '../screens/Support/TicketDetailsScreen';

const Stack = createNativeStackNavigator();

const DashboardStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={DASHBOARD_ROUTES.DASHBOARD} component={DashboardScreen} />
    <Stack.Screen name={DASHBOARD_ROUTES.FAMILIES_LIST} component={FamiliesScreen} />
    <Stack.Screen name={DASHBOARD_ROUTES.FAMILY_DETAILS} component={FamilyDetailsScreen} />
    <Stack.Screen name={DASHBOARD_ROUTES.NOTIFICATIONS} component={NotificationsScreen} />
    <Stack.Screen name={DASHBOARD_ROUTES.SUPPORT_LIST} component={SupportListScreen} />
    <Stack.Screen name={DASHBOARD_ROUTES.CREATE_TICKET} component={CreateTicketScreen} />
    <Stack.Screen name={DASHBOARD_ROUTES.TICKET_DETAILS} component={TicketDetailsScreen} />
  </Stack.Navigator>
);

export default DashboardStack;
