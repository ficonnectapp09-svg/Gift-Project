import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import apiClient from '../../services/apiClient';
import { ENDPOINTS } from '../../constants/endpoints';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const OtpVerificationScreen = ({ navigation, route }) => {
  const { theme } = useTheme();
  const identifier = route?.params?.identifier || '+91 98765 43210';
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleChangeDigit = (idx, text) => {
    const clean = text.replace(/[^0-9]/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    setError(null);
    if (clean && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyPress = (idx, e) => {
    if (e?.nativeEvent?.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleResend = async () => {
    setSecondsLeft(30);
    setError(null);
    try {
      await apiClient.post(ENDPOINTS.AUTH.OTP_REQUEST, { identifier });
      setSuccessMsg('A new 6-digit OTP has been sent.');
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleVerify = async () => {
    const code = digits.join('');
    if (code.length < 6) {
      setError('Please enter the complete 6-digit OTP code.');
      return;
    }
    setVerifying(true);
    setError(null);
    try {
      await apiClient.post(ENDPOINTS.AUTH.OTP_VERIFY, { identifier, otp: code });
      setSuccessMsg('OTP verified. Signing you in...');
      navigation.goBack();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="OTP Verification" showBack />

      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.md,
        ]}>
        <View style={[styles.iconBox, { backgroundColor: theme.colors.secondaryLight }]}>
          <ShieldCheck size={28} color={theme.colors.secondary} />
        </View>
        <Text style={[TYPOGRAPHY.h2, styles.title, { color: theme.colors.text }]}>
          Enter OTP
        </Text>
        <Text style={[TYPOGRAPHY.body, styles.subtitle, { color: theme.colors.textSecondary }]}>
          We&apos;ve sent a 6-digit code to {identifier}
        </Text>

        {Boolean(error) && <ErrorState compact message={error} />}
        {Boolean(successMsg) && (
          <View style={[styles.successBox, { backgroundColor: theme.colors.successBg }]}>
            <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.success }]}>
              {successMsg}
            </Text>
          </View>
        )}

        <View style={styles.otpRow}>
          {digits.map((d, idx) => (
            <TextInput
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              value={d}
              onChangeText={(t) => handleChangeDigit(idx, t)}
              keyboardType="number-pad"
              maxLength={1}
              style={[
                styles.otpBox,
                {
                  backgroundColor: theme.colors.surfaceAlt,
                  borderColor: d ? theme.colors.primary : theme.colors.border,
                  color: theme.colors.text,
                },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          disabled={secondsLeft > 0}
          onPress={handleResend}
          style={styles.resendWrap}>
          <Text
            style={[
              TYPOGRAPHY.captionMedium,
              { color: secondsLeft > 0 ? theme.colors.textMuted : theme.colors.primary },
            ]}>
            {secondsLeft > 0 ? `Resend OTP (${secondsLeft}s)` : 'Resend OTP'}
          </Text>
        </TouchableOpacity>

        <PrimaryButton title="Verify" onPress={handleVerify} loading={verifying} />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 4,
    marginBottom: SPACING.lg,
  },
  successBox: {
    width: '100%',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    marginVertical: SPACING.lg,
    width: '100%',
  },
  otpBox: {
    flex: 1,
    height: 52,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
  },
  resendWrap: {
    marginBottom: SPACING.lg,
  },
});

export default OtpVerificationScreen;
