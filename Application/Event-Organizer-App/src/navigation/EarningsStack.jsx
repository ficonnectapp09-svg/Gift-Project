import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { EARNINGS_ROUTES } from '../constants/routes';
import EarningsScreen from '../screens/Earnings/EarningsScreen';
import CommissionsScreen from '../screens/Commissions/CommissionsScreen';
import CommissionDetailsScreen from '../screens/Commissions/CommissionDetailsScreen';
import SettlementsScreen from '../screens/Settlements/SettlementsScreen';
import RequestSettlementScreen from '../screens/Settlements/RequestSettlementScreen';
import SettlementDetailsScreen from '../screens/Settlements/SettlementDetailsScreen';
import PaymentsScreen from '../screens/Payments/PaymentsScreen';
import PaymentDetailsScreen from '../screens/Payments/PaymentDetailsScreen';

const Stack = createNativeStackNavigator();

const EarningsStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={EARNINGS_ROUTES.EARNINGS} component={EarningsScreen} />
    <Stack.Screen name={EARNINGS_ROUTES.COMMISSIONS} component={CommissionsScreen} />
    <Stack.Screen name={EARNINGS_ROUTES.COMMISSION_DETAILS} component={CommissionDetailsScreen} />
    <Stack.Screen name={EARNINGS_ROUTES.SETTLEMENTS} component={SettlementsScreen} />
    <Stack.Screen name={EARNINGS_ROUTES.REQUEST_SETTLEMENT} component={RequestSettlementScreen} />
    <Stack.Screen name={EARNINGS_ROUTES.SETTLEMENT_DETAILS} component={SettlementDetailsScreen} />
    <Stack.Screen name={EARNINGS_ROUTES.PAYMENTS} component={PaymentsScreen} />
    <Stack.Screen name={EARNINGS_ROUTES.PAYMENT_DETAILS} component={PaymentDetailsScreen} />
  </Stack.Navigator>
);

export default EarningsStack;
