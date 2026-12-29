import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import ConfirmModal from '../../components/modals/ConfirmModal';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validatePositiveAmount } from '../../validations/validators';
import { settlementService } from '../../services/settlementService';
import { formatCurrency } from '../../utils/formatters';
import { SPACING, TYPOGRAPHY } from '../../styles/theme';

const RequestSettlementScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const availableAmount = route?.params?.availableAmount;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    {
      amount: availableAmount ? String(availableAmount) : '',
      notes: '',
    },
    (formValues) => {
      const nextErrors = {};
      const amountErr = validatePositiveAmount(formValues.amount, 'Settlement amount');
      if (amountErr) {
        nextErrors.amount = amountErr;
      } else if (
        availableAmount !== undefined &&
        availableAmount !== null &&
        Number(formValues.amount) > Number(availableAmount)
      ) {
        nextErrors.amount = `Amount cannot exceed ${formatCurrency(availableAmount)}.`;
      }
      return nextErrors;
    },
  );

  const handleOpenConfirm = () => {
    if (!validateAll()) {
      return;
    }
    setConfirmVisible(true);
  };

  const handleSubmit = async () => {
    setConfirmVisible(false);
    setIsSubmitting(true);
    setApiError(null);
    try {
      await settlementService.requestSettlement({
        amount: Number(values.amount),
        notes: values.notes.trim() || undefined,
      });
      Alert.alert(
        'Settlement Requested',
        'Your settlement request has been submitted for review.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (error) {
      setApiError(error?.message || 'Unable to submit settlement request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Request Settlement" showBack />

      <View style={styles.content}>
        {availableAmount !== undefined && availableAmount !== null && (
          <Text style={[TYPOGRAPHY.bodyMedium, { color: theme.colors.textSecondary, marginBottom: SPACING.md }]}>
            Available Balance: {formatCurrency(availableAmount)}
          </Text>
        )}

        {Boolean(apiError) && <ErrorState compact message={apiError} />}

        <FormInput
          label="Settlement Amount"
          value={values.amount}
          onChangeText={(text) => setFieldValue('amount', text)}
          onBlur={() => setFieldTouched('amount')}
          placeholder="Enter amount"
          keyboardType="decimal-pad"
          error={errors.amount}
        />

        <FormInput
          label="Notes (Optional)"
          value={values.notes}
          onChangeText={(text) => setFieldValue('notes', text)}
          placeholder="Add any payout note or reference"
          multiline
          numberOfLines={3}
        />

        <PrimaryButton
          title="Submit Settlement Request"
          onPress={handleOpenConfirm}
          loading={isSubmitting}
          style={styles.submitBtn}
        />
      </View>

      <ConfirmModal
        visible={confirmVisible}
        title="Confirm Settlement Request"
        message={`Submit a settlement request for ${formatCurrency(values.amount)}?`}
        confirmLabel="Submit Request"
        loading={isSubmitting}
        onConfirm={handleSubmit}
        onCancel={() => setConfirmVisible(false)}
      />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: SPACING.lg,
  },
  submitBtn: {
    marginTop: SPACING.md,
  },
});

export default RequestSettlementScreen;
