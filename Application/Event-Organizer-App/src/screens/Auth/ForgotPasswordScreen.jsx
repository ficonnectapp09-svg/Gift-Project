import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validateIdentifier } from '../../validations/validators';
import { authService } from '../../services/authService';
import { AUTH_ROUTES } from '../../constants/routes';
import { SPACING, TYPOGRAPHY } from '../../styles/theme';

const ForgotPasswordScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    { identifier: '' },
    (formValues) => {
      const nextErrors = {};
      const err = validateIdentifier(formValues.identifier);
      if (err) {
        nextErrors.identifier = err;
      }
      return nextErrors;
    },
  );

  const handleRequestReset = async () => {
    if (!validateAll()) {
      return;
    }
    setIsSubmitting(true);
    setApiError(null);
    try {
      await authService.forgotPassword({ identifier: values.identifier.trim() });
      navigation.navigate(AUTH_ROUTES.RESET_PASSWORD, {
        identifier: values.identifier.trim(),
      });
    } catch (error) {
      setApiError(error?.message || 'Unable to process password reset request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Forgot Password" showBack />
      <View style={styles.content}>
        <Text style={[TYPOGRAPHY.body, { color: theme.colors.textSecondary, marginBottom: SPACING.lg }]}>
          Enter your registered email address or mobile number to receive password reset instructions.
        </Text>

        {Boolean(apiError) && <ErrorState compact message={apiError} />}

        <FormInput
          label="Email or Mobile Number"
          value={values.identifier}
          onChangeText={(text) => setFieldValue('identifier', text)}
          onBlur={() => setFieldTouched('identifier')}
          placeholder="organizer@example.com or 9876543210"
          autoCapitalize="none"
          keyboardType="email-address"
          error={errors.identifier}
        />

        <PrimaryButton
          title="Send Reset Code"
          onPress={handleRequestReset}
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

export default ForgotPasswordScreen;
