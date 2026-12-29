import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, Gift, HeartHandshake, QrCode, Users } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import { useTheme } from '../../context/ThemeContext';
import { AUTH_ROUTES } from '../../constants/routes';
import { preferencesStorage } from '../../storage/preferencesStorage';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const SLIDES = [
  {
    icon: HeartHandshake,
    title: 'Manage Your Wedding',
    description:
      'Keep Bride & Groom wedding profiles, countdowns, venues, and family records organized effortlessly.',
  },
  {
    icon: QrCode,
    title: 'Digital Moi Collection',
    description:
      'Create QR Moi cards, collect cash or digital Moi, and track every contribution in real time.',
  },
  {
    icon: Users,
    title: 'Manage Guests & Invitations',
    description:
      'Organize guest groups, send digital invitations, monitor RSVP responses, and track attendance.',
  },
  {
    icon: Gift,
    title: 'Gifts & Sponsorships',
    description:
      'Manage household gift registries, gold contributions, and honeymoon travel sponsorships transparently.',
  },
  {
    icon: Calendar,
    title: 'Events & Reports',
    description:
      'Schedule wedding events, monitor collector performance, and review verified financial reports.',
  },
];

const OnboardingScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [index, setIndex] = useState(0);

  const slide = SLIDES[index];
  const Icon = slide.icon;
  const isFirst = index === 0;
  const isLast = index === SLIDES.length - 1;

  const finishOnboarding = async () => {
    await preferencesStorage.setSeenWelcome();
    navigation.replace(AUTH_ROUTES.ROLE_SELECTION);
  };

  return (
    <ScreenWrapper contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.textMuted }]}>
          {index + 1} / {SLIDES.length}
        </Text>
        <TouchableOpacity onPress={finishOnboarding} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={[TYPOGRAPHY.bodyMedium, { color: theme.colors.primary }]}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.centerContent}>
        <View
          style={[
            styles.illustrationCard,
            { backgroundColor: theme.colors.secondaryLight, borderColor: theme.colors.goldBorder },
            theme.shadows.md,
          ]}>
          <View style={[styles.iconCircle, { backgroundColor: theme.colors.primary }]}>
            <Icon size={44} color={theme.colors.white} />
          </View>
        </View>

        <Text style={[TYPOGRAPHY.h1, styles.title, { color: theme.colors.text }]}>
          {slide.title}
        </Text>
        <Text style={[TYPOGRAPHY.body, styles.desc, { color: theme.colors.textSecondary }]}>
          {slide.description}
        </Text>

        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.title}
              style={[
                styles.dot,
                idx === index && styles.dotActive,
                {
                  backgroundColor: idx === index ? theme.colors.primary : theme.colors.border,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.footerRow}>
        {!isFirst && (
          <SecondaryButton
            title="Previous"
            onPress={() => setIndex((prev) => Math.max(0, prev - 1))}
            style={styles.navBtn}
          />
        )}
        <PrimaryButton
          title={isLast ? 'Get Started' : 'Next'}
          onPress={() => (isLast ? finishOnboarding() : setIndex((prev) => prev + 1))}
          style={styles.navBtn}
        />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    padding: SPACING.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  centerContent: {
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
  },
  illustrationCard: {
    width: 168,
    height: 168,
    borderRadius: RADIUS.xxl,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xxl,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
  },
  desc: {
    textAlign: 'center',
    marginTop: SPACING.sm,
    lineHeight: 22,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.xl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.full,
  },
  dotActive: {
    width: 22,
  },
  footerRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  navBtn: {
    flex: 1,
  },
});

export default OnboardingScreen;
