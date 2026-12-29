import React, { useEffect } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTheme } from '../context/ThemeContext';
import { markSessionExpired, restoreSession } from '../redux/slices/authSlice';
import { registerSessionExpiredHandler } from '../services/apiClient';
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';

const AppNavigator = () => {
  const { theme, isDark } = useTheme();
  const dispatch = useDispatch();
  const { isAuthenticated, isBootstrapping } = useSelector((state) => state.auth);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      dispatch(markSessionExpired());
    });
    dispatch(restoreSession());
  }, [dispatch]);

  const navigationTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
      notification: theme.colors.danger,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      {isAuthenticated && !isBootstrapping ? (
        <MainTabs />
      ) : (
        <AuthStack isBootstrapping={isBootstrapping} />
      )}
    </NavigationContainer>
  );
};

export default AppNavigator;
