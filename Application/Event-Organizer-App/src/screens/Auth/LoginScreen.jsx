import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { KeyRound, Mail } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validateIdentifier, validatePassword } from '../../validations/validators';
import {
  clearAuthError,
  clearSessionExpiredNotice,
  loginOrganizer,
} from '../../redux/slices/authSlice';
import { AUTH_ROUTES } from '../../constants/routes';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const LoginScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const dispatch = useDispatch();
  const { isLoading, error, sessionExpiredNotice } = useSelector((state) => state.auth);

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
      loginOrganizer({
        identifier: values.identifier.trim(),
        password: values.password,
      }),
    );
  };

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <Image
          source={require('../../assets/logo.png')}
          style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: '#fff' }}
          resizeMode="contain"
        />
        <ThemeToggleButton compact={false} />
      </View>

      <View style={styles.header}>
        <Text style={[TYPOGRAPHY.h1, { color: theme.colors.text }]}>
          Organizer Sign In
        </Text>
        <Text style={[TYPOGRAPHY.body, styles.subtitle, { color: theme.colors.textSecondary }]}>
          Sign in with your registered email or mobile number.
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
          label="Email or Mobile Number"
          value={values.identifier}
          onChangeText={(text) => setFieldValue('identifier', text)}
          onBlur={() => setFieldTouched('identifier')}
          placeholder="organizer@example.com or 9876543210"
          autoCapitalize="none"
          keyboardType="email-address"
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
          title="Sign In"
          onPress={handleLogin}
          loading={isLoading}
          style={styles.submitBtn}
        />

        <View style={[styles.demoSection, { borderTopColor: theme.colors.divider }]}>
          <Text style={[TYPOGRAPHY.overline, styles.demoHeading, { color: theme.colors.textMuted }]}>
            QUICK DEMO LOGIN
          </Text>
          <PrimaryButton
            title="Demo Event Organizer"
            variant="secondary"
            size="sm"
            loading={isLoading}
            onPress={() => {
              setFieldValue('identifier', 'alpha@org.com');
              setFieldValue('password', 'Organizer@123');
              dispatch(
                loginOrganizer({
                  identifier: 'alpha@org.com',
                  password: 'Organizer@123',
                }),
              );
            }}
          />
          <Text style={[TYPOGRAPHY.caption, { color: theme.colors.textSecondary, textAlign: 'center', marginTop: 6 }]}>
            Demo: alpha@org.com / Organizer@123
          </Text>
        </View>
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  header: {
    marginBottom: SPACING.xl,
  },
  subtitle: {
    marginTop: SPACING.xs,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: SPACING.lg,
  },
  submitBtn: {
    marginTop: SPACING.xs,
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
});

export default LoginScreen;
