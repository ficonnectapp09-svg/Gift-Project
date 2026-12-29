import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { REFERRAL_ROUTES } from '../constants/routes';
import ReferralsScreen from '../screens/Referrals/ReferralsScreen';
import ReferralDetailsScreen from '../screens/Referrals/ReferralDetailsScreen';

const Stack = createNativeStackNavigator();

const ReferralStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={REFERRAL_ROUTES.REFERRALS} component={ReferralsScreen} />
    <Stack.Screen name={REFERRAL_ROUTES.REFERRAL_DETAILS} component={ReferralDetailsScreen} />
  </Stack.Navigator>
);

export default ReferralStack;
