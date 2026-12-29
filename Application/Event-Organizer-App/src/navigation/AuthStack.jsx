import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AUTH_ROUTES } from '../constants/routes';
import SplashScreen from '../screens/Auth/SplashScreen';
import WelcomeScreen from '../screens/Auth/WelcomeScreen';
import LoginScreen from '../screens/Auth/LoginScreen';
import ForgotPasswordScreen from '../screens/Auth/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/Auth/ResetPasswordScreen';

const Stack = createNativeStackNavigator();

const AuthStack = ({ isBootstrapping }) => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isBootstrapping ? (
        <Stack.Screen name={AUTH_ROUTES.SPLASH}>
          {(props) => <SplashScreen {...props} isBootstrapping={isBootstrapping} />}
        </Stack.Screen>
      ) : (
        <>
          <Stack.Screen name={AUTH_ROUTES.WELCOME} component={WelcomeScreen} />
          <Stack.Screen name={AUTH_ROUTES.LOGIN} component={LoginScreen} />
          <Stack.Screen name={AUTH_ROUTES.FORGOT_PASSWORD} component={ForgotPasswordScreen} />
          <Stack.Screen name={AUTH_ROUTES.RESET_PASSWORD} component={ResetPasswordScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default AuthStack;
