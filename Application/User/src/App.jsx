import React, { useEffect, useState } from 'react';
import { Modal, StatusBar, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { BottomNavigation } from './components/ui';
import OnboardingScreen, { SplashOverlay } from './screens/SplashAndOnboardingScreen';
import { ForgotPasswordScreen, LoginScreen, RegisterScreen } from './screens/AuthScreens';
import HomeScreen from './screens/HomeScreen';
import EventsScreen from './screens/EventsScreen';
import ScanScreen from './screens/ScanScreen';
import HistoryScreen from './screens/HistoryScreen';
import ProfileScreen from './screens/ProfileScreen';
import EventDetailScreen from './screens/EventDetailScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import { PaymentResultScreen, ReviewAndPayScreen, SendGiftScreen } from './screens/GiftCheckoutScreens';
import {
  AccountSecurityScreen,
  AddressDetailsScreen,
  FamilyDetailsScreen,
  HelpPrivacyScreen,
  PersonalInfoScreen,
} from './screens/ProfileDetailScreens';
import {
  GiftRelationshipsScreen,
  GiftsReceivedScreen,
  MyEventHistoryScreen,
  RegisterEventScreen,
} from './screens/EventLifecycleScreens';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const LINKING = {
  prefixes: ['marriagemoi://', 'https://giftproject.in', 'https://www.giftproject.in'],
  config: {
    screens: {
      EventDetail: {
        path: 'invite/:slug',
        alias: ['greet/:slug', 'invite/:familySlug/:token'],
      },
    },
  },
};

function MainTabs() {
  const { theme, t } = useTheme();
  return (
    <Tab.Navigator
      tabBar={(props) => <BottomNavigation {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { flex: 1, backgroundColor: theme.colors.background },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('home') }} />
      <Tab.Screen name="Events" component={EventsScreen} options={{ title: t('events') }} />
      <Tab.Screen name="Scan" component={ScanScreen} options={{ title: t('scan') }} />
      <Tab.Screen name="History" component={HistoryScreen} options={{ title: t('history') }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t('profile') }} />
    </Tab.Navigator>
  );
}

function ThemedRoot() {
  const { theme, isDark } = useTheme();
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('user_mobile_onboarding_done').then((v) => {
      if (!v) setShowOnboarding(true);
    });
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />
      <NavigationContainer linking={LINKING}>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: theme.colors.tabBar },
            headerTintColor: theme.colors.white,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        >
          <Stack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen name="EventDetail" component={EventDetailScreen} options={{ headerShown: false }} />
          <Stack.Screen name="SendGift" component={SendGiftScreen} options={{ headerShown: false }} />
          <Stack.Screen name="ReviewAndPay" component={ReviewAndPayScreen} options={{ headerShown: false }} />
          <Stack.Screen name="PaymentResult" component={PaymentResultScreen} options={{ headerShown: false }} />
          <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} options={{ headerShown: false }} />
          <Stack.Screen name="FamilyDetails" component={FamilyDetailsScreen} options={{ headerShown: false }} />
          <Stack.Screen name="AddressDetails" component={AddressDetailsScreen} options={{ headerShown: false }} />
          <Stack.Screen name="AccountSecurity" component={AccountSecurityScreen} options={{ headerShown: false }} />
          <Stack.Screen name="HelpPrivacy" component={HelpPrivacyScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ headerShown: false }} />
          <Stack.Screen name="RegisterEvent" component={RegisterEventScreen} options={{ headerShown: false }} />
          <Stack.Screen name="MyEventHistory" component={MyEventHistoryScreen} options={{ headerShown: false }} />
          <Stack.Screen name="GiftsReceived" component={GiftsReceivedScreen} options={{ headerShown: false }} />
          <Stack.Screen name="GiftRelationships" component={GiftRelationshipsScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
        </Stack.Navigator>
      </NavigationContainer>

      <Modal visible={showOnboarding && !showSplash} animationType="fade" statusBarTranslucent>
        <OnboardingScreen
          onDone={() => {
            AsyncStorage.setItem('user_mobile_onboarding_done', '1').catch(() => {});
            setShowOnboarding(false);
          }}
        />
      </Modal>
      <Modal visible={showSplash} animationType="none" statusBarTranslucent>
        <SplashOverlay onFinish={() => setShowSplash(false)} />
      </Modal>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics} style={{ flex: 1 }}>
      <ThemeProvider>
        <AuthProvider>
          <ThemedRoot />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
