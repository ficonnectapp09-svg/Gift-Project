import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Edit3,
  Globe,
  Handshake,
  HelpCircle,
  Lock,
  LogOut,
  MapPin,
  Moon,
  Receipt,
  Shield,
  User,
  Users,
} from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ConfirmationDialog, PrimaryButton, ProfileMenuItem, ScreenWrapper } from '../components/ui';

export default function ProfileScreen({ navigation }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, isDark, toggleTheme, language, setLanguage, t } = useTheme();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <ScreenWrapper title={t('profile')} headerVariant="light">
      {/* Profile Header Card */}
      <View style={[styles.headerCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: theme.colors.primary }]}>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>
            {(user?.name || 'G').charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: theme.colors.text }]}>
            {isAuthenticated ? user?.name || 'User Profile' : 'Guest User'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {isAuthenticated ? `${user?.phone || user?.email}` : 'Sign in to access your profile & lifetime history'}
            </Text>
            {isAuthenticated && <CheckCircle2 color={theme.colors.success} size={14} />}
          </View>
        </View>
        {isAuthenticated && (
          <TouchableOpacity onPress={() => navigation.navigate('PersonalInfo')} style={{ padding: 6 }}>
            <Edit3 color={theme.colors.primary} size={20} />
          </TouchableOpacity>
        )}
      </View>

      {!isAuthenticated ? (
        <PrimaryButton title={t('login')} onPress={() => navigation.navigate('Login')} />
      ) : (
        <View style={styles.menuList}>
          <ProfileMenuItem spaced icon={<User color={theme.colors.primary} size={19} />} label="Personal Information" onPress={() => navigation.navigate('PersonalInfo')} />
          <ProfileMenuItem spaced icon={<Users color={theme.colors.primary} size={19} />} label="Family Details" onPress={() => navigation.navigate('FamilyDetails')} />
          <ProfileMenuItem spaced icon={<MapPin color={theme.colors.primary} size={19} />} label="Address Details" onPress={() => navigation.navigate('AddressDetails')} />
          <ProfileMenuItem spaced icon={<Calendar color={theme.colors.primary} size={19} />} label="My Events" onPress={() => navigation.navigate('MyEventHistory')} />
          <ProfileMenuItem spaced icon={<Handshake color={theme.colors.primary} size={19} />} label="Gift Relationships" onPress={() => navigation.navigate('GiftRelationships')} />
          <ProfileMenuItem spaced icon={<Receipt color={theme.colors.primary} size={19} />} label="Payments & Receipts" onPress={() => navigation.navigate('History')} />
          <ProfileMenuItem spaced icon={<Bell color={theme.colors.primary} size={19} />} label="Notification Preferences" onPress={() => navigation.navigate('Notifications')} />
          <ProfileMenuItem spaced icon={<Lock color={theme.colors.primary} size={19} />} label="Account Security" onPress={() => navigation.navigate('AccountSecurity')} />
        </View>
      )}

      <View style={styles.menuList}>
        <ProfileMenuItem
          spaced
          icon={<Globe color={theme.colors.primary} size={19} />}
          label="Language"
          rightText={language === 'en' ? 'English' : 'தமிழ்'}
          onPress={() => setLanguage(language === 'en' ? 'ta' : 'en')}
        />
        <ProfileMenuItem
          spaced
          icon={<Moon color={theme.colors.primary} size={19} />}
          label="Appearance"
          rightText={isDark ? 'Dark' : 'Light'}
          onPress={toggleTheme}
        />
        <ProfileMenuItem spaced icon={<HelpCircle color={theme.colors.primary} size={19} />} label="Help & Support" onPress={() => navigation.navigate('HelpPrivacy')} />
        <ProfileMenuItem spaced icon={<Shield color={theme.colors.primary} size={19} />} label="Privacy" onPress={() => navigation.navigate('HelpPrivacy')} />
        {isAuthenticated && (
          <ProfileMenuItem
            spaced
            icon={<LogOut color={theme.colors.danger} size={19} />}
            label={t('logout')}
            danger
            onPress={() => setConfirmLogout(true)}
          />
        )}
      </View>

      <ConfirmationDialog
        visible={confirmLogout}
        title="Logout"
        message="Your permanent history stays safely stored on the Gift Project server. Sign out now?"
        confirmLabel="Logout"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          logout();
        }}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  headerCard: { borderRadius: 18, borderWidth: 1, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 18, fontWeight: '800' },
  menuList: { gap: 10 },
});
