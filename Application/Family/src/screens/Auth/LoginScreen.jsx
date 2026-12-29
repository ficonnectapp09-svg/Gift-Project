import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, KeyRound, Mail, Smartphone } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import FamilyLogo from '../../components/common/FamilyLogo';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validateIdentifier, validatePassword } from '../../utils/validators';
import {
  clearAuthError,
  clearSessionExpiredNotice,
  loginUser,
} from '../../store/slices/authSlice';
import { AUTH_ROUTES } from '../../constants/routes';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const DEMO_ACCOUNTS = [
  { label: 'Bride Family', email: 'bride.family@wedding.com' },
  { label: 'Groom Family', email: 'groom.family@wedding.com' },
  { label: 'Bride Collector', email: 'bride.collector@wedding.com' },
  { label: 'Groom Collector', email: 'groom.collector@wedding.com' },
];

const LoginScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const dispatch = useDispatch();
  const { isLoading, error, sessionExpiredNotice } = useSelector((state) => state.auth);
  const roleTitle = route?.params?.roleTitle;

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
      dispatch(clearSessionExpiredNotice());
    };
  }, [dispatch]);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    { identifier: '', password: '' },
    (formValues) => {
      const nextErrors = {};
      const idErr = validateIdentifier(formValues.identifier);
      if (idErr) {
        nextErrors.identifier = idErr;
      }
      const passErr = validatePassword(formValues.password, 6);
      if (passErr) {
        nextErrors.password = passErr;
      }
      return nextErrors;
    },
  );

  const handleLogin = () => {
    if (!validateAll()) {
      return;
    }
    dispatch(
      loginUser({
        email: values.identifier.trim(),
        identifier: values.identifier.trim(),
        password: values.password,
      }),
    );
  };

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <TouchableOpacity
          onPress={() => navigation.navigate(AUTH_ROUTES.ROLE_SELECTION)}
          style={[styles.backBtn, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <ArrowLeft size={18} color={theme.colors.text} />
        </TouchableOpacity>
        <ThemeToggleButton compact={false} />
      </View>

      <View style={styles.header}>
        <FamilyLogo size={68} showTitle={false} />
        <Text style={[TYPOGRAPHY.h1, styles.title, { color: theme.colors.text }]}>
          Login to Family
        </Text>
        <Text style={[TYPOGRAPHY.body, styles.subtitle, { color: theme.colors.textSecondary }]}>
          {roleTitle ? `Selected: ${roleTitle}` : 'Sign in with your mobile number or email'}
        </Text>
      </View>

      {(Boolean(error) || sessionExpiredNotice) && (
        <ErrorState
          compact
          message={error || 'Your session has expired. Please sign in again.'}
        />
      )}

      <View
        style={[
          styles.formCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
          theme.shadows.md,
        ]}>
        <FormInput
          label="Mobile Number or Email"
          value={values.identifier}
          onChangeText={(text) => setFieldValue('identifier', text)}
          onBlur={() => setFieldTouched('identifier')}
          placeholder="+91 98765 43210 or email"
          autoCapitalize="none"
          keyboardType="email-address"
          returnKeyType="next"
          leftIcon={<Mail size={18} color={theme.colors.textMuted} />}
          error={errors.identifier}
        />

        <FormInput
          label="Password"
          value={values.password}
          onChangeText={(text) => setFieldValue('password', text)}
          onBlur={() => setFieldTouched('password')}
          placeholder="Enter your password"
          secureTextEntry
          autoCapitalize="none"
          returnKeyType="done"
          onSubmitEditing={handleLogin}
          leftIcon={<KeyRound size={18} color={theme.colors.textMuted} />}
          error={errors.password}
        />

        <TouchableOpacity
          onPress={() => navigation.navigate(AUTH_ROUTES.FORGOT_PASSWORD)}
          style={styles.forgotLink}>
          <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.primary }]}>
            Forgot Password?
          </Text>
        </TouchableOpacity>

        <PrimaryButton
          title="Login"
          onPress={handleLogin}
          loading={isLoading}
          style={styles.submitBtn}
        />

        <SecondaryButton
          title="Sign In with OTP"
          size="sm"
          icon={<Smartphone size={16} color={theme.colors.primary} />}
          onPress={() =>
            navigation.navigate(AUTH_ROUTES.OTP_VERIFICATION, {
              identifier: values.identifier.trim(),
            })
          }
          style={styles.otpBtn}
        />

        {__DEV__ && (
          <View style={[styles.demoSection, { borderTopColor: theme.colors.divider }]}>
            <Text style={[TYPOGRAPHY.overline, styles.demoHeading, { color: theme.colors.textMuted }]}>
              QUICK DEMO LOGIN (4 ROLES)
            </Text>
            <View style={styles.demoGrid}>
              {DEMO_ACCOUNTS.map((acc) => (
                <TouchableOpacity
                  key={acc.email}
                  disabled={isLoading}
                  activeOpacity={0.8}
                  onPress={() => {
                    setFieldValue('identifier', acc.email);
                    setFieldValue('password', 'Password@123');
                    dispatch(
                      loginUser({
                        email: acc.email,
                        identifier: acc.email,
                        password: 'Password@123',
                      }),
                    );
                  }}
                  style={[
                    styles.demoBtn,
                    {
                      backgroundColor: theme.colors.primaryLight,
                      borderColor: theme.colors.border,
                    },
                  ]}>
                  <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.primary }]}>
                    {acc.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  title: {
    marginTop: SPACING.sm,
  },
  subtitle: {
    marginTop: 4,
    textAlign: 'center',
  },
  formCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: SPACING.md,
  },
  submitBtn: {
    marginTop: SPACING.xs,
  },
  otpBtn: {
    marginTop: SPACING.sm,
  },
  demoSection: {
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  demoHeading: {
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  demoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  demoBtn: {
    width: '48%',
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
  },
});

export default LoginScreen;
