import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { Paperclip, X } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import FilterChips from '../../components/common/FilterChips';
import { useTheme } from '../../context/ThemeContext';
import { useForm } from '../../hooks/useForm';
import { validateRequired } from '../../validations/validators';
import { supportService } from '../../services/supportService';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';

const CATEGORIES = [
  { label: 'General', value: 'general' },
  { label: 'Referral', value: 'referral' },
  { label: 'Commission', value: 'commission' },
  { label: 'Settlement', value: 'settlement' },
  { label: 'Account / KYC', value: 'account' },
];

const CreateTicketScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [category, setCategory] = useState('general');
  const [attachments, setAttachments] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const { values, errors, setFieldValue, setFieldTouched, validateAll } = useForm(
    { subject: '', message: '' },
    (formValues) => {
      const nextErrors = {};
      const subjectErr = validateRequired(formValues.subject, 'Subject');
      if (subjectErr) {
        nextErrors.subject = subjectErr;
      }
      const messageErr = validateRequired(formValues.message, 'Description');
      if (messageErr) {
        nextErrors.message = messageErr;
      }
      return nextErrors;
    },
  );

  const handlePickAttachment = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 3,
      });
      if (!result.didCancel && result.assets?.length) {
        setAttachments((prev) => [...prev, ...result.assets].slice(0, 3));
      }
    } catch (error) {
      Alert.alert('Attachment Error', error?.message || 'Unable to select image.');
    }
  };

  const handleSubmit = async () => {
    if (!validateAll()) {
      return;
    }
    setIsSubmitting(true);
    setApiError(null);
    try {
      await supportService.createTicket({
        subject: values.subject.trim(),
        category,
        message: values.message.trim(),
        attachments,
      });
      Alert.alert('Ticket Created', 'Your support ticket has been submitted.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      setApiError(error?.message || 'Unable to create support ticket.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Create Support Ticket" showBack />

      <View style={styles.content}>
        {Boolean(apiError) && <ErrorState compact message={apiError} />}

        <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.text, marginBottom: SPACING.xs }]}>
          Category
        </Text>
        <FilterChips options={CATEGORIES} selected={category} onSelect={setCategory} />

        <FormInput
          label="Subject"
          value={values.subject}
          onChangeText={(text) => setFieldValue('subject', text)}
          onBlur={() => setFieldTouched('subject')}
          placeholder="Brief summary of your issue"
          error={errors.subject}
        />

        <FormInput
          label="Message"
          value={values.message}
          onChangeText={(text) => setFieldValue('message', text)}
          onBlur={() => setFieldTouched('message')}
          placeholder="Describe your issue in detail..."
          multiline
          numberOfLines={5}
          error={errors.message}
        />

        <TouchableOpacity
          onPress={handlePickAttachment}
          style={[
            styles.attachBtn,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <Paperclip size={18} color={theme.colors.primary} />
          <Text style={[TYPOGRAPHY.bodyMedium, { color: theme.colors.primary, marginLeft: SPACING.sm }]}>
            Add Image Attachment ({attachments.length}/3)
          </Text>
        </TouchableOpacity>

        {attachments.map((file, idx) => (
          <View
            key={`${file.uri}-${idx}`}
            style={[
              styles.attachmentRow,
              { backgroundColor: theme.colors.surfaceAlt },
            ]}>
            <Text numberOfLines={1} style={[TYPOGRAPHY.caption, { color: theme.colors.text, flex: 1 }]}>
              {file.fileName || `Attachment ${idx + 1}`}
            </Text>
            <TouchableOpacity
              onPress={() =>
                setAttachments((prev) => prev.filter((_, i) => i !== idx))
              }>
              <X size={16} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>
        ))}

        <PrimaryButton
          title="Submit Ticket"
          onPress={handleSubmit}
          loading={isSubmitting}
          style={styles.submitBtn}
        />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: SPACING.md,
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.sm,
  },
  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    marginBottom: SPACING.xs,
  },
  submitBtn: {
    marginTop: SPACING.lg,
  },
});

export default CreateTicketScreen;
