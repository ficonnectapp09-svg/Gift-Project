import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validatePassword } from '../../utils/validators';
import { authService } from '../../services/authService';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING } from '../../theme/theme';

const ChangePasswordScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    { currentPassword: '', newPassword: '', confirmPassword: '' },
    (formValues) => {
      const next = {};
      const currErr = validatePassword(formValues.currentPassword, 6);
      if (currErr) {
        next.currentPassword = currErr;
      }
      const newErr = validatePassword(formValues.newPassword, 6);
      if (newErr) {
        next.newPassword = newErr;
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
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      Alert.alert('Password Updated', 'Your password has been changed successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Change Password" showBack />
      {Boolean(apiError) && <ErrorState compact message={apiError} />}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <FormInput
          label="Current Password"
          value={values.currentPassword}
          onChangeText={(text) => setFieldValue('currentPassword', text)}
          onBlur={() => setFieldTouched('currentPassword')}
          secureTextEntry
          error={errors.currentPassword}
        />
        <FormInput
          label="New Password"
          value={values.newPassword}
          onChangeText={(text) => setFieldValue('newPassword', text)}
          onBlur={() => setFieldTouched('newPassword')}
          secureTextEntry
          error={errors.newPassword}
        />
        <FormInput
          label="Confirm New Password"
          value={values.confirmPassword}
          onChangeText={(text) => setFieldValue('confirmPassword', text)}
          onBlur={() => setFieldTouched('confirmPassword')}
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

export default ChangePasswordScreen;
