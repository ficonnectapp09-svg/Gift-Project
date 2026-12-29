import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  BarChart3,
  Bell,
  Calendar,
  CalendarCheck,
  ChevronRight,
  HeartHandshake,
  HelpCircle,
  Settings,
  User,
  UserCheck,
} from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import { useTheme } from '../../context/ThemeContext';
import { FAMILY_ROUTES } from '../../constants/routes';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const FamilyMoreScreen = ({ navigation }) => {
  const { theme } = useTheme();

  const items = [
    {
      title: 'Wedding Profile',
      subtitle: 'Bride & groom details, venue & family contact',
      icon: HeartHandshake,
      route: FAMILY_ROUTES.WEDDING_PROFILE,
    },
    {
      title: 'Moi Collectors',
      subtitle: 'Manage & monitor assigned Moi collectors',
      icon: UserCheck,
      route: FAMILY_ROUTES.COLLECTORS_LIST,
    },
    {
      title: 'Events & Schedule',
      subtitle: 'Ceremonies, reception & wedding reminders',
      icon: Calendar,
      route: FAMILY_ROUTES.EVENTS,
    },
    {
      title: 'Invitations, RSVP & Attendance',
      subtitle: 'Digital/physical invites, RSVP & guest check-ins',
      icon: CalendarCheck,
      route: FAMILY_ROUTES.INVITATIONS,
    },
    {
      title: 'Reports & Exports',
      subtitle: 'Guest, Moi card, collection, gold & gift reports',
      icon: BarChart3,
      route: FAMILY_ROUTES.REPORTS,
    },
    {
      title: 'Notifications',
      subtitle: 'Real-time alerts and collection updates',
      icon: Bell,
      route: FAMILY_ROUTES.NOTIFICATIONS,
    },
    {
      title: 'Family Profile',
      subtitle: 'Account details and verification status',
      icon: User,
      route: FAMILY_ROUTES.PROFILE,
    },
    {
      title: 'Help & Support',
      subtitle: 'Platform guide & FAQs',
      icon: HelpCircle,
      route: FAMILY_ROUTES.SUPPORT,
    },
    {
      title: 'Settings & Theme',
      subtitle: 'Light mode, Dark mode, password & logout',
      icon: Settings,
      route: FAMILY_ROUTES.SETTINGS,
    },
  ];

  return (
    <ScreenWrapper scrollable>
      <AppHeader
        title="More"
        subtitle="Wedding administration"
        rightAction={<ThemeToggleButton compact />}
      />
      <View style={styles.list}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <TouchableOpacity
              key={item.title}
              activeOpacity={0.8}
              onPress={() => navigation.navigate(item.route)}
              style={[
                styles.card,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                theme.shadows.sm,
              ]}>
              <View style={[styles.iconBox, { backgroundColor: theme.colors.primarySoft }]}>
                <Icon size={20} color={theme.colors.primary} />
              </View>
              <View style={styles.textWrap}>
                <Text style={[TYPOGRAPHY.subtitle, { color: theme.colors.text }]}>{item.title}</Text>
                <Text style={[TYPOGRAPHY.caption, styles.subtitle, { color: theme.colors.textSecondary }]}>
                  {item.subtitle}
                </Text>
              </View>
              <ChevronRight size={18} color={theme.colors.textMuted} />
            </TouchableOpacity>
          );
        })}
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  list: {
    gap: SPACING.sm + 2,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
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
  textWrap: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  subtitle: {
    marginTop: 2,
  },
});

export default FamilyMoreScreen;
