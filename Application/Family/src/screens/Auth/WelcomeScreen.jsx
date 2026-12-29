import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gift, QrCode, ShieldCheck, Users } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { AUTH_ROUTES } from '../../constants/routes';
import { preferencesStorage } from '../../storage/preferencesStorage';

const HIGHLIGHTS = [
  {
    icon: Users,
    title: 'Bride & Groom Family Portals',
    description: 'Manage guests, invitations, RSVP, attendance, and family-side privacy independently.',
  },
  {
    icon: QrCode,
    title: 'Digital & Physical QR Moi Cards',
    description: 'Generate secure QR Moi cards, assign guests, and collect cash or digital Moi rapidly.',
  },
  {
    icon: Gift,
    title: 'Gifts, Gold & Honeymoon Registry',
    description: 'Track household gifts, gold contributions, and honeymoon sponsorships in one place.',
  },
];

const WelcomeScreen = ({ navigation }) => {
  const { theme } = useTheme();

  const handleGetStarted = async () => {
    await preferencesStorage.setSeenWelcome();
    navigation.replace(AUTH_ROUTES.LOGIN);
  };

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <View style={[styles.badge, { backgroundColor: theme.colors.primaryLight }]}>
          <ShieldCheck size={16} color={theme.colors.primary} />
          <Text style={[TYPOGRAPHY.captionMedium, styles.badgeText, { color: theme.colors.primary }]}>
            Gift Project
          </Text>
        </View>
        <ThemeToggleButton compact={false} />
      </View>

      <View style={styles.hero}>
        <Text style={[TYPOGRAPHY.h1, { color: theme.colors.text }]}>
          Traditional Indian Weddings, Digitized
        </Text>
        <Text style={[TYPOGRAPHY.body, styles.heroSubtitle, { color: theme.colors.textSecondary }]}>
          Unified mobile app for Bride Family, Groom Family, and Moi Collectors.
        </Text>
      </View>

      <View style={styles.list}>
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <View
              key={item.title}
              style={[
                styles.featureCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
                theme.shadows.sm,
              ]}>
              <View style={[styles.iconBox, { backgroundColor: theme.colors.primarySoft }]}>
                <Icon size={20} color={theme.colors.primary} />
              </View>
              <View style={styles.featureText}>
                <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>{item.title}</Text>
                <Text style={[TYPOGRAPHY.caption, styles.featureDesc, { color: theme.colors.textSecondary }]}>
                  {item.description}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.footer}>
        <PrimaryButton title="Sign In to Continue" onPress={handleGetStarted} />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'space-between',
    paddingVertical: SPACING.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
  },
  hero: {
    marginTop: SPACING.xl,
  },
  heroSubtitle: {
    marginTop: SPACING.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
  },
  badgeText: {
    marginLeft: 6,
  },
  list: {
    marginVertical: SPACING.xl,
    gap: SPACING.md,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  featureText: {
    flex: 1,
  },
  featureDesc: {
    marginTop: 3,
  },
  footer: {
    marginTop: SPACING.md,
  },
});

export default WelcomeScreen;
