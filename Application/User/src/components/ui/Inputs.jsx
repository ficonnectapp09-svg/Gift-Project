import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS } from '../../theme/theme';
import { getPasswordStrength, normalizeIndianPhone } from '../../utils/validation';
import { PrimaryButton } from './Buttons';

export function FormError({ message }) {
  const { theme } = useTheme();
  if (!message) return null;
  return (
    <View style={[styles.bannerError, { backgroundColor: theme.colors.dangerBg }]}>
      <Text style={{ color: theme.colors.danger, fontSize: 12, fontWeight: '600' }}>{message}</Text>
    </View>
  );
}

export function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  leftIcon,
  rightElement,
  secureTextEntry = false,
  editable = true,
  ...rest
}) {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const inputRef = useRef(null);

  return (
    <View style={styles.wrap}>
      {!!label && <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{label}</Text>}
      <Pressable
        onPress={() => editable && inputRef.current?.focus()}
        style={[
          styles.inputBox,
          {
            backgroundColor: editable ? theme.colors.inputBg : theme.colors.surfaceAlt,
            borderColor: error
              ? theme.colors.danger
              : focused
                ? theme.colors.primary
                : theme.colors.inputBorder,
          },
        ]}
      >
        {leftIcon}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.placeholder}
          editable={editable}
          secureTextEntry={secureTextEntry && !showSecret}
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, { color: theme.colors.text }]}
          {...rest}
        />
        {secureTextEntry && (
          <TouchableOpacity
            onPress={() => setShowSecret((v) => !v)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={showSecret ? 'Hide password' : 'Show password'}
          >
            {showSecret ? (
              <EyeOff color={theme.colors.textSecondary} size={19} />
            ) : (
              <Eye color={theme.colors.textSecondary} size={19} />
            )}
          </TouchableOpacity>
        )}
        {rightElement}
      </Pressable>
      {!!error && <Text style={[styles.error, { color: theme.colors.danger }]}>{error}</Text>}
    </View>
  );
}

export const InputField = FormInput;

export function EmailInput({ label = 'Email Address', ...props }) {
  return (
    <FormInput
      label={label}
      keyboardType="email-address"
      autoCapitalize="none"
      autoComplete="email"
      textContentType="emailAddress"
      {...props}
    />
  );
}

export function PhoneInput({ label = 'Mobile Number', onChangeText, ...props }) {
  const { theme } = useTheme();
  return (
    <FormInput
      label={label}
      keyboardType="phone-pad"
      autoComplete="tel"
      textContentType="telephoneNumber"
      maxLength={14}
      onChangeText={(v) => onChangeText?.(normalizeIndianPhone(v))}
      leftIcon={
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13, fontWeight: '700' }}>+91</Text>
      }
      {...props}
    />
  );
}

export function PasswordInput({ label = 'Password', value = '', showStrength = false, ...props }) {
  const { theme } = useTheme();
  const strength = showStrength ? getPasswordStrength(value) : null;
  const barColor =
    strength?.score >= 4
      ? theme.colors.success
      : strength?.score >= 3
        ? theme.colors.secondary
        : theme.colors.danger;

  return (
    <View style={{ gap: 4 }}>
      <FormInput
        label={label}
        value={value}
        secureTextEntry
        autoCapitalize="none"
        textContentType="password"
        {...props}
      />
      {showStrength && !!value && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: theme.colors.border }}>
            <View style={{ width: `${(strength.score / 4) * 100}%`, height: 4, borderRadius: 2, backgroundColor: barColor }} />
          </View>
          <Text style={{ fontSize: 11, fontWeight: '700', color: barColor }}>{strength.label}</Text>
        </View>
      )}
    </View>
  );
}

export function OTPInput({ label = 'Verification Code (OTP)', onChangeText, ...props }) {
  return (
    <FormInput
      label={label}
      keyboardType="number-pad"
      maxLength={6}
      autoComplete="sms-otp"
      textContentType="oneTimeCode"
      onChangeText={(v) => onChangeText?.(String(v || '').replace(/\D/g, '').slice(0, 6))}
      {...props}
    />
  );
}

export function PincodeInput({ label = 'PIN Code', onChangeText, ...props }) {
  return (
    <FormInput
      label={label}
      keyboardType="number-pad"
      maxLength={6}
      onChangeText={(v) => onChangeText?.(String(v || '').replace(/\D/g, '').slice(0, 6))}
      {...props}
    />
  );
}

export function DateInput({ label = 'Event Date (YYYY-MM-DD)', placeholder = 'YYYY-MM-DD', ...props }) {
  return (
    <FormInput
      label={label}
      placeholder={placeholder}
      keyboardType="numbers-and-punctuation"
      maxLength={10}
      {...props}
    />
  );
}

export function AmountInput({ label = 'Gift Amount (₹)', value, onChangeText, error }) {
  const { theme } = useTheme();
  return (
    <View style={styles.wrap}>
      {!!label && <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{label}</Text>}
      <View
        style={[
          styles.amountBox,
          {
            backgroundColor: theme.colors.inputBg,
            borderColor: error ? theme.colors.danger : theme.colors.inputBorder,
          },
        ]}
      >
        <Text style={[styles.currency, { color: theme.colors.primary }]}>₹</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={theme.colors.placeholder}
          style={[styles.amountText, { color: theme.colors.text }]}
        />
      </View>
      {!!error && <Text style={[styles.error, { color: theme.colors.danger }]}>{error}</Text>}
    </View>
  );
}

export const SubmitButton = PrimaryButton;

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 12, fontWeight: '600' },
  inputBox: {
    minHeight: 52,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  input: { flex: 1, fontSize: 14, paddingVertical: 10 },
  amountBox: {
    height: 58,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  currency: { fontSize: 22, fontWeight: '800' },
  amountText: { flex: 1, fontSize: 22, fontWeight: '800' },
  error: { fontSize: 11, fontWeight: '600' },
  bannerError: { padding: 12, borderRadius: 12 },
});
