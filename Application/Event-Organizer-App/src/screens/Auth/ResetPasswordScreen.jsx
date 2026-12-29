import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import {
  validateConfirmPassword,
  validatePassword,
  validateRequired,
} from '../../validations/validators';
import { authService } from '../../services/authService';
import { AUTH_ROUTES } from '../../constants/routes';
import { SPACING, TYPOGRAPHY } from '../../styles/theme';

const ResetPasswordScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const identifier = route?.params?.identifier || '';
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    { otp: '', newPassword: '', confirmPassword: '' },
    (formValues) => {
      const nextErrors = {};
      const otpErr = validateRequired(formValues.otp, 'Verification code');
      if (otpErr) {
        nextErrors.otp = otpErr;
      }
      const passErr = validatePassword(formValues.newPassword, 8);
      if (passErr) {
        nextErrors.newPassword = passErr;
      }
      const confirmErr = validateConfirmPassword(
        formValues.newPassword,
        formValues.confirmPassword,
      );
      if (confirmErr) {
        nextErrors.confirmPassword = confirmErr;
      }
      return nextErrors;
    },
  );

  const handleReset = async () => {
    if (!validateAll()) {
      return;
    }
    setIsSubmitting(true);
    setApiError(null);
    try {
      await authService.resetPassword({
        identifier,
        otp: values.otp.trim(),
        token: values.otp.trim(),
        newPassword: values.newPassword,
      });
      Alert.alert('Password Reset', 'Your password has been updated. Please sign in.', [
        {
          text: 'Sign In',
          onPress: () => navigation.navigate(AUTH_ROUTES.LOGIN),
        },
      ]);
    } catch (error) {
      setApiError(error?.message || 'Unable to reset password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Reset Password" showBack />
      <View style={styles.content}>
        <Text style={[TYPOGRAPHY.body, { color: theme.colors.textSecondary, marginBottom: SPACING.lg }]}>
          Enter the verification code sent to {identifier || 'your account'} and choose a new password.
        </Text>

        {Boolean(apiError) && <ErrorState compact message={apiError} />}

        <FormInput
          label="Verification Code / Token"
          value={values.otp}
          onChangeText={(text) => setFieldValue('otp', text.replace(/\D/g, '').slice(0, 6))}
          onBlur={() => setFieldTouched('otp')}
          placeholder="Enter 6-digit reset code"
          keyboardType="number-pad"
          maxLength={6}
          autoCapitalize="none"
          error={errors.otp}
        />

        <FormInput
          label="New Password"
          value={values.newPassword}
          onChangeText={(text) => setFieldValue('newPassword', text)}
          onBlur={() => setFieldTouched('newPassword')}
          placeholder="Minimum 8 characters"
          secureTextEntry
          autoCapitalize="none"
          error={errors.newPassword}
        />

        <FormInput
          label="Confirm New Password"
          value={values.confirmPassword}
          onChangeText={(text) => setFieldValue('confirmPassword', text)}
          onBlur={() => setFieldTouched('confirmPassword')}
          placeholder="Re-enter new password"
          secureTextEntry
          autoCapitalize="none"
          error={errors.confirmPassword}
        />

        <PrimaryButton
          title="Update Password"
          onPress={handleReset}
          loading={isSubmitting}
          style={styles.btn}
        />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: SPACING.lg,
  },
  btn: {
    marginTop: SPACING.md,
  },
});

export default ResetPasswordScreen;
