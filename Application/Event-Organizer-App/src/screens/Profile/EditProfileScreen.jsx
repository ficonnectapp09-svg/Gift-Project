import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useForm } from '../../hooks/useForm';
import { validateEmail, validatePhone, validateRequired } from '../../validations/validators';
import { updateProfile } from '../../redux/slices/profileSlice';
import { updateOrganizerSummary } from '../../redux/slices/authSlice';
import { SPACING } from '../../styles/theme';

const EditProfileScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { profile, isSaving, error } = useSelector((state) => state.profile);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    {
      fullName: profile?.fullName || profile?.name || '',
      mobileNumber: profile?.mobileNumber || profile?.phone || '',
      email: profile?.email || '',
      address: profile?.address || '',
    },
    (formValues) => {
      const nextErrors = {};
      const nameErr = validateRequired(formValues.fullName, 'Full name');
      if (nameErr) {
        nextErrors.fullName = nameErr;
      }
      if (formValues.email) {
        const emailErr = validateEmail(formValues.email);
        if (emailErr) {
          nextErrors.email = emailErr;
        }
      }
      if (formValues.mobileNumber) {
        const phoneErr = validatePhone(formValues.mobileNumber);
        if (phoneErr) {
          nextErrors.mobileNumber = phoneErr;
        }
      }
      return nextErrors;
    },
  );

  const handleSave = async () => {
    if (!validateAll()) {
      return;
    }
    const payload = {
      fullName: values.fullName.trim(),
      mobileNumber: values.mobileNumber.trim(),
      email: values.email.trim(),
      address: values.address.trim(),
    };
    const action = await dispatch(updateProfile(payload));
    if (updateProfile.fulfilled.match(action)) {
      dispatch(updateOrganizerSummary({ fullName: payload.fullName }));
      Alert.alert('Profile Updated', 'Your profile changes have been saved.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Edit Profile" showBack />

      <View style={styles.content}>
        {Boolean(error) && <ErrorState compact message={error} />}

        <FormInput
          label="Full Name"
          value={values.fullName}
          onChangeText={(text) => setFieldValue('fullName', text)}
          onBlur={() => setFieldTouched('fullName')}
          placeholder="Enter full name"
          error={errors.fullName}
        />

        <FormInput
          label="Mobile Number"
          value={values.mobileNumber}
          onChangeText={(text) => setFieldValue('mobileNumber', text)}
          onBlur={() => setFieldTouched('mobileNumber')}
          placeholder="Enter mobile number"
          keyboardType="phone-pad"
          error={errors.mobileNumber}
        />

        <FormInput
          label="Email Address"
          value={values.email}
          onChangeText={(text) => setFieldValue('email', text)}
          onBlur={() => setFieldTouched('email')}
          placeholder="Enter email address"
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email}
        />

        <FormInput
          label="Address"
          value={values.address}
          onChangeText={(text) => setFieldValue('address', text)}
          placeholder="Enter address"
          multiline
          numberOfLines={3}
        />

        <PrimaryButton
          title="Save Changes"
          onPress={handleSave}
          loading={isSaving}
          style={styles.saveBtn}
        />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: SPACING.lg,
  },
  saveBtn: {
    marginTop: SPACING.md,
  },
});

export default EditProfileScreen;
