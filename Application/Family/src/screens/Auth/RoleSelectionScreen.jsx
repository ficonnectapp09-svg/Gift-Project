import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight, QrCode, Users } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import FamilyLogo from '../../components/common/FamilyLogo';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import { useTheme } from '../../context/ThemeContext';
import { AUTH_ROUTES } from '../../constants/routes';
import { FAMILY_SIDES, USER_ROLES } from '../../constants/roles';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const ROLE_CARDS = [
  {
    role: USER_ROLES.BRIDE_FAMILY,
    side: FAMILY_SIDES.BRIDE,
    title: 'Bride Family',
    description: 'Manage Bride side wedding, guests, Moi cards & gifts',
    icon: Users,
    accent: '#7A1330',
    tint: '#FBF0F3',
  },
  {
    role: USER_ROLES.GROOM_FAMILY,
    side: FAMILY_SIDES.GROOM,
    title: 'Groom Family',
    description: 'Manage Groom side wedding, guests, Moi cards & gifts',
    icon: Users,
    accent: '#0E5A3E',
    tint: '#EBF7F2',
  },
  {
    role: USER_ROLES.BRIDE_COLLECTOR,
    side: FAMILY_SIDES.BRIDE,
    title: 'Bride Moi Collector',
    description: 'Scan QR cards & collect Moi for Bride side',
    icon: QrCode,
    accent: '#9A2546',
    tint: '#FDF7E7',
  },
  {
    role: USER_ROLES.GROOM_COLLECTOR,
    side: FAMILY_SIDES.GROOM,
    title: 'Groom Moi Collector',
    description: 'Scan QR cards & collect Moi for Groom side',
    icon: QrCode,
    accent: '#157350',
    tint: '#EBF7F2',
  },
];

const RoleSelectionScreen = ({ navigation }) => {
  const { theme, setFamilySide } = useTheme();

  const handleSelectRole = (item) => {
    setFamilySide(item.side);
    navigation.navigate(AUTH_ROUTES.LOGIN, { selectedRole: item.role, roleTitle: item.title });
  };

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.container}>
      <View style={styles.topActions}>
        <ThemeToggleButton compact={false} />
      </View>

      <View style={styles.header}>
        <FamilyLogo size={68} showTitle={false} />
        <Text style={[TYPOGRAPHY.h1, styles.title, { color: theme.colors.text }]}>
          Choose Your Role
        </Text>
        <Text style={[TYPOGRAPHY.body, styles.subtitle, { color: theme.colors.textSecondary }]}>
          Select your wedding portal to sign in
        </Text>
      </View>

      <View style={styles.cards}>
        {ROLE_CARDS.map((item) => {
          const Icon = item.icon;
          return (
            <TouchableOpacity
              key={item.role}
              activeOpacity={0.82}
              onPress={() => handleSelectRole(item)}
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
                theme.shadows.sm,
              ]}>
              <View style={[styles.iconBox, { backgroundColor: item.tint }]}>
                <Icon size={22} color={item.accent} />
              </View>
              <View style={styles.cardText}>
                <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>{item.title}</Text>
                <Text style={[TYPOGRAPHY.caption, styles.cardDesc, { color: theme.colors.textSecondary }]}>
                  {item.description}
                </Text>
              </View>
              <ChevronRight size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          );
        })}
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: SPACING.xl,
  },
  topActions: {
    alignItems: 'flex-end',
  },
  header: {
    alignItems: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  title: {
    marginTop: SPACING.md,
  },
  subtitle: {
    marginTop: 4,
    textAlign: 'center',
  },
  cards: {
    gap: SPACING.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  cardText: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  cardDesc: {
    marginTop: 2,
  },
});

export default RoleSelectionScreen;
