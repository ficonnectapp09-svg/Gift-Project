import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { WEDDING_ROUTES } from '../constants/routes';
import WeddingsScreen from '../screens/Weddings/WeddingsScreen';
import WeddingDetailsScreen from '../screens/Weddings/WeddingDetailsScreen';
import FamiliesScreen from '../screens/Families/FamiliesScreen';
import FamilyDetailsScreen from '../screens/Families/FamilyDetailsScreen';

const Stack = createNativeStackNavigator();

const WeddingStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={WEDDING_ROUTES.WEDDINGS} component={WeddingsScreen} />
    <Stack.Screen name={WEDDING_ROUTES.WEDDING_DETAILS} component={WeddingDetailsScreen} />
    <Stack.Screen name={WEDDING_ROUTES.FAMILIES_LIST} component={FamiliesScreen} />
    <Stack.Screen name={WEDDING_ROUTES.FAMILY_DETAILS} component={FamilyDetailsScreen} />
  </Stack.Navigator>
);

export default WeddingStack;
