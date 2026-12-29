import React, { useEffect } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';
import { AUTH_ROUTES } from '../../constants/routes';
import { preferencesStorage } from '../../storage/preferencesStorage';

const SplashScreen = ({ navigation, isBootstrapping }) => {
  const { theme, isDark } = useTheme();

  useEffect(() => {
    if (isBootstrapping) {
      return;
    }
    let mounted = true;
    preferencesStorage.hasSeenWelcome().then((seen) => {
      if (!mounted) {
        return;
      }
      navigation.replace(seen ? AUTH_ROUTES.LOGIN : AUTH_ROUTES.WELCOME);
    });
    return () => {
      mounted = false;
    };
  }, [isBootstrapping, navigation]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      <View style={[styles.logoRing, { backgroundColor: theme.colors.primarySoft }]}>
        <View style={[styles.logoBox, { backgroundColor: theme.colors.primary }, theme.shadows.lg]}>
          <Sparkles size={36} color={theme.colors.white} />
        </View>
      </View>
      <Text style={[TYPOGRAPHY.h1, styles.title, { color: theme.colors.text }]}>
        Event Organizer
      </Text>
      <Text style={[TYPOGRAPHY.body, styles.subtitle, { color: theme.colors.textSecondary }]}>
        Wedding Planning Partner Portal
      </Text>
      <ActivityIndicator
        size="large"
        color={theme.colors.primary}
        style={styles.spinner}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  logoRing: {
    width: 100,
    height: 100,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBox: {
    width: 76,
    height: 76,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: SPACING.lg,
  },
  subtitle: {
    marginTop: SPACING.xs,
  },
  spinner: {
    marginTop: SPACING.xxl,
  },
});

export default SplashScreen;
