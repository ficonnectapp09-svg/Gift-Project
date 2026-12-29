import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validatePhone, validateRequired } from '../../utils/validators';
import { familyService } from '../../services/familyService';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING } from '../../theme/theme';

const CollectorFormScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    { fullName: '', mobileNumber: '', email: '', responsibility: '' },
    (formValues) => {
      const next = {};
      const nameErr = validateRequired(formValues.fullName, 'Collector name');
      if (nameErr) {
        next.fullName = nameErr;
      }
      const phoneErr = validatePhone(formValues.mobileNumber, true);
      if (phoneErr) {
        next.mobileNumber = phoneErr;
      }
      return next;
    },
  );

  const handleSave = async () => {
    if (!validateAll()) {
      return;
    }
    setSubmitting(true);
    setApiError(null);
    try {
      await familyService.createCollector(values);
      Alert.alert('Collector Created', 'Moi collector has been added and assigned.', [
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
      <AppHeader title="Add Moi Collector" subtitle="Onboard family-side collector" showBack />
      {Boolean(apiError) && <ErrorState compact message={apiError} />}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <FormInput
          label="Full Name *"
          value={values.fullName}
          onChangeText={(t) => setFieldValue('fullName', t)}
          onBlur={() => setFieldTouched('fullName')}
          placeholder="Collector full name"
          error={errors.fullName}
        />
        <FormInput
          label="Mobile Number *"
          value={values.mobileNumber}
          onChangeText={(t) => setFieldValue('mobileNumber', t)}
          onBlur={() => setFieldTouched('mobileNumber')}
          placeholder="10-digit mobile number"
          keyboardType="phone-pad"
          error={errors.mobileNumber}
        />
        <FormInput
          label="Email"
          value={values.email}
          onChangeText={(t) => setFieldValue('email', t)}
          placeholder="collector@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormInput
          label="Counter / Responsibility"
          value={values.responsibility}
          onChangeText={(t) => setFieldValue('responsibility', t)}
          placeholder="e.g., Main Reception Counter 1"
        />
        <PrimaryButton title="Create & Assign Collector" onPress={handleSave} loading={submitting} />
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

export default CollectorFormScreen;
