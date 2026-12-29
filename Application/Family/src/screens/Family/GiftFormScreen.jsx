import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validateRequired } from '../../utils/validators';
import { familyService } from '../../services/familyService';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING } from '../../theme/theme';

const GiftFormScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const type = route?.params?.type || 'gifts';
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const title =
    type === 'gold'
      ? 'Add Gold Contribution'
      : type === 'honeymoon'
        ? 'Add Honeymoon Campaign'
        : 'Add Gift Registry Item';

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    {
      name: '',
      categoryOrType: '',
      amountOrWeight: '',
      donorOrDest: '',
      notes: '',
    },
    (formValues) => {
      const next = {};
      const err = validateRequired(formValues.name, 'Title / Name');
      if (err) {
        next.name = err;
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
      if (type === 'gold') {
        await familyService.createGoldGift({
          itemName: values.name.trim(),
          goldType: values.categoryOrType.trim() || '22K Gold',
          weight: Number(values.amountOrWeight) || 0,
          donorName: values.donorOrDest.trim(),
          notes: values.notes.trim(),
        });
      } else if (type === 'honeymoon') {
        await familyService.createHoneymoonCampaign({
          destination: values.name.trim(),
          sponsorshipTarget: Number(values.amountOrWeight) || 0,
          description: values.notes.trim(),
        });
      } else {
        await familyService.createGift({
          name: values.name.trim(),
          category: values.categoryOrType.trim() || 'Household',
          estimatedValue: Number(values.amountOrWeight) || 0,
          description: values.notes.trim(),
        });
      }
      Alert.alert('Saved', 'Entry recorded successfully.', [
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
      <AppHeader title={title} showBack />
      {Boolean(apiError) && <ErrorState compact message={apiError} />}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <FormInput
          label={type === 'honeymoon' ? 'Honeymoon Destination *' : 'Item Name *'}
          value={values.name}
          onChangeText={(t) => setFieldValue('name', t)}
          onBlur={() => setFieldTouched('name')}
          placeholder={type === 'honeymoon' ? 'e.g., Kerala / Bali' : 'Enter name'}
          error={errors.name}
        />
        {type !== 'honeymoon' && (
          <FormInput
            label={type === 'gold' ? 'Gold Type / Purity' : 'Category'}
            value={values.categoryOrType}
            onChangeText={(t) => setFieldValue('categoryOrType', t)}
            placeholder={type === 'gold' ? 'e.g., 22K Coin / Chain' : 'e.g., Electronics, Kitchen'}
          />
        )}
        <FormInput
          label={
            type === 'gold'
              ? 'Weight (grams)'
              : type === 'honeymoon'
                ? 'Sponsorship Target (₹)'
                : 'Estimated Value (₹)'
          }
          value={values.amountOrWeight}
          onChangeText={(t) => setFieldValue('amountOrWeight', t)}
          keyboardType="numeric"
          placeholder="0"
        />
        {type === 'gold' && (
          <FormInput
            label="Donor Name"
            value={values.donorOrDest}
            onChangeText={(t) => setFieldValue('donorOrDest', t)}
            placeholder="Name of relative or guest"
          />
        )}
        <FormInput
          label="Description / Notes"
          value={values.notes}
          onChangeText={(t) => setFieldValue('notes', t)}
          multiline
          placeholder="Additional details"
        />
        <PrimaryButton title="Save Entry" onPress={handleSave} loading={submitting} />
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

export default GiftFormScreen;
