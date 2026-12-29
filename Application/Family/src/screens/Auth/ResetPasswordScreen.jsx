import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validatePassword, validateRequired } from '../../utils/validators';
import { authService } from '../../services/authService';
import { extractApiError } from '../../utils/errorHandler';
import { AUTH_ROUTES } from '../../constants/routes';
import { RADIUS, SPACING } from '../../theme/theme';

const ResetPasswordScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    { token: '', newPassword: '', confirmPassword: '' },
    (formValues) => {
      const next = {};
      const tokenErr = validateRequired(formValues.token, 'Reset code');
      if (tokenErr) {
        next.token = tokenErr;
      }
      const passErr = validatePassword(formValues.newPassword, 6);
      if (passErr) {
        next.newPassword = passErr;
      }
      if (formValues.confirmPassword !== formValues.newPassword) {
        next.confirmPassword = 'Passwords do not match.';
      }
      return next;
    },
  );

  const handleSubmit = async () => {
    if (!validateAll()) {
      return;
    }
    setSubmitting(true);
    setApiError(null);
    try {
      await authService.resetPassword({
        identifier: route?.params?.identifier,
        token: values.token.trim(),
        newPassword: values.newPassword,
      });
      Alert.alert('Password Reset', 'Your password has been updated. Please sign in.', [
        { text: 'Sign In', onPress: () => navigation.navigate(AUTH_ROUTES.LOGIN) },
      ]);
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Reset Password" showBack />
      {Boolean(apiError) && <ErrorState compact message={apiError} />}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <FormInput
          label="Reset Code / Token"
          value={values.token}
          onChangeText={(text) => setFieldValue('token', text)}
          onBlur={() => setFieldTouched('token')}
          placeholder="Enter reset code"
          autoCapitalize="none"
          error={errors.token}
        />
        <FormInput
          label="New Password"
          value={values.newPassword}
          onChangeText={(text) => setFieldValue('newPassword', text)}
          onBlur={() => setFieldTouched('newPassword')}
          placeholder="Minimum 6 characters"
          secureTextEntry
          error={errors.newPassword}
        />
        <FormInput
          label="Confirm Password"
          value={values.confirmPassword}
          onChangeText={(text) => setFieldValue('confirmPassword', text)}
          onBlur={() => setFieldTouched('confirmPassword')}
          placeholder="Re-enter password"
          secureTextEntry
          error={errors.confirmPassword}
        />
        <PrimaryButton title="Update Password" onPress={handleSubmit} loading={submitting} />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
  },
});

export default ResetPasswordScreen;
