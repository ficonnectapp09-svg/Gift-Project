import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { HelpCircle, ShieldCheck } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import SectionHeader from '../../components/common/SectionHeader';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const FAQS = [
  {
    q: 'How do QR Moi Cards work?',
    a: 'Generate Physical or Digital QR Moi cards, assign them to guests, and let your assigned Moi Collectors scan them at the wedding counter.',
  },
  {
    q: 'Are Bride and Groom family records kept private?',
    a: 'Yes. Bride Family and Groom Family guest lists, Moi cards, and financial records are isolated by backend permissions.',
  },
  {
    q: 'What happens if internet drops at the venue?',
    a: 'The app shows an offline banner and disables final Moi submission while offline so duplicate financial records cannot occur.',
  },
];

const HelpSupportScreen = () => {
  const { theme } = useTheme();

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Help & Support" subtitle="Wedding Family & Moi guide" showBack />

      <View
        style={[
          styles.hero,
          { backgroundColor: theme.colors.primaryLight, borderColor: theme.colors.border },
        ]}>
        <ShieldCheck size={24} color={theme.colors.primary} />
        <View style={styles.heroText}>
          <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>
            Verified Wedding Platform Support
          </Text>
          <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary }]}>
            Contact your Event Organizer or Platform Admin for account or settlement assistance.
          </Text>
        </View>
      </View>

      <SectionHeader title="Frequently Asked Questions" />
      {FAQS.map((item) => (
        <View
          key={item.q}
          style={[
            styles.card,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            theme.shadows.sm,
          ]}>
          <View style={styles.qRow}>
            <HelpCircle size={16} color={theme.colors.primary} />
            <Text style={[TYPOGRAPHY.subtitle, styles.qText, { color: theme.colors.text }]}>
              {item.q}
            </Text>
          </View>
          <Text style={[TYPOGRAPHY.body, styles.aText, { color: theme.colors.textSecondary }]}>
            {item.a}
          </Text>
        </View>
      ))}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  heroText: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  qRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qText: {
    marginLeft: SPACING.xs + 2,
    flex: 1,
  },
  aText: {
    marginTop: SPACING.xs + 2,
  },
});

export default HelpSupportScreen;
