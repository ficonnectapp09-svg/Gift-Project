import React, { useEffect } from 'react';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTheme } from '../context/ThemeContext';
import { markSessionExpired, restoreSession } from '../store/slices/authSlice';
import { registerSessionExpiredHandler } from '../services/apiClient';
import { USER_ROLES, getFamilySideFromRole } from '../constants/roles';
import AuthNavigator from './AuthNavigator';
import { BrideFamilyNavigator, GroomFamilyNavigator } from './FamilyTabs';
import { BrideCollectorNavigator, GroomCollectorNavigator } from './CollectorTabs';

const familyLinking = {
  prefixes: ['giftprojectfamily://'],
};

const AppNavigator = () => {
  const { theme, isDark, setFamilySide } = useTheme();
  const dispatch = useDispatch();
  const { isAuthenticated, isBootstrapping, role } = useSelector((state) => state.auth);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      dispatch(markSessionExpired());
    });
    dispatch(restoreSession());
  }, [dispatch]);

  useEffect(() => {
    if (role) {
      setFamilySide(getFamilySideFromRole(role));
    }
  }, [role, setFamilySide]);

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

  const renderRoleNavigator = () => {
    if (!isAuthenticated || isBootstrapping) {
      return <AuthNavigator isBootstrapping={isBootstrapping} />;
    }
    switch (role) {
      case USER_ROLES.BRIDE_FAMILY:
      case USER_ROLES.HOST_FAMILY:
        return <BrideFamilyNavigator />;
      case USER_ROLES.GROOM_FAMILY:
        return <GroomFamilyNavigator />;
      case USER_ROLES.BRIDE_COLLECTOR:
      case USER_ROLES.HOST_COLLECTOR:
        return <BrideCollectorNavigator />;
      case USER_ROLES.GROOM_COLLECTOR:
        return <GroomCollectorNavigator />;
      default:
        return <AuthNavigator isBootstrapping={false} />;
    }
  };

  return (
    <NavigationContainer theme={navigationTheme} linking={familyLinking}>
      {renderRoleNavigator()}
    </NavigationContainer>
  );
};

export default AppNavigator;
