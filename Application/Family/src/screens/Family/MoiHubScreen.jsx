import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight, PlusCircle, QrCode, UserCheck, Wallet } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import { useTheme } from '../../context/ThemeContext';
import { FAMILY_ROUTES } from '../../constants/routes';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const MoiHubScreen = ({ navigation }) => {
  const { theme } = useTheme();

  const items = [
    {
      title: 'QR Moi Cards',
      subtitle: 'View, assign, activate, block, or share physical & digital Moi cards',
      icon: QrCode,
      route: FAMILY_ROUTES.MOI_CARDS,
    },
    {
      title: 'Generate Moi Cards',
      subtitle: 'Create individual or bulk QR Moi cards with custom colours',
      icon: PlusCircle,
      route: FAMILY_ROUTES.GENERATE_MOI_CARDS,
    },
    {
      title: 'Moi Collections',
      subtitle: 'Track Cash, Digital, QR Card & Manual Moi transactions',
      icon: Wallet,
      route: FAMILY_ROUTES.MOI_COLLECTIONS,
    },
    {
      title: 'Moi Collectors',
      subtitle: 'Invite, assign, activate, or suspend family-side Moi collectors',
      icon: UserCheck,
      route: FAMILY_ROUTES.COLLECTORS_LIST,
    },
  ];

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Moi Management" subtitle="Cards, collections & collectors" />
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
                <Icon size={22} color={theme.colors.primary} />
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
    gap: SPACING.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  iconBox: {
    width: 46,
    height: 46,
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

export default MoiHubScreen;
