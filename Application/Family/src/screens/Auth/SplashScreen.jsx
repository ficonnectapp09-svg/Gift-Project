import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, StatusBar, StyleSheet, Text, View } from 'react-native';
import FamilyLogo from '../../components/common/FamilyLogo';
import { useTheme } from '../../context/ThemeContext';
import { AUTH_ROUTES } from '../../constants/routes';
import { preferencesStorage } from '../../storage/preferencesStorage';
import { SPACING, TYPOGRAPHY } from '../../theme/theme';

const SplashScreen = ({ navigation, isBootstrapping }) => {
  const { theme } = useTheme();
  const scaleAnim = useRef(new Animated.Value(0.86)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  useEffect(() => {
    if (isBootstrapping) {
      return;
    }
    let mounted = true;
    const timer = setTimeout(() => {
      preferencesStorage.hasSeenWelcome().then((seen) => {
        if (!mounted) {
          return;
        }
        navigation.replace(seen ? AUTH_ROUTES.ROLE_SELECTION : AUTH_ROUTES.ONBOARDING);
      });
    }, 650);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [isBootstrapping, navigation]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.heroBg }]}>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.heroBg} />
      <Animated.View style={[styles.center, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <FamilyLogo
          size={92}
          title="Family"
          subtitle="Gift Project — Family"
          lightText
        />
        <Text style={[TYPOGRAPHY.caption, styles.tagline, { color: theme.colors.heroTextMuted }]}>
          Manage Your Wedding Guests, Moi, Gifts & Events — All in One Place
        </Text>
      </Animated.View>
      <ActivityIndicator size="small" color={theme.colors.secondary} style={styles.spinner} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
  },
  center: {
    alignItems: 'center',
  },
  tagline: {
    marginTop: SPACING.lg,
    textAlign: 'center',
    maxWidth: 260,
  },
  spinner: {
    position: 'absolute',
    bottom: 56,
  },
});

export default SplashScreen;
