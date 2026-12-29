import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useForm } from '../../hooks/useForm';
import { validateConfirmPassword, validatePassword } from '../../validations/validators';
import { authService } from '../../services/authService';
import { SPACING } from '../../styles/theme';

const ChangePasswordScreen = ({ navigation }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    { currentPassword: '', newPassword: '', confirmPassword: '' },
    (formValues) => {
      const nextErrors = {};
      const currErr = validatePassword(formValues.currentPassword, 6);
      if (currErr) {
        nextErrors.currentPassword = currErr;
      }
      const newErr = validatePassword(formValues.newPassword, 8);
      if (newErr) {
        nextErrors.newPassword = newErr;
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

  const handleChangePassword = async () => {
    if (!validateAll()) {
      return;
    }
    setIsSubmitting(true);
    setApiError(null);
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      Alert.alert('Password Changed', 'Your password has been updated.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      setApiError(error?.message || 'Unable to change password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Change Password" showBack />

      <View style={styles.content}>
        {Boolean(apiError) && <ErrorState compact message={apiError} />}

        <FormInput
          label="Current Password"
          value={values.currentPassword}
          onChangeText={(text) => setFieldValue('currentPassword', text)}
          onBlur={() => setFieldTouched('currentPassword')}
          placeholder="Enter current password"
          secureTextEntry
          autoCapitalize="none"
          error={errors.currentPassword}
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
          onPress={handleChangePassword}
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

export default ChangePasswordScreen;
