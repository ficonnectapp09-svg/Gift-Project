import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Mail } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validateIdentifier } from '../../utils/validators';
import { authService } from '../../services/authService';
import { extractApiError } from '../../utils/errorHandler';
import { AUTH_ROUTES } from '../../constants/routes';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const ForgotPasswordScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    { identifier: '' },
    (formValues) => {
      const next = {};
      const err = validateIdentifier(formValues.identifier);
      if (err) {
        next.identifier = err;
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
      await authService.forgotPassword({ identifier: values.identifier.trim() });
      Alert.alert(
        'Reset Code Sent',
        'If an account exists, password reset instructions have been sent.',
        [
          {
            text: 'Enter Reset Code',
            onPress: () =>
              navigation.navigate(AUTH_ROUTES.RESET_PASSWORD, {
                identifier: values.identifier.trim(),
              }),
          },
        ],
      );
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Forgot Password" subtitle="Recover your account" showBack />
      {Boolean(apiError) && <ErrorState compact message={apiError} />}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <Text style={[TYPOGRAPHY.body, styles.desc, { color: theme.colors.textSecondary }]}>
          Enter your registered email address or mobile number to receive a password reset code.
        </Text>
        <FormInput
          label="Email or Mobile Number"
          value={values.identifier}
          onChangeText={(text) => setFieldValue('identifier', text)}
          onBlur={() => setFieldTouched('identifier')}
          placeholder="family@example.com"
          autoCapitalize="none"
          leftIcon={<Mail size={18} color={theme.colors.textMuted} />}
          error={errors.identifier}
        />
        <PrimaryButton title="Send Reset Code" onPress={handleSubmit} loading={submitting} />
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
  desc: {
    marginBottom: SPACING.lg,
  },
});

export default ForgotPasswordScreen;
