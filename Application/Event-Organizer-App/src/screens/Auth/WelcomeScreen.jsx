import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Award, ShieldCheck, Share2, TrendingUp } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';
import { AUTH_ROUTES } from '../../constants/routes';
import { preferencesStorage } from '../../storage/preferencesStorage';

const HIGHLIGHTS = [
  {
    icon: Share2,
    title: 'Seamless Family Referrals',
    description: 'Share your verified referral code or QR directly with bride and groom families.',
  },
  {
    icon: TrendingUp,
    title: 'Real-Time Wedding Tracking',
    description: 'Monitor family verification, wedding milestones, and progress in one place.',
  },
  {
    icon: Award,
    title: 'Transparent Commissions & Payouts',
    description: 'Track eligible commissions, request settlements, and view payment history.',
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
            Official Organizer App
          </Text>
        </View>
        <ThemeToggleButton compact={false} />
      </View>

      <View style={styles.hero}>
        <Text style={[TYPOGRAPHY.h1, { color: theme.colors.text }]}>
          Manage Referrals, Weddings & Earnings
        </Text>
        <Text style={[TYPOGRAPHY.body, styles.heroSubtitle, { color: theme.colors.textSecondary }]}>
          A dedicated workspace for Event Organizers on Gift Project.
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
        <PrimaryButton title="Sign In to Organizer Account" onPress={handleGetStarted} />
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
