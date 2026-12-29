import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { launchImageLibrary } from 'react-native-image-picker';
import { Camera, Edit3, HelpCircle, LogOut, Settings, User } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import DetailRow from '../../components/common/DetailRow';
import StatusBadge from '../../components/common/StatusBadge';
import SectionHeader from '../../components/common/SectionHeader';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ConfirmModal from '../../components/modals/ConfirmModal';
import { useTheme } from '../../context/ThemeContext';
import { fetchProfile } from '../../redux/slices/profileSlice';
import { logoutOrganizer } from '../../redux/slices/authSlice';
import { resetDashboard } from '../../redux/slices/dashboardSlice';
import { resetNotifications } from '../../redux/slices/notificationsSlice';
import { profileService } from '../../services/profileService';
import { PROFILE_ROUTES } from '../../constants/routes';
import { formatDate, maskSensitiveValue } from '../../utils/formatters';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const ProfileScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const dispatch = useDispatch();
  const { profile, isLoading, error } = useSelector((state) => state.profile);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);

  const loadProfile = useCallback(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleChangePhoto = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        quality: 0.8,
      });
      if (result.didCancel || !result.assets?.[0]) {
        return;
      }
      setIsUploadingPhoto(true);
      await profileService.uploadProfilePhoto(result.assets[0]);
      await dispatch(fetchProfile());
    } catch (err) {
      Alert.alert('Upload Failed', err?.message || 'Unable to update profile photo.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLogoutVisible(false);
    dispatch(resetDashboard());
    dispatch(resetNotifications());
    await dispatch(logoutOrganizer());
  };

  if (isLoading && !profile) {
    return (
      <ScreenWrapper>
        <AppHeader title="Profile" />
        <LoadingState message="Loading organizer profile..." />
      </ScreenWrapper>
    );
  }

  const bank = profile?.bankAccount || {};
  const kyc = profile?.kyc || {};

  return (
    <ScreenWrapper scrollable refreshing={isLoading} onRefresh={loadProfile}>
      <AppHeader
        title="Profile"
        subtitle="Account, bank & verification"
        rightAction={
          <>
            <ThemeToggleButton compact />
            <TouchableOpacity
              onPress={() => navigation.navigate(PROFILE_ROUTES.SETTINGS)}
              activeOpacity={0.8}
              accessibilityLabel="Settings"
              style={[
                styles.iconBtn,
                {
                  backgroundColor: theme.colors.surfaceAlt,
                  borderColor: theme.colors.border,
                },
              ]}>
              <Settings size={18} color={theme.colors.text} />
            </TouchableOpacity>
          </>
        }
      />

      {Boolean(error) && <ErrorState compact message={error} onRetry={loadProfile} />}

      {/* Avatar & Identity Card */}
      <View
        style={[
          styles.avatarCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
          theme.shadows.md,
        ]}>
        <TouchableOpacity
          onPress={handleChangePhoto}
          disabled={isUploadingPhoto}
          activeOpacity={0.85}
          style={[styles.avatarRing, { borderColor: theme.colors.primarySoft }]}>
          {profile?.profilePhotoUrl || profile?.avatarUrl ? (
            <Image
              source={{ uri: profile.profilePhotoUrl || profile.avatarUrl }}
              style={styles.avatar}
            />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: theme.colors.primarySoft }]}>
              <User size={34} color={theme.colors.primary} />
            </View>
          )}
          <View
            style={[
              styles.cameraBadge,
              { backgroundColor: theme.colors.primary, borderColor: theme.colors.surface },
            ]}>
            <Camera size={14} color={theme.colors.white} />
          </View>
        </TouchableOpacity>

        <Text style={[TYPOGRAPHY.h2, styles.nameText, { color: theme.colors.text }]}>
          {profile?.fullName || profile?.name || 'Event Organizer'}
        </Text>
        <Text style={[TYPOGRAPHY.caption, styles.contactText, { color: theme.colors.textSecondary }]}>
          {profile?.email || profile?.mobileNumber || '—'}
        </Text>
        <View style={styles.badgeWrap}>
          <StatusBadge status={profile?.verificationStatus || 'pending'} />
        </View>

        <PrimaryButton
          title="Edit Profile"
          variant="secondary"
          icon={<Edit3 size={16} color={theme.colors.primary} />}
          onPress={() => navigation.navigate(PROFILE_ROUTES.EDIT_PROFILE)}
          style={styles.editBtn}
        />
      </View>

      <SectionHeader title="Personal Information" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Full Name" value={profile?.fullName || profile?.name} />
        <DetailRow label="Mobile Number" value={profile?.mobileNumber || profile?.phone} />
        <DetailRow label="Email Address" value={profile?.email} />
        <DetailRow
          label="Date of Birth"
          value={profile?.dateOfBirth ? formatDate(profile.dateOfBirth) : '—'}
        />
        <DetailRow label="Address" value={profile?.address} isLast />
      </View>

      <SectionHeader title="Bank Account Details" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Account Holder" value={bank.accountHolderName} />
        <DetailRow label="Bank Name" value={bank.bankName} />
        <DetailRow
          label="Account Number"
          value={maskSensitiveValue(bank.accountNumber)}
        />
        <DetailRow label="IFSC / Routing" value={bank.ifscCode || bank.routingCode} isLast />
      </View>

      <SectionHeader title="KYC & Verification" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <DetailRow label="Document Type" value={kyc.documentType} />
        <DetailRow
          label="Document Number"
          value={maskSensitiveValue(kyc.documentNumber)}
        />
        <DetailRow
          label="KYC Status"
          rightElement={<StatusBadge status={kyc.status || profile?.verificationStatus} />}
          isLast
        />
      </View>

      <View style={styles.footerActions}>
        <PrimaryButton
          title="Support Tickets"
          variant="outline"
          icon={<HelpCircle size={18} color={theme.colors.text} />}
          onPress={() => navigation.navigate(PROFILE_ROUTES.SUPPORT_LIST)}
        />
        <PrimaryButton
          title="Logout"
          variant="danger"
          icon={<LogOut size={18} color={theme.colors.white} />}
          onPress={() => setLogoutVisible(true)}
        />
      </View>

      <ConfirmModal
        visible={logoutVisible}
        title="Confirm Logout"
        message="Are you sure you want to sign out of your Event Organizer account?"
        confirmLabel="Logout"
        confirmVariant="danger"
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutVisible(false)}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
    marginBottom: SPACING.sm,
    alignItems: 'center',
  },
  avatarRing: {
    position: 'relative',
    padding: 4,
    borderRadius: RADIUS.full,
    borderWidth: 3,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },
  avatarPlaceholder: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameText: {
    marginTop: SPACING.md,
  },
  contactText: {
    marginTop: 2,
  },
  badgeWrap: {
    marginTop: SPACING.sm,
  },
  editBtn: {
    width: '100%',
    marginTop: SPACING.lg,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  footerActions: {
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
});

export default ProfileScreen;
