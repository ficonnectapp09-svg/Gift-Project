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

const GuestFormScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const existing = route?.params?.guest;
  const isEditing = Boolean(existing);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    {
      fullName: existing?.fullName || existing?.name || '',
      mobileNumber: existing?.mobileNumber || existing?.phone || '',
      alternativeMobile: existing?.alternativeMobile || '',
      email: existing?.email || '',
      relationship: existing?.relationship || '',
      familyGroup: existing?.familyGroup || '',
      city: existing?.city || '',
      address: existing?.address || '',
      notes: existing?.notes || '',
    },
    (formValues) => {
      const next = {};
      const nameErr = validateRequired(formValues.fullName, 'Full name');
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
      if (isEditing) {
        await familyService.updateGuest(existing.id || existing._id, values);
      } else {
        await familyService.createGuest(values);
      }
      Alert.alert(
        isEditing ? 'Guest Updated' : 'Guest Added',
        'Guest record saved to the Wedding Platform.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (err) {
      setApiError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader
        title={isEditing ? 'Edit Guest' : 'Add Guest'}
        subtitle="Family-side guest registration"
        showBack
      />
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
          placeholder="Enter guest full name"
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
          label="Alternative Mobile"
          value={values.alternativeMobile}
          onChangeText={(t) => setFieldValue('alternativeMobile', t)}
          placeholder="Optional alternative number"
          keyboardType="phone-pad"
        />
        <FormInput
          label="Email"
          value={values.email}
          onChangeText={(t) => setFieldValue('email', t)}
          placeholder="guest@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormInput
          label="Relationship"
          value={values.relationship}
          onChangeText={(t) => setFieldValue('relationship', t)}
          placeholder="e.g., Maternal Uncle, Friend, Colleague"
        />
        <FormInput
          label="Family / Group Name"
          value={values.familyGroup}
          onChangeText={(t) => setFieldValue('familyGroup', t)}
          placeholder="e.g., Chennai Relatives"
        />
        <FormInput
          label="City / District"
          value={values.city}
          onChangeText={(t) => setFieldValue('city', t)}
          placeholder="City or town"
        />
        <FormInput
          label="Address"
          value={values.address}
          onChangeText={(t) => setFieldValue('address', t)}
          placeholder="Complete address for physical invitation"
          multiline
        />
        <FormInput
          label="Notes"
          value={values.notes}
          onChangeText={(t) => setFieldValue('notes', t)}
          placeholder="Any special notes"
          multiline
        />
        <PrimaryButton
          title={isEditing ? 'Update Guest' : 'Save Guest'}
          onPress={handleSave}
          loading={submitting}
        />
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

export default GuestFormScreen;
