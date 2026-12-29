import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { familyService } from '../../services/familyService';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const CARD_TYPES = [
  { label: 'Digital QR Card', value: 'digital' },
  { label: 'Physical QR Card', value: 'physical' },
];

const CARD_COLORS = [
  { label: 'Royal Maroon', value: '#7C1D3A' },
  { label: 'Champagne Gold', value: '#C59B27' },
  { label: 'Emerald Silk', value: '#15803D' },
  { label: 'Sapphire', value: '#1D4ED8' },
];

const GenerateMoiCardsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [cardType, setCardType] = useState('digital');
  const [designColor, setDesignColor] = useState(CARD_COLORS[0].value);
  const [quantity, setQuantity] = useState('10');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const handleGenerate = async () => {
    const count = Number(quantity);
    if (!count || Number.isNaN(count) || count < 1 || count > 500) {
      Alert.alert('Invalid Quantity', 'Enter a quantity between 1 and 500.');
      return;
    }
    setSubmitting(true);
    setApiError(null);
    try {
      await familyService.generateMoiCardBatch({
        cardType,
        designColor,
        quantity: count,
      });
      Alert.alert('Cards Generated', `${count} ${cardType} Moi cards created successfully.`, [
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
      <AppHeader title="Generate Moi Cards" subtitle="Individual or bulk QR cards" showBack />
      {Boolean(apiError) && <ErrorState compact message={apiError} />}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <Text style={[TYPOGRAPHY.captionMedium, styles.label, { color: theme.colors.text }]}>
          Card Type
        </Text>
        <View style={styles.chipRow}>
          {CARD_TYPES.map((t) => {
            const active = cardType === t.value;
            return (
              <TouchableOpacity
                key={t.value}
                onPress={() => setCardType(t.value)}
                style={[
                  styles.optionBtn,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.surfaceAlt,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}>
                <Text
                  style={[
                    TYPOGRAPHY.captionMedium,
                    { color: active ? theme.colors.white : theme.colors.text },
                  ]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[TYPOGRAPHY.captionMedium, styles.label, { color: theme.colors.text }]}>
          Card Visual Colour
        </Text>
        <View style={styles.chipRow}>
          {CARD_COLORS.map((c) => {
            const active = designColor === c.value;
            return (
              <TouchableOpacity
                key={c.value}
                onPress={() => setDesignColor(c.value)}
                style={[
                  styles.colorChip,
                  {
                    backgroundColor: active ? theme.colors.primaryLight : theme.colors.surfaceAlt,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}>
                <View style={[styles.swatch, { backgroundColor: c.value }]} />
                <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.text }]}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <FormInput
          label="Quantity (1 - 500)"
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="number-pad"
          placeholder="10"
        />

        <PrimaryButton title="Generate QR Moi Cards" onPress={handleGenerate} loading={submitting} />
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
  label: {
    marginBottom: SPACING.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  optionBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: SPACING.xs + 2,
  },
});

export default GenerateMoiCardsScreen;
