import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const LegalInfoScreen = ({ route }) => {
  const { theme } = useTheme();
  const isPrivacy = route?.params?.type === 'privacy';
  const title = isPrivacy ? 'Privacy Information' : 'Terms and Conditions';

  return (
    <ScreenWrapper scrollable>
      <AppHeader title={title} showBack />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}>
        <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text, marginBottom: SPACING.sm }]}>
          {title}
        </Text>
        <Text style={[TYPOGRAPHY.body, { color: theme.colors.textSecondary }]}>
          {isPrivacy
            ? 'The Event Organizer Mobile Application stores authentication credentials securely in native device storage (Keychain on iOS, Keystore on Android) and communicates exclusively with the authorized Event Organizer Backend over HTTPS. Organizer profile, referral, family, wedding, and payout data are accessed strictly according to backend authorization rules.'
            : 'Use of the Event Organizer Mobile Application is governed by your Event Organizer Partner Agreement on Gift Project. Commission eligibility, settlement approvals, and payout disbursements are determined exclusively by the authorized backend platform rules.'}
        </Text>
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginTop: SPACING.md,
  },
});

export default LegalInfoScreen;
